import { useEffect, useRef, useState } from 'react';
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, COLLECTIONS } from '../firebase.js';
import { friendlyFirebaseError } from '../utils/firebaseErrors.js';
import { serverNow, updateServerOffset } from '../utils/serverClock.js';

export const ONLINE_WINDOW_MS = 30_000; // "online" = heartbeat within the last 30 s
const HEARTBEAT_MS = 10_000;
const RECHECK_MS = 5_000;

/**
 * Presence via heartbeats:
 *  - this browser writes presence/{clientId} = { username, lastSeen } every 10 s
 *  - everyone listens to the presence collection and shows users whose
 *    lastSeen is within the last 30 s
 *  - the doc is deleted when the user leaves / closes the tab (best effort;
 *    if that fails, the 30 s window hides them anyway)
 */
export function usePresence(clientId, username) {
  const [onlineUsers, setOnlineUsers] = useState(() =>
    clientId && username ? [{ id: clientId, username }] : [],
  );
  const [error, setError] = useState(null);

  // --- Heartbeat: keep our own presence document fresh ---
  useEffect(() => {
    if (!clientId || !username) return undefined;
    const ref = doc(db, COLLECTIONS.presence, clientId);

    const beat = () => {
      setDoc(ref, { username, lastSeen: serverTimestamp() }).catch((err) => {
        console.warn('[usePresence] heartbeat failed:', err);
      });
    };
    const removeSelf = () => {
      deleteDoc(ref).catch(() => {});
    };
    const handleVisibility = () => {
      // Browsers throttle timers in background tabs; beat as soon as we're back.
      if (document.visibilityState === 'visible') beat();
    };

    beat();
    const intervalId = window.setInterval(beat, HEARTBEAT_MS);
    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', removeSelf);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', removeSelf);
      removeSelf();
    };
  }, [clientId, username]);

  // --- Listener: who else is online? ---
  const lastKeyRef = useRef('');

  useEffect(() => {
    if (!clientId) return undefined;
    let entries = [];

    // Recompute the visible list. Only calls setState when the list actually
    // changes, so the periodic re-check doesn't cause needless re-renders.
    const recompute = () => {
      const now = serverNow();
      const byId = new Map();
      entries.forEach((entry) => {
        if (entry.id === clientId || now - entry.lastSeen < ONLINE_WINDOW_MS) {
          byId.set(entry.id, entry);
        }
      });
      // Always include ourselves, even before the first heartbeat lands.
      if (username && !byId.has(clientId)) byId.set(clientId, { id: clientId, username });

      const list = [...byId.values()]
        .map(({ id, username: name }) => ({ id, username: name }))
        .sort((a, b) => {
          if (a.id === clientId) return -1;
          if (b.id === clientId) return 1;
          return a.username.localeCompare(b.username);
        });

      const key = list.map((u) => `${u.id}:${u.username}`).join('|');
      if (key !== lastKeyRef.current) {
        lastKeyRef.current = key;
        setOnlineUsers(list);
      }
    };

    const unsubscribe = onSnapshot(
      collection(db, COLLECTIONS.presence),
      (snapshot) => {
        entries = snapshot.docs.map((d) => {
          // 'estimate' fills a pending serverTimestamp with local time instead of null.
          const data = d.data({ serverTimestamps: 'estimate' });
          const lastSeen = data.lastSeen?.toMillis?.() ?? 0;

          // Calibrate local clock vs server clock using our own confirmed heartbeat.
          if (d.id === clientId && !d.metadata.hasPendingWrites && !snapshot.metadata.fromCache && lastSeen) {
            updateServerOffset(lastSeen);
          }
          return { id: d.id, username: typeof data.username === 'string' ? data.username : 'Unknown', lastSeen };
        });
        setError(null);
        recompute();
      },
      (err) => {
        console.error('[usePresence] listener error:', err);
        setError(friendlyFirebaseError(err));
      },
    );

    const intervalId = window.setInterval(recompute, RECHECK_MS);
    return () => {
      unsubscribe();
      window.clearInterval(intervalId);
    };
  }, [clientId, username]);

  return { onlineUsers, error };
}

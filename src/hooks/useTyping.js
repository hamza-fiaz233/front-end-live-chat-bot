import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { collection, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, COLLECTIONS } from '../firebase.js';
import { serverNow } from '../utils/serverClock.js';

const IDLE_TIMEOUT_MS = 3_000; // stop "typing" after 3 s without keystrokes
const WRITE_THROTTLE_MS = 2_000; // refresh our typing doc at most every 2 s
const STALE_AFTER_MS = 6_000; // ignore typing docs older than this (crashed tabs)
const RECHECK_MS = 1_000;

/**
 * "User is typing…" indicator backed by typing/{clientId} documents.
 *
 * notifyTyping() is called on every keystroke but writes are throttled.
 * The doc is deleted after IDLE_TIMEOUT_MS of inactivity, on send
 * (stopTyping), and on unmount. Readers also ignore stale docs, so a tab
 * that crashed mid-typing never shows "typing" forever.
 */
export function useTyping(clientId, username) {
  const [typingUsers, setTypingUsers] = useState([]);

  const typingRef = useMemo(
    () => (clientId ? doc(db, COLLECTIONS.typing, clientId) : null),
    [clientId],
  );

  const isTypingRef = useRef(false);
  const lastWriteRef = useRef(0);
  const idleTimerRef = useRef(null);

  const stopTyping = useCallback(() => {
    window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = null;
    if (!isTypingRef.current || !typingRef) return;
    isTypingRef.current = false;
    lastWriteRef.current = 0;
    deleteDoc(typingRef).catch(() => {});
  }, [typingRef]);

  const notifyTyping = useCallback(() => {
    if (!typingRef || !username) return;
    const now = Date.now();
    if (!isTypingRef.current || now - lastWriteRef.current > WRITE_THROTTLE_MS) {
      isTypingRef.current = true;
      lastWriteRef.current = now;
      setDoc(typingRef, { username, updatedAt: serverTimestamp() }).catch((err) => {
        console.warn('[useTyping] update failed:', err);
      });
    }
    window.clearTimeout(idleTimerRef.current);
    idleTimerRef.current = window.setTimeout(stopTyping, IDLE_TIMEOUT_MS);
  }, [typingRef, username, stopTyping]);

  // Clean up our typing doc when leaving the room or closing the tab.
  useEffect(() => {
    window.addEventListener('pagehide', stopTyping);
    return () => {
      window.removeEventListener('pagehide', stopTyping);
      stopTyping();
    };
  }, [stopTyping]);

  // Listen to everyone else's typing docs.
  const lastKeyRef = useRef('');
  useEffect(() => {
    if (!clientId) return undefined;
    let entries = [];

    const recompute = () => {
      const now = serverNow();
      const names = entries
        .filter((e) => e.id !== clientId && now - e.updatedAt < STALE_AFTER_MS)
        .map((e) => e.username)
        .sort((a, b) => a.localeCompare(b));
      const key = names.join('|');
      if (key !== lastKeyRef.current) {
        lastKeyRef.current = key;
        setTypingUsers(names);
      }
    };

    const unsubscribe = onSnapshot(
      collection(db, COLLECTIONS.typing),
      (snapshot) => {
        entries = snapshot.docs.map((d) => {
          const data = d.data({ serverTimestamps: 'estimate' });
          return {
            id: d.id,
            username: typeof data.username === 'string' ? data.username : 'Someone',
            updatedAt: data.updatedAt?.toMillis?.() ?? 0,
          };
        });
        recompute();
      },
      // Typing is non-essential: log quietly instead of showing a banner.
      (err) => console.warn('[useTyping] listener error:', err),
    );

    const intervalId = window.setInterval(recompute, RECHECK_MS);
    return () => {
      unsubscribe();
      window.clearInterval(intervalId);
    };
  }, [clientId]);

  return { typingUsers, notifyTyping, stopTyping };
}

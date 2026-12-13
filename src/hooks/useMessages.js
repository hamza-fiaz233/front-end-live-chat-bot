import { useCallback, useEffect, useState } from 'react';
import {
  addDoc,
  collection,
  limitToLast,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db, COLLECTIONS } from '../firebase.js';
import { friendlyFirebaseError } from '../utils/firebaseErrors.js';
import { MESSAGE_MAX } from '../utils/validation.js';

export const MESSAGE_LIMIT = 100;

/** Converts a Firestore document into a plain, render-friendly object. */
function toMessage(snapshot) {
  const data = snapshot.data();
  return {
    id: snapshot.id,
    text: typeof data.text === 'string' ? data.text : '',
    username: typeof data.username === 'string' ? data.username : 'Unknown',
    clientId: typeof data.clientId === 'string' ? data.clientId : '',
    // serverTimestamp() is null locally until the server confirms the write.
    createdAt: data.createdAt?.toMillis?.() ?? null,
    pending: snapshot.metadata.hasPendingWrites,
  };
}

/**
 * Subscribes to the latest MESSAGE_LIMIT messages in real time,
 * ordered oldest -> newest, and exposes a sendMessage function.
 */
export function useMessages() {
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    // orderBy asc + limitToLast = "the newest 100, displayed in chronological order".
    const messagesQuery = query(
      collection(db, COLLECTIONS.messages),
      orderBy('createdAt', 'asc'),
      limitToLast(MESSAGE_LIMIT),
    );

    const unsubscribe = onSnapshot(
      messagesQuery,
      // Metadata changes let us flip a message from "Sending…" to its real time.
      { includeMetadataChanges: true },
      (snapshot) => {
        setMessages(snapshot.docs.map(toMessage));
        setLoading(false);
        setError(null);
      },
      (err) => {
        console.error('[useMessages] listener error:', err);
        setError(friendlyFirebaseError(err));
        setLoading(false);
      },
    );

    // Detach the realtime listener when the chat room unmounts.
    return unsubscribe;
  }, []);

  const sendMessage = useCallback(async ({ text, username, clientId }) => {
    const trimmed = String(text ?? '').trim();
    if (!trimmed) return;
    if (trimmed.length > MESSAGE_MAX) {
      throw new Error(`Messages can be at most ${MESSAGE_MAX} characters.`);
    }
    try {
      await addDoc(collection(db, COLLECTIONS.messages), {
        text: trimmed,
        username,
        clientId,
        createdAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('[useMessages] send failed:', err);
      throw new Error(friendlyFirebaseError(err));
    }
  }, []);

  return { messages, loading, error, sendMessage };
}

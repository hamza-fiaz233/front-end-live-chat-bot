import { useCallback, useRef, useState } from 'react';
import { deleteDoc, doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, COLLECTIONS } from '../firebase.js';
import { geminiModel, GEMINI_BOT } from '../gemini.js';
import { MESSAGE_MAX } from '../utils/validation.js';

const CONTEXT_MESSAGES = 10;
const TYPING_REFRESH_MS = 3_000; // readers treat typing docs older than 6 s as stale

/**
 * Publishes "Gemini is typing…" to everyone via the shared typing collection
 * while a reply is being generated. Returns a function that removes it.
 */
function startBotTyping() {
  const ref = doc(db, COLLECTIONS.typing, GEMINI_BOT.clientId);
  const write = () =>
    setDoc(ref, { username: GEMINI_BOT.username, updatedAt: serverTimestamp() }).catch(() => {});
  write();
  const intervalId = window.setInterval(write, TYPING_REFRESH_MS);
  return () => {
    window.clearInterval(intervalId);
    deleteDoc(ref).catch(() => {});
  };
}
// "@gemini question" (case-insensitive). Captures the question.
const MENTION = /^@gemini\b[\s,:]*(.*)$/is;

/** Returns the question if the text is addressed to Gemini, otherwise null. */
export function parseGeminiMention(text) {
  const match = String(text ?? '').trim().match(MENTION);
  return match ? match[1].trim() : null;
}

function friendlyGeminiError(err) {
  const msg = String(err?.message ?? '');
  if (/api-not-enabled|not been used|disabled|AI Logic/i.test(msg)) {
    return 'Gemini is not enabled for this Firebase project. In the Firebase console open AI Logic → Get started → Gemini Developer API.';
  }
  if (/quota|429|resource.?exhausted/i.test(msg)) {
    return 'Gemini is busy (rate limit reached). Please wait a moment and try again.';
  }
  if (/not.?found|404|model/i.test(msg)) {
    return 'The Gemini model was not found. Set VITE_GEMINI_MODEL in .env to a current model name.';
  }
  if (/safety|blocked/i.test(msg)) {
    return "Gemini declined to answer that question.";
  }
  return 'Gemini could not answer right now. Please try again.';
}

/**
 * Gemini chat assistant.
 * Only the browser of the person who asked calls Gemini, so the room gets
 * exactly one reply (not one per connected user). The reply is saved as a
 * normal message, so everyone sees it through the existing onSnapshot listener.
 */
export function useGemini({ messages, username, sendMessage }) {
  const [thinking, setThinking] = useState(false);
  const [error, setError] = useState(null);

  // Read the latest messages through a ref so askGemini keeps a stable
  // identity and doesn't re-render the input on every new message.
  const messagesRef = useRef(messages);
  messagesRef.current = messages;

  const askGemini = useCallback(
    async (question) => {
      if (!question) {
        setError('Type a question after @gemini, e.g. "@gemini what is React?"');
        return;
      }
      if (!geminiModel) return;
      setError(null);
      setThinking(true);
      const stopBotTyping = startBotTyping();
      try {
        // Earlier conversation for context (the question itself is sent separately).
        const recent = messagesRef.current
          .filter((m) => !(m.username === username && parseGeminiMention(m.text) === question))
          .slice(-CONTEXT_MESSAGES)
          .map((m) => `${m.username}: ${m.text}`)
          .join('\n');
        const prompt = `${recent ? `Recent chat messages:\n${recent}\n\n` : ''}${username} asks you: ${question}`;
        const result = await geminiModel.generateContent(prompt);
        let reply = result.response.text().trim();
        if (reply.length > MESSAGE_MAX) reply = `${reply.slice(0, MESSAGE_MAX - 1)}…`; // rules allow 500 max
        await sendMessage({
          text: reply || "Sorry, I couldn't come up with an answer.",
          username: GEMINI_BOT.username,
          clientId: GEMINI_BOT.clientId,
        });
      } catch (err) {
        console.error('[useGemini] request failed:', err);
        setError(friendlyGeminiError(err));
      } finally {
        stopBotTyping();
        setThinking(false);
      }
    },
    [username, sendMessage],
  );

  const clearError = useCallback(() => setError(null), []);

  return { askGemini, thinking, error, clearError };
}

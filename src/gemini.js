import { getAI, getGenerativeModel, GoogleAIBackend } from 'firebase/ai';
import { app } from './firebase.js';

/**
 * Gemini via Firebase AI Logic.
 * No Gemini API key lives in this code: requests go through your Firebase
 * project, which must have AI Logic enabled (see README → "Gemini AI assistant").
 */
export const GEMINI_MODEL = import.meta.env.VITE_GEMINI_MODEL || 'gemini-3.5-flash-lite';

/** Bot identity used for Gemini's messages (must satisfy firestore.rules). */
export const GEMINI_BOT = { username: 'Gemini', clientId: 'gemini-bot' };

const ai = app ? getAI(app, { backend: new GoogleAIBackend() }) : null;

export const geminiModel = ai
  ? getGenerativeModel(ai, {
      model: GEMINI_MODEL,
      systemInstruction:
        'You are Gemini, a friendly assistant inside a public group chat room. ' +
        'Answer the user\'s question helpfully in plain text (no markdown, no code fences), ' +
        'in under 80 words. Be kind and concise.',
    })
  : null;

import { initializeApp } from 'firebase/app';
import { getFirestore } from 'firebase/firestore';

/**
 * Firebase configuration is read from Vite environment variables
 * (see .env.example). Only variables prefixed with VITE_ reach the browser.
 *
 * Note: Firebase web config values are NOT secrets — they identify your
 * project. Access control is enforced by firestore.rules.
 */
const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const ENV_NAMES = {
  apiKey: 'VITE_FIREBASE_API_KEY',
  authDomain: 'VITE_FIREBASE_AUTH_DOMAIN',
  projectId: 'VITE_FIREBASE_PROJECT_ID',
  storageBucket: 'VITE_FIREBASE_STORAGE_BUCKET',
  messagingSenderId: 'VITE_FIREBASE_MESSAGING_SENDER_ID',
  appId: 'VITE_FIREBASE_APP_ID',
};

// Firestore only strictly needs these three; the rest are listed for completeness.
const REQUIRED_KEYS = ['apiKey', 'projectId', 'appId'];

/** Names of required env variables that are missing (empty array when configured). */
export const missingEnvVars = REQUIRED_KEYS.filter((key) => !firebaseConfig[key]).map(
  (key) => ENV_NAMES[key],
);

export const isFirebaseConfigured = missingEnvVars.length === 0;

// Only initialise when configured, so a missing .env shows a friendly
// setup screen instead of crashing the whole app.
export const app = isFirebaseConfigured ? initializeApp(firebaseConfig) : null;
export const db = app ? getFirestore(app) : null;

/** Firestore collection names used across the app. */
export const COLLECTIONS = {
  messages: 'messages',
  presence: 'presence',
  typing: 'typing',
};

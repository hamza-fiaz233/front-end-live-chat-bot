import { useCallback, useMemo, useState } from 'react';
import Login from './components/Login.jsx';
import ChatRoom from './components/ChatRoom.jsx';
import ErrorBanner from './components/ErrorBanner.jsx';
import ThemeToggle from './components/ThemeToggle.jsx';
import { useTheme } from './hooks/useTheme.js';
import { isFirebaseConfigured, missingEnvVars } from './firebase.js';
import {
  STORAGE_KEYS,
  getClientId,
  readStorage,
  removeStorage,
  writeStorage,
} from './utils/storage.js';
import { normalizeUsername, validateUsername } from './utils/validation.js';

/** Restore a saved username, ignoring anything invalid (e.g. edited by hand). */
function getSavedUsername() {
  const saved = readStorage(STORAGE_KEYS.username);
  return saved && !validateUsername(saved) ? normalizeUsername(saved) : null;
}

/** Shown instead of the app when the .env file hasn't been filled in. */
function SetupRequired({ isDark, onToggleTheme }) {
  return (
    <div className="relative flex min-h-dvh items-center justify-center px-4 py-10">
      <div className="absolute top-4 right-4">
        <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
      </div>
      <main className="w-full max-w-lg space-y-4">
        <h1 className="text-2xl font-bold">Firebase setup required</h1>
        <ErrorBanner
          title="Missing environment variables"
          message={`Add these to your .env file, then restart "npm run dev": ${missingEnvVars.join(', ')}`}
        />
        <p className="text-sm text-slate-600 dark:text-slate-400">
          Copy <code className="rounded bg-slate-200 px-1 dark:bg-slate-800">.env.example</code> to{' '}
          <code className="rounded bg-slate-200 px-1 dark:bg-slate-800">.env</code> and paste the config of
          your Firebase web app. See README.md for step-by-step instructions.
        </p>
      </main>
    </div>
  );
}

/** Top-level: owns the username and decides which screen to show. */
export default function App() {
  const { isDark, toggleTheme } = useTheme();
  const [username, setUsername] = useState(getSavedUsername);
  const clientId = useMemo(getClientId, []);

  const handleJoin = useCallback((name) => {
    writeStorage(STORAGE_KEYS.username, name);
    setUsername(name);
  }, []);

  const handleLeave = useCallback(() => {
    // Unmounting ChatRoom removes our presence/typing docs (see hooks).
    removeStorage(STORAGE_KEYS.username);
    setUsername(null);
  }, []);

  if (!isFirebaseConfigured) {
    return <SetupRequired isDark={isDark} onToggleTheme={toggleTheme} />;
  }

  return username ? (
    <ChatRoom
      username={username}
      clientId={clientId}
      onLeave={handleLeave}
      isDark={isDark}
      onToggleTheme={toggleTheme}
    />
  ) : (
    <Login onJoin={handleJoin} isDark={isDark} onToggleTheme={toggleTheme} />
  );
}

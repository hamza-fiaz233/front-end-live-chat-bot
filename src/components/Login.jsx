import { useId, useState } from 'react';
import PropTypes from 'prop-types';
import ThemeToggle from './ThemeToggle.jsx';
import { ChatIcon } from './Icons.jsx';
import {
  USERNAME_MAX,
  USERNAME_MIN,
  normalizeUsername,
  validateUsername,
} from '../utils/validation.js';

export default function Login({ onJoin, isDark, onToggleTheme }) {
  const [name, setName] = useState('');
  const [touched, setTouched] = useState(false);
  const inputId = useId();
  const errorId = useId();
  const hintId = useId();

  // Only show validation errors after the first submit attempt.
  const error = touched ? validateUsername(name) : null;
  const length = normalizeUsername(name).length;

  const handleSubmit = (event) => {
    event.preventDefault();
    setTouched(true);
    if (validateUsername(name)) return;
    onJoin(normalizeUsername(name));
  };

  return (
    <div className="relative flex min-h-dvh flex-col items-center justify-center bg-gradient-to-br from-indigo-50 via-slate-100 to-violet-100 px-4 py-10 dark:from-slate-950 dark:via-slate-900 dark:to-indigo-950">
      <div className="absolute top-4 right-4">
        <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />
      </div>

      <main className="animate-message-in w-full max-w-sm rounded-3xl border border-white/60 bg-white/90 p-8 shadow-xl shadow-indigo-900/5 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 dark:shadow-black/30">
        <div className="mb-6 flex flex-col items-center text-center">
          <span className="mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-600 text-white shadow-lg shadow-indigo-600/30">
            <ChatIcon className="h-7 w-7" />
          </span>
          <h1 className="text-2xl font-bold tracking-tight">Real-Time Chat</h1>
          <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
            Pick a username to join the conversation.
          </p>
        </div>

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor={inputId} className="mb-1.5 block text-sm font-medium">
              Username
            </label>
            <input
              id={inputId}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={USERNAME_MAX + 10 /* allow spaces that get trimmed */}
              autoComplete="nickname"
              autoFocus
              placeholder="e.g. Hamza"
              aria-invalid={Boolean(error)}
              aria-describedby={error ? `${errorId} ${hintId}` : hintId}
              className={`focus-ring block w-full rounded-xl border bg-white px-4 py-3 text-base text-slate-900 placeholder:text-slate-400 transition-colors dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-500 ${
                error
                  ? 'border-red-400 dark:border-red-500'
                  : 'border-slate-300 hover:border-slate-400 dark:border-slate-700 dark:hover:border-slate-600'
              }`}
            />
            <div className="mt-1.5 flex justify-between gap-2 text-xs">
              <p
                id={errorId}
                className="text-red-600 dark:text-red-400"
                aria-live="polite"
              >
                {error ?? ''}
              </p>
              <p
                id={hintId}
                className={`shrink-0 tabular-nums ${length > USERNAME_MAX ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}
              >
                <span className="sr-only">
                  Between {USERNAME_MIN} and {USERNAME_MAX} characters.{' '}
                </span>
                {length}/{USERNAME_MAX}
              </p>
            </div>
          </div>

          <button
            type="submit"
            className="focus-ring w-full rounded-xl bg-indigo-600 px-4 py-3 font-semibold text-white shadow-md shadow-indigo-600/25 transition hover:bg-indigo-700 active:scale-[0.99]"
          >
            Join chat
          </button>
        </form>
      </main>

      <p className="mt-6 text-xs text-slate-500 dark:text-slate-400">
        Messages are public to everyone in the room.
      </p>
    </div>
  );
}

Login.propTypes = {
  onJoin: PropTypes.func.isRequired,
  isDark: PropTypes.bool.isRequired,
  onToggleTheme: PropTypes.func.isRequired,
};

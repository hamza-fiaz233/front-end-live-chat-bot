import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import Message from './Message.jsx';
import MessageInput from './MessageInput.jsx';
import OnlineUsers from './OnlineUsers.jsx';
import TypingIndicator from './TypingIndicator.jsx';
import ThemeToggle from './ThemeToggle.jsx';
import ErrorBanner from './ErrorBanner.jsx';
import { ArrowDownIcon, ChatIcon, LogOutIcon, UsersIcon, XIcon } from './Icons.jsx';
import { useMessages } from '../hooks/useMessages.js';
import { usePresence } from '../hooks/usePresence.js';
import { useTyping } from '../hooks/useTyping.js';
import { useOnlineStatus } from '../hooks/useOnlineStatus.js';
import { parseGeminiMention, useGemini } from '../hooks/useGemini.js';
import { GEMINI_BOT } from '../gemini.js';

const NEAR_BOTTOM_PX = 120;

function prefersReducedMotion() {
  return window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
}

export default function ChatRoom({ username, clientId, onLeave, isDark, onToggleTheme }) {
  const { messages, loading, error: messagesError, sendMessage } = useMessages();
  const { onlineUsers, error: presenceError } = usePresence(clientId, username);
  const { typingUsers, notifyTyping, stopTyping } = useTyping(clientId, username);
  const isOnline = useOnlineStatus();
  const {
    askGemini,
    thinking: geminiThinking,
    error: geminiError,
    clearError: clearGeminiError,
  } = useGemini({ messages, username, sendMessage });

  const [sendError, setSendError] = useState(null);
  const [showUsers, setShowUsers] = useState(false); // mobile/tablet drawer
  const [hasUnseen, setHasUnseen] = useState(false);

  const listRef = useRef(null);
  const isNearBottomRef = useRef(true);
  // True while a programmatic smooth scroll is animating. Its intermediate
  // scroll events must not be mistaken for the user scrolling up.
  const autoScrollingRef = useRef(false);
  const lastMessageIdRef = useRef(null);
  const usersButtonRef = useRef(null);

  // ---------- Auto-scroll ----------
  const scrollToBottom = useCallback((smooth) => {
    const el = listRef.current;
    if (!el) return;
    const animate = smooth && !prefersReducedMotion();
    isNearBottomRef.current = true; // we're about to be at the bottom
    autoScrollingRef.current = animate;
    setHasUnseen(false);
    el.scrollTo({ top: el.scrollHeight, behavior: animate ? 'smooth' : 'auto' });
  }, []);

  const handleScroll = useCallback(() => {
    const el = listRef.current;
    if (!el) return;
    const distance = el.scrollHeight - el.scrollTop - el.clientHeight;
    if (autoScrollingRef.current) {
      // Ignore mid-animation events; the animation ends once we reach the bottom.
      if (distance < NEAR_BOTTOM_PX) autoScrollingRef.current = false;
      return;
    }
    isNearBottomRef.current = distance < NEAR_BOTTOM_PX;
    if (isNearBottomRef.current) setHasUnseen(false);
  }, []);

  // Any real user scroll gesture cancels "auto-scroll in progress".
  const handleUserScrollIntent = useCallback(() => {
    autoScrollingRef.current = false;
  }, []);

  // useLayoutEffect runs before paint, so there's no visible jump.
  useLayoutEffect(() => {
    const last = messages[messages.length - 1];
    if (!last) return;
    const isFirstLoad = lastMessageIdRef.current === null;
    const isNewMessage = last.id !== lastMessageIdRef.current;
    lastMessageIdRef.current = last.id;
    if (!isNewMessage) return; // metadata-only update (e.g. "Sending…" -> time)

    // Always follow my own messages; follow others only if I'm near the bottom.
    if (isFirstLoad) scrollToBottom(false);
    else if (last.clientId === clientId || isNearBottomRef.current) scrollToBottom(true);
    else setHasUnseen(true);
  }, [messages, clientId, scrollToBottom]);

  // ---------- Sending ----------
  const handleSend = useCallback(
    async (text) => {
      setSendError(null);
      try {
        await sendMessage({ text, username, clientId });
      } catch (err) {
        setSendError(err.message);
        throw err; // lets MessageInput restore the unsent text
      }
      // "@gemini ..." → ask the AI after the question itself is posted.
      const question = parseGeminiMention(text);
      if (question !== null) askGemini(question);
    },
    [sendMessage, username, clientId, askGemini],
  );

  // ---------- Online users drawer (below lg) ----------
  const closeUsers = useCallback(() => {
    setShowUsers(false);
    usersButtonRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!showUsers) return undefined;
    const handleKey = (e) => e.key === 'Escape' && closeUsers();
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [showUsers, closeUsers]);

  const bannerError = messagesError || presenceError;

  // Show "Gemini is typing…" instantly for the asker (others get it via Firestore).
  const typingNames = useMemo(
    () =>
      geminiThinking && !typingUsers.includes(GEMINI_BOT.username)
        ? [...typingUsers, GEMINI_BOT.username]
        : typingUsers,
    [geminiThinking, typingUsers],
  );

  return (
    <div className="flex h-dvh flex-col overflow-hidden bg-slate-100 dark:bg-slate-950">
      {/* ---------- Header ---------- */}
      <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/90 pt-[env(safe-area-inset-top)] shadow-sm backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex h-16 items-center gap-3 px-3 sm:px-6">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-md shadow-indigo-600/30">
            <ChatIcon className="h-5 w-5" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-base font-bold sm:text-lg">Real-Time Chat</h1>
            <p className="truncate text-xs text-slate-600 dark:text-slate-400">
              Signed in as <span className="font-semibold text-slate-800 dark:text-slate-200">{username}</span>
            </p>
          </div>

          <button
            ref={usersButtonRef}
            type="button"
            onClick={() => setShowUsers(true)}
            aria-label={`Show online users (${onlineUsers.length} online)`}
            aria-expanded={showUsers}
            aria-controls="online-users-drawer"
            className="focus-ring inline-flex h-10 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-200 lg:hidden dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <UsersIcon className="h-5 w-5" />
            <span className="tabular-nums">{onlineUsers.length}</span>
          </button>

          <ThemeToggle isDark={isDark} onToggle={onToggleTheme} />

          <button
            type="button"
            onClick={onLeave}
            aria-label="Leave chat"
            className="focus-ring inline-flex h-10 items-center gap-2 rounded-full px-3 text-sm font-medium text-slate-700 transition-colors hover:bg-red-50 hover:text-red-700 dark:text-slate-200 dark:hover:bg-red-950/50 dark:hover:text-red-300"
          >
            <LogOutIcon className="h-5 w-5" />
            <span className="hidden sm:inline">Leave chat</span>
          </button>
        </div>
      </header>

      <div className="flex min-h-0 flex-1">
        {/* ---------- Main chat column ---------- */}
        <main className="relative flex min-w-0 flex-1 flex-col">
          {(bannerError || sendError || geminiError || !isOnline) && (
            <div className="space-y-2 px-3 pt-3 sm:px-6">
              {!isOnline && (
                <ErrorBanner
                  variant="warning"
                  title="You're offline"
                  message="Messages you send will be delivered when your connection returns."
                />
              )}
              {bannerError && <ErrorBanner title="Connection problem" message={bannerError} />}
              {sendError && (
                <ErrorBanner
                  title="Message not sent"
                  message={sendError}
                  onDismiss={() => setSendError(null)}
                />
              )}
              {geminiError && (
                <ErrorBanner variant="warning" title="Gemini" message={geminiError} onDismiss={clearGeminiError} />
              )}
            </div>
          )}

          <div
            ref={listRef}
            onScroll={handleScroll}
            onWheel={handleUserScrollIntent}
            onTouchStart={handleUserScrollIntent}
            onKeyDown={handleUserScrollIntent}
            tabIndex={0}
            aria-label="Message history"
            className="scrollbar-thin flex-1 overflow-y-auto overscroll-contain px-3 py-4 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-inset sm:px-6"
          >
            {loading ? (
              <div className="flex h-full flex-col items-center justify-center gap-3 text-slate-500 dark:text-slate-400" role="status">
                <span className="h-8 w-8 animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600 dark:border-indigo-900 dark:border-t-indigo-400" />
                <p className="text-sm">Loading messages…</p>
              </div>
            ) : messages.length === 0 && !messagesError ? (
              <div className="flex h-full flex-col items-center justify-center text-center">
                <span className="mb-3 text-5xl" aria-hidden="true">👋</span>
                <p className="text-lg font-semibold">No messages yet, say hello!</p>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">
                  Be the first to start the conversation.
                </p>
                <p className="mt-3 rounded-full bg-indigo-50 px-3 py-1 text-xs text-indigo-800 dark:bg-indigo-950/60 dark:text-indigo-200">
                  Tip: start a message with <strong>@gemini</strong> to ask the AI assistant
                </p>
              </div>
            ) : null}

            {/* role="log" + aria-live announces new messages to screen readers. */}
            <ol
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              aria-label="Chat messages"
              className="mx-auto flex max-w-4xl flex-col gap-4"
            >
              {messages.map((m) => (
                <Message
                  key={m.id}
                  text={m.text}
                  username={m.username}
                  createdAt={m.createdAt}
                  pending={m.pending}
                  isOwn={m.clientId === clientId}
                  isBot={m.clientId === GEMINI_BOT.clientId}
                />
              ))}
            </ol>
          </div>

          {hasUnseen && (
            <button
              type="button"
              onClick={() => scrollToBottom(true)}
              className="focus-ring animate-message-in absolute bottom-32 left-1/2 z-10 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-lg transition hover:bg-indigo-700"
            >
              <ArrowDownIcon className="h-4 w-4" />
              New messages
            </button>
          )}

          <TypingIndicator names={typingNames} />
          <MessageInput onSend={handleSend} onTyping={notifyTyping} onStopTyping={stopTyping} />
        </main>

        {/* ---------- Desktop sidebar ---------- */}
        <aside className="hidden w-64 shrink-0 border-l border-slate-200 bg-white lg:block dark:border-slate-800 dark:bg-slate-900">
          <OnlineUsers users={onlineUsers} currentClientId={clientId} />
        </aside>
      </div>

      {/* ---------- Mobile / tablet drawer ---------- */}
      {showUsers && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <button
            type="button"
            aria-label="Close online users"
            tabIndex={-1}
            onClick={closeUsers}
            className="animate-fade-in absolute inset-0 bg-slate-900/50 backdrop-blur-sm"
          />
          <div
            id="online-users-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Online users"
            className="animate-fade-in absolute top-0 right-0 flex h-dvh w-72 max-w-[85vw] flex-col bg-white pt-[env(safe-area-inset-top)] shadow-2xl dark:bg-slate-900"
          >
            <div className="flex justify-end px-2 pt-2">
              <button
                type="button"
                onClick={closeUsers}
                aria-label="Close online users"
                autoFocus
                className="focus-ring inline-flex h-10 w-10 items-center justify-center rounded-full text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                <XIcon />
              </button>
            </div>
            <div className="min-h-0 flex-1">
              <OnlineUsers users={onlineUsers} currentClientId={clientId} />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

ChatRoom.propTypes = {
  username: PropTypes.string.isRequired,
  clientId: PropTypes.string.isRequired,
  onLeave: PropTypes.func.isRequired,
  isDark: PropTypes.bool.isRequired,
  onToggleTheme: PropTypes.func.isRequired,
};

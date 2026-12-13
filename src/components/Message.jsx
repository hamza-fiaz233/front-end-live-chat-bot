import { memo } from 'react';
import PropTypes from 'prop-types';
import Avatar from './Avatar.jsx';
import { formatFullDate, formatMessageTime } from '../utils/format.js';

/**
 * A single chat bubble. Receives primitive props only, so React.memo can
 * skip re-rendering existing messages when a new snapshot arrives.
 * Text is rendered as a normal React child (auto-escaped) — never as HTML.
 */
function Message({ text, username, createdAt, pending, isOwn, isBot }) {
  let timeLabel;
  if (createdAt != null) timeLabel = formatMessageTime(createdAt);
  else timeLabel = pending ? 'Sending…' : 'Just now'; // serverTimestamp not resolved yet

  return (
    <li className={`animate-message-in flex items-end gap-2 sm:gap-3 ${isOwn ? 'flex-row-reverse' : ''}`}>
      {isBot ? (
        <span
          aria-hidden="true"
          className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 via-indigo-500 to-fuchsia-500 text-base shadow-sm"
        >
          ✨
        </span>
      ) : (
        <Avatar name={username} />
      )}

      <div className={`flex max-w-[82%] min-w-0 flex-col sm:max-w-[70%] ${isOwn ? 'items-end' : 'items-start'}`}>
        <div className={`mb-1 flex items-baseline gap-2 px-1 text-xs ${isOwn ? 'flex-row-reverse' : ''}`}>
          <span className="font-semibold text-slate-700 dark:text-slate-200">
            {username}
            {isOwn && <span className="font-normal text-slate-500 dark:text-slate-400"> (you)</span>}
            {isBot && (
              <span className="ml-1.5 rounded bg-indigo-100 px-1.5 py-px text-[10px] font-bold tracking-wide text-indigo-800 uppercase dark:bg-indigo-900/60 dark:text-indigo-200">
                AI
              </span>
            )}
          </span>
          {createdAt != null ? (
            <time
              dateTime={new Date(createdAt).toISOString()}
              title={formatFullDate(createdAt)}
              className="text-slate-500 dark:text-slate-400"
            >
              {timeLabel}
            </time>
          ) : (
            <span className="text-slate-500 italic dark:text-slate-400">{timeLabel}</span>
          )}
        </div>

        <p
          className={`rounded-2xl px-4 py-2 text-[15px] leading-relaxed whitespace-pre-wrap wrap-anywhere shadow-sm transition-opacity ${
            isOwn
              ? 'rounded-br-md bg-indigo-600 text-white'
              : isBot
                ? 'rounded-bl-md border border-indigo-200 bg-indigo-50 text-slate-900 dark:border-indigo-800/70 dark:bg-indigo-950/60 dark:text-slate-100'
                : 'rounded-bl-md border border-slate-200 bg-white text-slate-900 dark:border-slate-700/70 dark:bg-slate-800 dark:text-slate-100'
          } ${pending ? 'opacity-70' : ''}`}
        >
          {text}
        </p>
      </div>
    </li>
  );
}

Message.propTypes = {
  text: PropTypes.string.isRequired,
  username: PropTypes.string.isRequired,
  createdAt: PropTypes.number, // epoch millis, null while serverTimestamp is pending
  pending: PropTypes.bool,
  isOwn: PropTypes.bool,
  isBot: PropTypes.bool, // message written by the Gemini assistant
};

export default memo(Message);

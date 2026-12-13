import { memo } from 'react';
import PropTypes from 'prop-types';

function describe(names) {
  if (names.length === 1) return `${names[0]} is typing…`;
  if (names.length === 2) return `${names[0]} and ${names[1]} are typing…`;
  if (names.length === 3) return `${names[0]}, ${names[1]} and ${names[2]} are typing…`;
  return 'Several people are typing…';
}

/** Fixed-height row so the layout doesn't jump when someone starts typing. */
function TypingIndicator({ names }) {
  const active = names.length > 0;
  return (
    <div className="h-6 px-4 sm:px-6" aria-live="polite" aria-atomic="true">
      {active && (
        <p className="animate-fade-in flex items-center gap-2 text-xs text-slate-600 dark:text-slate-400">
          <span className="inline-flex gap-0.5" aria-hidden="true">
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.3s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500 [animation-delay:-0.15s]" />
            <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-indigo-500" />
          </span>
          <span className="truncate">{describe(names)}</span>
        </p>
      )}
    </div>
  );
}

TypingIndicator.propTypes = {
  names: PropTypes.arrayOf(PropTypes.string).isRequired,
};

export default memo(TypingIndicator);

import PropTypes from 'prop-types';
import { AlertIcon, XIcon } from './Icons.jsx';

const VARIANTS = {
  error:
    'border-red-200 bg-red-50 text-red-800 dark:border-red-900/60 dark:bg-red-950/60 dark:text-red-200',
  warning:
    'border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/60 dark:text-amber-100',
};

/** Friendly, dismissible banner for connection / permission / send errors. */
export default function ErrorBanner({ message, title, variant = 'error', onDismiss }) {
  return (
    <div
      role="alert"
      className={`animate-fade-in flex items-start gap-3 rounded-xl border px-4 py-3 text-sm shadow-sm ${VARIANTS[variant]}`}
    >
      <AlertIcon className="mt-0.5 h-5 w-5 shrink-0" />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <p className="break-words">{message}</p>
      </div>
      {onDismiss && (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss message"
          className="focus-ring -m-1 rounded-md p-1 opacity-70 transition-opacity hover:opacity-100"
        >
          <XIcon className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

ErrorBanner.propTypes = {
  message: PropTypes.string.isRequired,
  title: PropTypes.string,
  variant: PropTypes.oneOf(['error', 'warning']),
  onDismiss: PropTypes.func,
};

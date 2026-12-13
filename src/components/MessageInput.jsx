import { useCallback, useEffect, useId, useRef, useState } from 'react';
import PropTypes from 'prop-types';
import EmojiPicker from './EmojiPicker.jsx';
import { SendIcon, SmileIcon } from './Icons.jsx';
import { MESSAGE_MAX } from '../utils/validation.js';

const MAX_TEXTAREA_HEIGHT = 140; // px, roughly 5 lines before scrolling

export default function MessageInput({ onSend, onTyping, onStopTyping, disabled = false }) {
  const [text, setText] = useState('');
  const [sending, setSending] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const textareaRef = useRef(null);
  const emojiButtonRef = useRef(null);
  const counterId = useId();

  const trimmedLength = text.trim().length;
  const canSend = trimmedLength > 0 && text.length <= MESSAGE_MAX && !sending && !disabled;
  const nearLimit = text.length >= MESSAGE_MAX - 50;

  // Auto-grow the textarea with its content, up to a max height.
  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }, [text]);

  const submit = useCallback(async () => {
    if (!canSend) return;
    const toSend = text;
    // Optimistically clear the box; restore the text if sending fails.
    setText('');
    setSending(true);
    onStopTyping();
    try {
      await onSend(toSend);
    } catch {
      setText(toSend);
    } finally {
      setSending(false);
      textareaRef.current?.focus();
    }
  }, [canSend, text, onSend, onStopTyping]);

  const handleSubmit = (event) => {
    event.preventDefault();
    submit();
  };

  const handleKeyDown = (event) => {
    // Enter sends; Shift+Enter inserts a newline. Ignore Enter while an IME
    // (e.g. Japanese/Chinese input) is composing text.
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault();
      submit();
    }
  };

  const handleChange = (event) => {
    setText(event.target.value.slice(0, MESSAGE_MAX));
    if (event.target.value.trim()) onTyping();
    else onStopTyping();
  };

  // Insert the emoji at the caret position instead of appending at the end.
  const insertEmoji = useCallback(
    (emoji) => {
      const el = textareaRef.current;
      const start = el?.selectionStart ?? text.length;
      const end = el?.selectionEnd ?? text.length;
      const next = text.slice(0, start) + emoji + text.slice(end);
      if (next.length > MESSAGE_MAX) return;
      setText(next);
      onTyping();
      requestAnimationFrame(() => {
        if (!el) return;
        const caret = start + emoji.length;
        el.focus();
        el.setSelectionRange(caret, caret);
      });
    },
    [text, onTyping],
  );

  const closePicker = useCallback(({ restoreFocus } = {}) => {
    setPickerOpen(false);
    if (restoreFocus) emojiButtonRef.current?.focus();
  }, []);

  return (
    <form
      onSubmit={handleSubmit}
      className="border-t border-slate-200 bg-white/90 px-3 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:px-6 dark:border-slate-800 dark:bg-slate-900/90"
    >
      <div className="relative mx-auto flex max-w-4xl items-end gap-2">
        {pickerOpen && <EmojiPicker onSelect={insertEmoji} onClose={closePicker} />}

        <button
          ref={emojiButtonRef}
          type="button"
          data-emoji-toggle
          onClick={() => setPickerOpen((open) => !open)}
          aria-label={pickerOpen ? 'Close emoji picker' : 'Open emoji picker'}
          aria-expanded={pickerOpen}
          aria-haspopup="dialog"
          disabled={disabled}
          className={`focus-ring inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-colors disabled:opacity-50 ${
            pickerOpen
              ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-900/60 dark:text-indigo-300'
              : 'text-slate-500 hover:bg-slate-100 hover:text-slate-800 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100'
          }`}
        >
          <SmileIcon className="h-6 w-6" />
        </button>

        <div className="relative min-w-0 flex-1">
          <label htmlFor="message-input" className="sr-only">
            Type a message
          </label>
          <textarea
            id="message-input"
            ref={textareaRef}
            rows={1}
            value={text}
            onChange={handleChange}
            onKeyDown={handleKeyDown}
            onBlur={onStopTyping}
            maxLength={MESSAGE_MAX}
            disabled={disabled}
            placeholder={disabled ? 'Connecting…' : 'Type a message… (@gemini to ask AI)'}
            aria-describedby={counterId}
            enterKeyHint="send"
            className="focus-ring scrollbar-thin block w-full resize-none rounded-3xl border border-slate-300 bg-slate-50 px-4 py-2.5 text-base leading-6 text-slate-900 placeholder:text-slate-500 transition-colors hover:border-slate-400 focus:bg-white disabled:opacity-60 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:placeholder:text-slate-400 dark:hover:border-slate-600 dark:focus:bg-slate-800"
          />
          <span
            id={counterId}
            className={`pointer-events-none absolute -top-5 right-3 text-[11px] tabular-nums transition-opacity ${
              nearLimit ? 'opacity-100' : 'opacity-0'
            } ${text.length >= MESSAGE_MAX ? 'text-red-600 dark:text-red-400' : 'text-slate-500 dark:text-slate-400'}`}
          >
            {text.length}/{MESSAGE_MAX}
            <span className="sr-only"> characters used</span>
          </span>
        </div>

        <button
          type="submit"
          disabled={!canSend}
          aria-label="Send message"
          className="focus-ring inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-indigo-600 text-white shadow-md shadow-indigo-600/30 transition hover:bg-indigo-700 active:scale-95 disabled:cursor-not-allowed disabled:bg-slate-300 disabled:shadow-none dark:disabled:bg-slate-700"
        >
          <SendIcon className="h-5 w-5 -translate-x-px translate-y-px" />
        </button>
      </div>
    </form>
  );
}

MessageInput.propTypes = {
  onSend: PropTypes.func.isRequired,
  onTyping: PropTypes.func.isRequired,
  onStopTyping: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
};

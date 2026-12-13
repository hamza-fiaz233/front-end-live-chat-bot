import { memo, useEffect, useRef, useState } from 'react';
import PropTypes from 'prop-types';

// A lightweight, dependency-free picker. Emojis are split with Array.from
// so multi-code-unit characters stay intact.
const CATEGORIES = [
  { id: 'smileys', label: 'Smileys', icon: '😀', emojis: Array.from('😀😃😄😁😆😅😂🤣😊😇🙂😉😍🥰😘😋😛😜🤪😎🤩🥳😏😴🤔🤗🤭🤫😐😬🙄😮😲🥺😢😭😤😡🤯😱🤠🤓😈👻💀🤖') },
  { id: 'gestures', label: 'Gestures', icon: '👍', emojis: Array.from('👍👎👌✌🤞🤟🤘🤙👋🙌👏🙏🤝💪👀👈👉👆👇✋🤚🖐🫶🤌') },
  { id: 'hearts', label: 'Hearts', icon: '❤️', emojis: ['❤️', '🧡', '💛', '💚', '💙', '💜', '🖤', '🤍', '🤎', '💔', '❣️', '💕', '💞', '💓', '💗', '💖', '💘', '💝', '💯', '✨', '🔥', '⭐', '🌟', '💫'] },
  { id: 'animals', label: 'Animals', icon: '🐶', emojis: Array.from('🐶🐱🐭🐹🐰🦊🐻🐼🐨🐯🦁🐮🐷🐸🐵🐔🐧🐦🦄🐝🦋🐢🐙🐬') },
  { id: 'food', label: 'Food', icon: '🍕', emojis: Array.from('🍎🍌🍉🍇🍓🍒🍑🥭🍍🥑🍔🍟🍕🌭🌮🌯🍣🍜🍩🍪🎂🍫☕🍵') },
  { id: 'activities', label: 'Activities', icon: '⚽', emojis: Array.from('⚽🏀🏈⚾🎾🏐🎱🏓🎮🎲🎯🎳🎸🎹🎤🎧🎬🎨🏆🥇🎉🎊🎁🎈') },
  { id: 'objects', label: 'Objects', icon: '💡', emojis: Array.from('💡💻📱⌚📷🔔📚✏📌📎🔑🔒🧠🚀✈🚗🏠⏰📅✅❌⚠❓💬') },
];

/**
 * Popover emoji picker. Closes on Escape or outside click and returns focus
 * to the toggle button (handled by the parent via onClose).
 */
function EmojiPicker({ onSelect, onClose }) {
  const [activeId, setActiveId] = useState(CATEGORIES[0].id);
  const panelRef = useRef(null);
  const active = CATEGORIES.find((c) => c.id === activeId) ?? CATEGORIES[0];

  useEffect(() => {
    // Move focus into the picker for keyboard users.
    panelRef.current?.querySelector('[data-emoji]')?.focus();

    const handleKey = (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose({ restoreFocus: true });
      }
    };
    const handlePointer = (event) => {
      // Ignore clicks on the toggle button itself (it toggles the picker).
      if (event.target.closest?.('[data-emoji-toggle]')) return;
      if (panelRef.current && !panelRef.current.contains(event.target)) onClose({ restoreFocus: false });
    };
    document.addEventListener('keydown', handleKey);
    document.addEventListener('pointerdown', handlePointer);
    return () => {
      document.removeEventListener('keydown', handleKey);
      document.removeEventListener('pointerdown', handlePointer);
    };
  }, [onClose]);

  return (
    <div
      ref={panelRef}
      role="dialog"
      aria-label="Emoji picker"
      className="animate-message-in absolute bottom-full left-0 z-30 mb-2 w-[min(20rem,calc(100vw-2rem))] overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl dark:border-slate-700 dark:bg-slate-800"
    >
      <div role="tablist" aria-label="Emoji categories" className="flex gap-0.5 border-b border-slate-200 p-1.5 dark:border-slate-700">
        {CATEGORIES.map((category) => (
          <button
            key={category.id}
            type="button"
            role="tab"
            aria-selected={category.id === activeId}
            aria-label={category.label}
            title={category.label}
            onClick={() => setActiveId(category.id)}
            className={`focus-ring flex h-8 flex-1 items-center justify-center rounded-lg text-lg transition-colors ${
              category.id === activeId
                ? 'bg-indigo-100 dark:bg-indigo-900/60'
                : 'hover:bg-slate-100 dark:hover:bg-slate-700'
            }`}
          >
            {category.icon}
          </button>
        ))}
      </div>

      <p className="px-3 pt-2 text-xs font-semibold text-slate-500 dark:text-slate-400">{active.label}</p>
      <div role="tabpanel" aria-label={active.label} className="scrollbar-thin grid max-h-52 grid-cols-8 gap-0.5 overflow-y-auto p-2">
        {active.emojis.map((emoji) => (
          <button
            key={emoji}
            type="button"
            data-emoji
            aria-label={`Insert ${emoji}`}
            onClick={() => onSelect(emoji)}
            className="focus-ring flex aspect-square items-center justify-center rounded-lg text-xl transition-transform hover:scale-110 hover:bg-slate-100 dark:hover:bg-slate-700"
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}

EmojiPicker.propTypes = {
  onSelect: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
};

export default memo(EmojiPicker);

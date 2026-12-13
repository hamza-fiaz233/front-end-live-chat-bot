const timeFormatter = new Intl.DateTimeFormat(undefined, {
  hour: 'numeric',
  minute: '2-digit',
});

const dateTimeFormatter = new Intl.DateTimeFormat(undefined, {
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const fullFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: 'full',
  timeStyle: 'short',
});

function isSameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** "10:42 AM" for today, "Mar 3, 10:42 AM" for older messages. */
export function formatMessageTime(millis) {
  if (millis == null) return '';
  const date = new Date(millis);
  return isSameDay(date, new Date()) ? timeFormatter.format(date) : dateTimeFormatter.format(date);
}

/** Long form used for the hover tooltip. */
export function formatFullDate(millis) {
  return millis == null ? '' : fullFormatter.format(new Date(millis));
}

/** "Hamza Fiaz" -> "HF", "hamza" -> "HA". */
export function getInitials(name) {
  const parts = String(name ?? '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return '?';
  if (parts.length === 1) return Array.from(parts[0]).slice(0, 2).join('').toUpperCase();
  return (Array.from(parts[0])[0] + Array.from(parts[parts.length - 1])[0]).toUpperCase();
}

// Full class strings (not built dynamically) so Tailwind can detect them.
// All -600/-700 shades keep white text above WCAG AA contrast.
const AVATAR_COLORS = [
  'bg-rose-600',
  'bg-orange-700',
  'bg-amber-700',
  'bg-emerald-700',
  'bg-teal-700',
  'bg-cyan-700',
  'bg-sky-700',
  'bg-blue-600',
  'bg-violet-600',
  'bg-fuchsia-700',
  'bg-pink-600',
  'bg-slate-600',
];

/** Deterministic color per username so each person keeps the same avatar color. */
export function avatarColor(name) {
  let hash = 0;
  for (const char of String(name ?? '')) {
    hash = (hash * 31 + char.codePointAt(0)) | 0;
  }
  return AVATAR_COLORS[Math.abs(hash) % AVATAR_COLORS.length];
}

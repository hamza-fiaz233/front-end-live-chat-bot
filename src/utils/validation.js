export const USERNAME_MIN = 2;
export const USERNAME_MAX = 20;
export const MESSAGE_MAX = 500;

/** Trims and collapses internal whitespace ("  Ann   Lee " -> "Ann Lee"). */
export function normalizeUsername(value) {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ');
}

/** Returns an error message, or null when the username is valid. */
export function validateUsername(value) {
  const name = normalizeUsername(value);
  if (!name) return 'Please enter a username.';
  if (name.length < USERNAME_MIN) return `Username must be at least ${USERNAME_MIN} characters.`;
  if (name.length > USERNAME_MAX) return `Username must be at most ${USERNAME_MAX} characters.`;
  return null;
}

export function isValidMessage(text) {
  const trimmed = String(text ?? '').trim();
  return trimmed.length > 0 && trimmed.length <= MESSAGE_MAX;
}

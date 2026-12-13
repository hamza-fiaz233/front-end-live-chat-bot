/**
 * localStorage wrappers. Storage can throw (Safari private mode, disabled
 * cookies, quota), so every access is guarded and the app keeps working
 * without persistence.
 */
export const STORAGE_KEYS = {
  username: 'chat:username',
  clientId: 'chat:clientId',
  theme: 'chat:theme', // also read by the inline script in index.html
};

export function readStorage(key) {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key, value) {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    /* ignore: persistence is a convenience, not a requirement */
  }
}

export function removeStorage(key) {
  try {
    window.localStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function generateId() {
  // crypto.randomUUID is only available in secure contexts (https / localhost).
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

/**
 * A stable random id for this browser. It identifies "my" messages and
 * names this browser's presence/typing documents, so two people who pick
 * the same username are still told apart.
 */
export function getClientId() {
  let id = readStorage(STORAGE_KEYS.clientId);
  if (!id) {
    id = generateId();
    writeStorage(STORAGE_KEYS.clientId, id);
  }
  return id;
}

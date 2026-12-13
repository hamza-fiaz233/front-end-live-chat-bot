/**
 * Presence and typing compare SERVER timestamps against the local clock.
 * If a user's device clock is off by more than a few seconds, everyone
 * would look offline. We estimate the offset (server time - local time)
 * from our own presence heartbeat once the server confirms it, and use
 * serverNow() for every freshness check.
 */
let offsetMs = 0;

export function updateServerOffset(serverMillis, localMillisAtReceipt = Date.now()) {
  const sample = serverMillis - localMillisAtReceipt;
  // Ignore absurd samples (e.g. stale cached docs).
  if (Math.abs(sample) < 24 * 60 * 60 * 1000) {
    offsetMs = sample;
  }
}

export function serverNow() {
  return Date.now() + offsetMs;
}

/* eslint-disable no-bitwise -- FNV-1a hashing works on 32-bit integers by definition */
/**
 * Daily challenge helpers. Every player gets the same game on the same local calendar day:
 * the date key is hashed into the engine's seed, so the first tray and every refill are fixed.
 */

/** Local calendar date as YYYY-MM-DD. Uses the device's time zone, so "today" matches the player's day. */
export function localDateKey(date: Date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

/** FNV-1a hash of the date key: the same key always gives the same seed. */
export function dailySeed(dateKey: string): number {
  let hash = 0x811c9dc5;
  for (let i = 0; i < dateKey.length; i++) {
    hash ^= dateKey.charCodeAt(i);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash >>> 0;
}

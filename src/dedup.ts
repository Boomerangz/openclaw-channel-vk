/**
 * Simple in-memory deduplication for VK message IDs.
 * VK's Long Poll can occasionally deliver duplicate events.
 */

const DEFAULT_TTL_MS = 60_000; // 1 minute

interface DedupEntry {
  expiresAt: number;
}

const store = new Map<string, DedupEntry>();

let cleanupTimer: ReturnType<typeof setInterval> | null = null;

function startCleanup(): void {
  if (cleanupTimer !== null) return;
  cleanupTimer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (entry.expiresAt <= now) {
        store.delete(key);
      }
    }
  }, DEFAULT_TTL_MS);
  // Don't keep the process alive just for cleanup
  if (typeof cleanupTimer === "object" && cleanupTimer !== null && "unref" in cleanupTimer) {
    (cleanupTimer as NodeJS.Timeout).unref();
  }
}

/**
 * Returns true if the message was already processed (duplicate).
 * Marks the message as processed if it was not seen before.
 */
export function isDuplicate(accountId: string, messageId: number | string): boolean {
  const key = `${accountId}:${messageId}`;
  const now = Date.now();
  const entry = store.get(key);

  if (entry && entry.expiresAt > now) {
    return true; // duplicate
  }

  store.set(key, { expiresAt: now + DEFAULT_TTL_MS });
  startCleanup();
  return false;
}

/**
 * Clear all dedup state (useful for testing or restart).
 */
export function clearDedup(): void {
  store.clear();
}

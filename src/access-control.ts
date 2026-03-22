import type { VkAccountConfig } from "./types.js";

/**
 * Normalize a VK user ID: strip "vk:" prefix if present, keep as string.
 */
export function normalizeUserId(raw: string): string {
  return raw.replace(/^vk:/i, "").trim();
}

/**
 * Check whether a sender is allowed to interact with the bot.
 * When dmPolicy is "open", everyone is allowed.
 * When dmPolicy is "allowlist", only explicitly listed user IDs are allowed.
 */
export function isSenderAllowed(userId: string, config: VkAccountConfig): boolean {
  const policy = config.dmPolicy ?? "open";

  if (policy === "open") {
    return true;
  }

  // allowlist mode
  const allowed = config.allowFrom ?? [];
  const normalized = normalizeUserId(userId);
  return allowed.some((entry) => normalizeUserId(entry) === normalized);
}

/**
 * Produce a human-readable hint for allowing a user.
 */
export function allowHint(userId: string): string {
  return `Add "${userId}" to channels.vk.allowFrom to allow this user.`;
}

import { VK } from "vk-io";
import type { VkAccountConfig, VkLogger } from "./types.js";

/**
 * Send a plain text message to a VK peer (user or chat).
 * peerId: positive number = user DM, 2000000000+ = group chat
 */
export async function sendText(
  config: VkAccountConfig,
  peerId: number,
  text: string,
  log?: VkLogger,
): Promise<void> {
  if (!config.token) {
    throw new Error("[vk] sendText: token is not configured");
  }

  const vk = new VK({ token: config.token });

  try {
    await vk.api.messages.send({
      peer_id: peerId,
      message: text,
      random_id: Math.floor(Math.random() * 2_147_483_647),
    });
    log?.debug?.(`[vk] sent message to peerId=${peerId}`);
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    log?.error?.(`[vk] sendText error peerId=${peerId}: ${msg}`);
    throw err;
  }
}

/**
 * Chunk long text into VK-safe pieces (max 4096 chars per message).
 * Splits on newlines where possible to avoid cutting words.
 */
export function chunkText(text: string, maxLen = 4096): string[] {
  if (text.length <= maxLen) return [text];

  const chunks: string[] = [];
  let remaining = text;

  while (remaining.length > maxLen) {
    let splitAt = remaining.lastIndexOf("\n", maxLen);
    if (splitAt <= 0) splitAt = maxLen;
    chunks.push(remaining.slice(0, splitAt));
    remaining = remaining.slice(splitAt).trimStart();
  }

  if (remaining.length > 0) {
    chunks.push(remaining);
  }

  return chunks;
}

/**
 * Send a potentially long message, splitting into chunks if needed.
 */
export async function sendTextSafe(
  config: VkAccountConfig,
  peerId: number,
  text: string,
  log?: VkLogger,
): Promise<void> {
  const chunks = chunkText(text);
  for (const chunk of chunks) {
    await sendText(config, peerId, chunk, log);
  }
}

import type { MessageContext } from "vk-io";
import { isSenderAllowed, allowHint } from "./access-control.js";
import { isDuplicate } from "./dedup.js";
import type { GatewayStartContext, VkLogger } from "./types.js";

/**
 * Handle an incoming VK message event and dispatch it into an OpenClaw session.
 */
export async function handleVkMessage(
  context: MessageContext,
  gatewayCtx: GatewayStartContext,
  log?: VkLogger,
): Promise<void> {
  const messageId = context.id;
  const senderId = context.senderId;
  const text = context.text ?? "";
  const accountId = gatewayCtx.account.accountId;

  // Skip outgoing messages (bot's own messages reflected back)
  if (context.isOutbox) {
    log?.debug?.(`[vk] skipping outbox message id=${messageId}`);
    return;
  }

  // Deduplication
  if (isDuplicate(accountId, messageId)) {
    log?.debug?.(`[vk] duplicate message id=${messageId}, skipping`);
    return;
  }

  const userId = String(senderId);

  // Access control
  if (!isSenderAllowed(userId, gatewayCtx.account.config)) {
    log?.warn?.(`[vk] blocked message from userId=${userId}. ${allowHint(userId)}`);
    return;
  }

  // Skip empty messages (e.g. stickers only, no text)
  if (!text.trim() && !hasAttachments(context)) {
    log?.debug?.(`[vk] skipping empty message id=${messageId}`);
    return;
  }

  const attachmentDescriptions = buildAttachmentDescriptions(context);
  const fullText = attachmentDescriptions.length > 0
    ? [text, ...attachmentDescriptions].filter(Boolean).join("\n")
    : text;

  log?.debug?.(`[vk] dispatching message id=${messageId} from userId=${userId}: "${fullText.slice(0, 80)}"`);

  // Update last event timestamp
  gatewayCtx.setStatus({
    ...gatewayCtx.getStatus(),
    lastEventAt: Date.now(),
  });

  await gatewayCtx.dispatch({
    peerId: userId,
    text: fullText,
    accountId,
  });
}

function hasAttachments(context: MessageContext): boolean {
  return (context.attachments?.length ?? 0) > 0;
}

function buildAttachmentDescriptions(context: MessageContext): string[] {
  if (!context.attachments?.length) return [];

  return context.attachments.map((att) => {
    // att.type is e.g. "photo", "doc", "audio", "video", "sticker"
    const type = (att as { type?: string }).type ?? "attachment";
    switch (type) {
      case "sticker":
        return "[стикер]";
      case "photo":
        return "[фото]";
      case "audio":
        return "[аудио]";
      case "video":
        return "[видео]";
      case "doc":
        return "[документ]";
      case "wall":
        return "[запись со стены]";
      case "link": {
        const url = (att as { url?: string }).url ?? "";
        return url ? `[ссылка: ${url}]` : "[ссылка]";
      }
      default:
        return `[${type}]`;
    }
  });
}

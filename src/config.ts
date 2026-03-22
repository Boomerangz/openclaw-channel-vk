import type { VkAccountConfig, VkConfig, ResolvedVkAccount } from "./types.js";

export function getConfig(cfg: unknown, accountId?: string | null): VkAccountConfig {
  const root = (cfg as { channels?: { vk?: VkConfig } })?.channels?.vk ?? ({} as VkConfig);
  if (accountId && accountId !== "default" && root.accounts?.[accountId]) {
    return mergeWithDefaults(root, root.accounts[accountId]!);
  }
  return root;
}

export function mergeWithDefaults(root: VkConfig, account: VkAccountConfig): VkAccountConfig {
  return {
    ...root,
    ...account,
    accounts: undefined,
  } as VkAccountConfig;
}

export function isConfigured(cfg: unknown): boolean {
  const config = getConfig(cfg);
  return Boolean(config.token && config.groupId);
}

export function listAccountIds(cfg: unknown): string[] {
  const root = (cfg as { channels?: { vk?: VkConfig } })?.channels?.vk ?? ({} as VkConfig);
  if (root.accounts && Object.keys(root.accounts).length > 0) {
    return Object.keys(root.accounts);
  }
  return isConfigured(cfg) ? ["default"] : [];
}

export function resolveAccount(cfg: unknown, accountId?: string | null): ResolvedVkAccount {
  const root = (cfg as { channels?: { vk?: VkConfig } })?.channels?.vk ?? ({} as VkConfig);
  const id = accountId || "default";
  const accountOverride = root.accounts?.[id];
  const resolved = accountOverride ? mergeWithDefaults(root, accountOverride) : root;
  return {
    accountId: id,
    config: resolved,
    enabled: resolved.enabled !== false,
    configured: Boolean(resolved.token && resolved.groupId),
    name: null,
  };
}

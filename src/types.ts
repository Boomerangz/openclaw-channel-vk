import type { VK } from "vk-io";

export interface VkAccountConfig {
  enabled?: boolean;
  token?: string;
  groupId?: number;
  dmPolicy?: "open" | "allowlist";
  allowFrom?: string[];
  debug?: boolean;
  pollingTimeout?: number;
}

export interface VkConfig extends VkAccountConfig {
  accounts?: Record<string, VkAccountConfig | undefined>;
}

export interface ResolvedVkAccount {
  accountId: string;
  config: VkAccountConfig;
  enabled: boolean;
  configured: boolean;
  name?: string | null;
}

export interface GatewayStartContext {
  account: ResolvedVkAccount;
  cfg: unknown;
  dispatch: (msg: InboundMessage) => Promise<void>;
  setStatus: (status: Partial<VkRuntimeStatus>) => void;
  getStatus: () => VkRuntimeStatus;
  log: VkLogger;
}

export interface GatewayStopResult {
  stop: () => void | Promise<void>;
}

export interface InboundMessage {
  peerId: string;
  text: string;
  accountId: string;
  attachments?: string[];
}

export interface VkRuntimeStatus {
  accountId: string;
  running: boolean;
  lastEventAt: number | null;
  lastStartAt: number | null;
  lastStopAt: number | null;
  lastError: string | null;
}

export interface VkLogger {
  info?: (...args: unknown[]) => void;
  debug?: (...args: unknown[]) => void;
  warn?: (...args: unknown[]) => void;
  error?: (...args: unknown[]) => void;
}

export interface VkRuntime {
  vk: VK;
  accountId: string;
}

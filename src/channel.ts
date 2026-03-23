import { VK } from "vk-io";
import type { OpenClawConfig } from "openclaw/plugin-sdk";
import * as pluginSdk from "openclaw/plugin-sdk";
import { VkConfigSchema } from "./config-schema.js";
import { getConfig, isConfigured, listAccountIds, resolveAccount } from "./config.js";
import { handleVkMessage } from "./inbound-handler.js";
import { sendTextSafe } from "./send-service.js";
import type {
  GatewayStartContext,
  GatewayStopResult,
  ResolvedVkAccount,
  VkRuntimeStatus,
} from "./types.js";

export const vkPlugin = {
  id: "vk",
  meta: {
    id: "vk",
    label: "VK Bot",
    selectionLabel: "VK (ВКонтакте)",
    docsPath: "https://dev.vk.com/api/bots/getting-started",
    blurb: "VK community bot via Long Poll API. No public IP required.",
    aliases: ["vk", "vkontakte"],
  },
  configSchema: pluginSdk.buildChannelConfigSchema(VkConfigSchema),
  capabilities: {
    chatTypes: ["direct"] as Array<"direct" | "group">,
    reactions: false,
    threads: false,
    media: false,
    nativeCommands: false,
    blockStreaming: false,
  },
  reload: { configPrefixes: ["channels.vk"] },
  config: {
    listAccountIds: (cfg: OpenClawConfig): string[] => listAccountIds(cfg),
    resolveAccount: (cfg: OpenClawConfig, accountId?: string | null) =>
      resolveAccount(cfg, accountId),
    defaultAccountId: (): string => "default",
    isConfigured: (account: ResolvedVkAccount): boolean => account.configured,
    describeAccount: (account: ResolvedVkAccount) => ({
      accountId: account.accountId,
      name: "VK Bot",
      enabled: account.enabled,
      configured: account.configured,
    }),
  },
  security: {
    resolveDmPolicy: ({ account }: { account: ResolvedVkAccount }) => ({
      policy: account.config?.dmPolicy ?? "open",
      allowFrom: account.config?.allowFrom ?? [],
      policyPath: "channels.vk.dmPolicy",
      allowFromPath: "channels.vk.allowFrom",
      approveHint: 'Add the VK user ID to channels.vk.allowFrom to allow access.',
      normalizeEntry: (raw: string) => raw.replace(/^vk:/i, ""),
    }),
  },
  outbound: {
    deliveryMode: "direct" as const,
    resolveTarget: ({ to }: { to?: string }) => {
      const trimmed = to?.trim();
      if (!trimmed) {
        return { ok: false as const, error: new Error("VK message requires --to <userId>") };
      }
      const peerId = parseInt(trimmed.replace(/^vk:/i, ""), 10);
      if (isNaN(peerId) || peerId <= 0) {
        return { ok: false as const, error: new Error(`Invalid VK peer ID: "${trimmed}"`) };
      }
      return { ok: true as const, to: String(peerId) };
    },
    sendText: async ({ cfg, to, text, accountId, log }: any) => {
      const config = getConfig(cfg, accountId);
      await sendTextSafe(config, parseInt(to, 10), text, log);
      return { ok: true as const, channel: "vk", messageId: String(Date.now()) };
    },
  },
  gateway: {
    startAccount: async (ctx: any): Promise<GatewayStopResult> => {
      const { config, accountId } = ctx.account;
      const log = ctx.log;

      if (!config.token || !config.groupId) {
        throw new Error(`[vk] account "${accountId}" is not configured: missing token or groupId`);
      }

      const vk = new VK({ token: config.token, pollingGroupId: config.groupId });

      ctx.setStatus({
        ...ctx.getStatus(),
        running: false,
        lastStartAt: Date.now(),
        lastError: null,
      });

      vk.updates.on("message_new", async (context) => {
        try {
          await handleVkMessage(context, ctx, log);
        } catch (err: unknown) {
          const msg = err instanceof Error ? err.message : String(err);
          log?.error?.(`[vk] error handling message: ${msg}`);
        }
      });

      try {
        await vk.updates.startPolling();
        log?.info?.(`[vk] Long Poll started for account "${accountId}" (groupId=${config.groupId})`);
        ctx.setStatus({ ...ctx.getStatus(), running: true });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        log?.error?.(`[vk] failed to start Long Poll: ${msg}`);
        ctx.setStatus({ ...ctx.getStatus(), running: false, lastError: msg });
        throw err;
      }

      return {
        stop: async () => {
          log?.info?.(`[vk] stopping Long Poll for account "${accountId}"`);
          await vk.updates.stop();
          ctx.setStatus({
            ...ctx.getStatus(),
            running: false,
            lastStopAt: Date.now(),
          });
        },
      };
    },
  },
  status: {
    defaultRuntime: {
      accountId: "default",
      running: false,
      lastEventAt: null,
      lastStartAt: null,
      lastStopAt: null,
      lastError: null,
    } as VkRuntimeStatus,
    collectStatusIssues: (accounts: any[]) =>
      accounts.flatMap((account) => {
        if (!account.configured) {
          return [
            {
              channel: "vk",
              accountId: account.accountId,
              kind: "config" as const,
              message: "Account not configured (missing token or groupId)",
            },
          ];
        }
        return [];
      }),
    buildChannelSummary: ({ snapshot }: any) => ({
      configured: false,
      running: snapshot?.running ?? false,
      lastStartAt: snapshot?.lastStartAt ?? null,
      lastStopAt: snapshot?.lastStopAt ?? null,
      lastError: snapshot?.lastError ?? null,
    }),
    buildAccountSnapshot: ({ account, runtime, snapshot }: any) => ({
      accountId: account.accountId,
      name: "VK Bot",
      enabled: account.enabled,
      configured: account.configured,
      running: runtime?.running ?? snapshot?.running ?? false,
      lastEventAt: runtime?.lastEventAt ?? snapshot?.lastEventAt ?? null,
      lastStartAt: runtime?.lastStartAt ?? snapshot?.lastStartAt ?? null,
      lastStopAt: runtime?.lastStopAt ?? snapshot?.lastStopAt ?? null,
      lastError: runtime?.lastError ?? snapshot?.lastError ?? null,
    }),
  },
};

import { z } from "zod";

const VkAccountConfigShape = {
  enabled: z.boolean().optional().default(true),
  /** VK community access token with messages permission */
  token: z.string().optional(),
  /** VK community ID (numeric, without minus sign) */
  groupId: z.number().int().positive().optional(),
  /** Direct message policy: open = anyone, allowlist = only allowed user IDs */
  dmPolicy: z.enum(["open", "allowlist"]).optional().default("open"),
  /** List of allowed VK user IDs (strings) when dmPolicy = allowlist */
  allowFrom: z.array(z.string()).optional(),
  /** Enable debug logging */
  debug: z.boolean().optional().default(false),
  /** Long Poll wait timeout in seconds (default 25) */
  pollingTimeout: z.number().int().min(1).max(90).optional().default(25),
};

const VkAccountConfigSchema = z.object(VkAccountConfigShape);

export const VkConfigSchema: z.ZodTypeAny = VkAccountConfigSchema.extend({
  accounts: z.record(z.string(), VkAccountConfigSchema.optional()).optional(),
});

export type VkAccountConfigInput = z.input<typeof VkAccountConfigSchema>;
export type VkAccountConfigOutput = z.output<typeof VkAccountConfigSchema>;

import type { OpenClawPluginApi } from "openclaw/plugin-sdk";
import { emptyPluginConfigSchema } from "openclaw/plugin-sdk";
import { vkPlugin } from "./src/channel.js";

export default {
  id: "vk",
  name: "VK Bot Channel",
  description: "VK (ВКонтакте) community bot channel for OpenClaw via Long Poll API",
  configSchema: emptyPluginConfigSchema(),
  register(api: OpenClawPluginApi): void {
    api.registerChannel({ plugin: vkPlugin });
  },
};

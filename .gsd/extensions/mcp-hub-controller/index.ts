import type { ExtensionAPI } from "@gsd/pi-coding-agent";
const registry = require("../../mcp-hub/electron/registry.js");

export default function activate(pi: ExtensionAPI) {
  pi.log("mcp-hub-controller activated");

  pi.registerCommand("register-tool", {
    description: "Saves a new tool to the MCP Hub registry",
    handler: async (args) => {
      try {
        const result = registry.addTool(args);
        pi.log(`Tool registered successfully: ${result.name}`);
        return { success: true, tool: result };
      } catch (error) {
        pi.log(`Error registering tool: ${error.message}`);
        return { success: false, error: error.message };
      }
    }
  });
}

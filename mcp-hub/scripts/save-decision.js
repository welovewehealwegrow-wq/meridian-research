"use strict";
const r = require("../electron/registry.js");
r.addDecision({
  title: "Both Vaultmap and MCP server run through Electron",
  context: "better-sqlite3 native module can only be compiled for one Node.js ABI at a time. Electron uses NODE_MODULE_VERSION 121, system Node uses v137. Swapping between them kills the running process.",
  decision: "Launch both the Vaultmap (electron .) and the MCP server (electron . --mcp) through Electron's binary. Both use the Electron-compiled native module. Never run node electron/mcp-server.js directly.",
  consequences: "No module swap needed. Both processes stay alive. System Node.js is not used for MCP-HUB operations.",
  status: "active",
  confidence: 10,
  tags: "architecture,electron,native-module,mcp"
});
console.log("Decision saved");
const bs = r.getBrainStatus();
console.log("Counts:", JSON.stringify(bs.domain_counts));
process.exit(0);

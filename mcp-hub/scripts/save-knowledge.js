"use strict";
const r = require("../electron/registry.js");

// Session learnings as knowledge notes
const notes = [
  {
    title: "Native module ABI mismatch between Electron and system Node.js",
    content: "better-sqlite3 native module can only be compiled for one Node.js ABI. Electron v29 uses NODE_MODULE_VERSION 121, system Node v24 uses v137. Solution: run BOTH the Vaultmap (electron .) and CLI operations (electron . --exec script.js) through Electron's Node.js. Never switch back and forth with npm rebuild.",
    source: "session-experience",
    tags: "native-module,electron,node-js,abi"
  },
  {
    title: "Bash tool kills child processes on timeout",
    content: "The bash tool tracks all child processes spawned during a command. When the command times out (default 120s, but often set lower), the tool sends SIGTERM to the entire process tree. This kills persistent processes like the Electron Vaultmap. Workaround: keep all bash commands under 5 seconds when a GUI process is running, or use systemd-run --user --scope to launch processes outside the shell's process tree.",
    source: "session-experience",
    tags: "bash,tool,timeout,process-management"
  },
  {
    title: "spawnNode must pass recordData for domain info panels",
    content: "When creating 3D Vaultmap nodes via spawnNode(), the function must include recordData from nodeSpec. Without recordData, clicking a domain node shows empty fields because the full record data is not stored on the mesh object.",
    source: "debugging",
    tags: "vaultmap,three-js,spawnnode,recorddata"
  },
  {
    title: "OpenCode MCP config uses opencode.jsonc not .mcp.json",
    content: "OpenCode reads MCP servers from its own opencode.jsonc config file under the mcp key, not from the standalone .mcp.json file. The format uses type: 'local' and command as an array. The .mcp.json file works for Claude Desktop, Windsurf, and Cursor.",
    source: "session-experience",
    tags: "opencode,mcp,configuration"
  },
  {
    title: "Health panel auto-hides when all domain counts are zero",
    content: "The M4 health panel has a visibility check: it hides (display:none) when all 7 domain counts are 0. This means on a fresh blank brain, the health panel won't show until the first record is saved. This is intentional - keeps the UI clean on first launch.",
    source: "design-decision",
    tags: "vaultmap,hud,health-panel,ux"
  }
];

notes.forEach(n => {
  r.addKnowledgeNote(n);
  console.log("  ✓", n.title);
});

const bs = r.getBrainStatus();
console.log("\nKnowledge saved:", bs.domain_counts.knowledge, "total notes");

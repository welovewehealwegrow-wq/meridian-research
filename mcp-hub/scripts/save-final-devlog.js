"use strict";
const r = require("../electron/registry.js");

r.addDevlogEntry({
  date: "2026-05-13",
  summary: "MCP-HUB v2.0 session: M1-M3 ship + M4 Vaultmap UI + AGENTS.md protocol",
  details: `Complete session summary:

SHIPPED:
- 8 domain tables (captures, projects, knowledge_notes, decisions, protocols, devlog_entries, links, sync_events)
- 5 Phase 2 MCP tools (get_brain_status, capture_memory, get_current_focus, save_devlog_entry, find_memory)
- Blank canvas Vaultmap (all demo data stripped)
- JSON mirror sync for all 7 record types
- Improved search tokenization (FTS5 + findMemory)
- AGENTS.md brain protocol (per-message enforcement)
- Auto-configure brain folder on first launch
- --exec flag for Electron-native CLI operations
- 5 initial tools saved to registry

M4 VAULTMAP UI:
- Domain-specific node info panel (different fields per domain type)
- Health panel with live domain counts
- Quality badges on nodes and tool chips
- Record data stored on nodes for inline inspection

KNOWLEDGE SAVED:
- Native module ABI mismatch workaround (--exec flag)
- Bash tool process management
- spawnNode recordData passing
- OpenCode MCP config format
- Health panel auto-hide behavior

BRAIN STATE AT SESSION END:
- 14 decisions, 5 protocols, 5 knowledge, 5 devlog, 5 tools

FIXES NEEDED:
- MCP connection lost when original server died - restart opencode to reconnect
- Vaultmap Electron process crashes in headless (zygote errors)
- Repo made private until MCP stability is resolved`,
  tags: "milestone,shipping,m1,m2,m3,m4,session-summary",
  session_id: "mcp-hub-v2-launch"
});

console.log("Devlog saved");
const bs = r.getBrainStatus();
console.log("Final brain state:", JSON.stringify(bs.domain_counts, null, 2));

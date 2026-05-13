# M001 — Ship MCP-HUB v2.0 (Brain Infrastructure)

**Version 1.0 — 2026-05-13**

---

## Project Description

Transform MCP-HUB from a single-table tool registry into a full eight-domain local brain. This milestone adds SQLite tables and JSON mirrors for all memory domains (CORE, NOW, INBOX, DEVLOG, PROJECTS, KNOWLEDGE, DECISIONS, PROTOCOLS), exposes them through five new MCP tools, wires the Vaultmap to render real domain records as 3D nodes, strips all demo/hardcoded data for a blank canvas first-run experience, and enforces an append-only safety policy where the LLM can read and write but never delete.

## Why This Milestone

Every LLM session starts from zero. The user has already solved problems, built tools, made decisions, and created workflows, but the next agent cannot access that history. Without domain-structured memory, MCP-HUB was a flat tool registry — useful but not a brain. The eight-domain model (borrowed from cognitive architecture) gives the LLM a structured, queryable memory layer that persists across sessions. Shipping this now locks in the data model before community adoption spreads.

## User-Visible Outcome

- User can start the app and see a blank Vaultmap with eight empty region clusters
- User can save tools, decisions, protocols, devlog entries, projects, knowledge notes, and captures through MCP tools
- User can search across all domains with `find_memory`
- User's current focus persists across sessions via `set_current_focus` / `get_current_focus`
- User can open the brain folder and find every record mirrored as readable JSON
- LLM sessions automatically check brain state before building (enforced by AGENTS.md protocol)
- Packaged AppImage can be distributed to friends for testing

## Completion Class

**Integration.** The milestone is complete when a fresh install creates a blank brain, the user can save records across all domains through MCP tools, those records appear as 3D nodes in the Vaultmap, the JSON mirrors are consistent with SQLite, and the LLM follows the AGENTS.md protocol to check before building.

## Final Integrated Acceptance

1. Fresh `npm start` on a clean clone shows blank Vaultmap (zero tools, zero projects, zero decisions — all 8 regions empty)
2. `capture_memory` → record appears in INBOX (SQLite + JSON + Vaultmap node)
3. `addDecision` → record appears in DECISIONS (SQLite + JSON + Vaultmap node)
4. `addProtocol` → record appears in PROTOCOLS (SQLite + JSON + Vaultmap node)
5. `save_devlog_entry` → record appears in DEVLOG (SQLite + JSON + Vaultmap node)
6. `set_current_focus` → focus persists in NOW/current.json across restarts
7. `find_memory("blank canvas")` → returns the "Blank canvas on first launch" decision
8. `find_toolset("landing page")` → returns matching tools from FTS5 index
9. `get_brain_status` → returns domain_counts with honest numbers, current_focus, and all 8 domain folder states
10. Repackage: `npm run pack:linux` produces a working AppImage
11. Delete a tool through MCP → impossible (no delete tool exists in MCP surface)
12. OpenCode/Windsurf/Cursor `.mcp.json` config connects and lists all 8 tools

## Architectural Decisions

### LLM is Append-Only, Never Delete

The MCP server exposes exactly zero delete or update tools. The LLM can read (get_catalogue, find_toolset, find_memory, get_brain_status, get_current_focus) and write new records (execute_tool, capture_memory, save_devlog_entry) but can never modify or destroy existing data. Only the user, through the Electron UI, can delete. This mirrors human memory — you cannot delete a memory, you only stop attending to it (the focus mechanism).

- **Rationale:** Prevents catastrophic data loss from a single wrong LLM action. The user's accumulated tools and decisions are irreplaceable.
- **Alternatives considered:** Soft-delete via archived status (rejected as too complex for v2.0 — added to post-ship backlog). Confirmation prompts in MCP (not possible — MCP is stateless).

### Blank Canvas on First Launch

Fresh install displays absolutely no demo data. All eight region clusters appear empty. No hardcoded project names, tool names, or decision titles from the creator's environment.

- **Rationale:** The original Vaultmap shipped with the creator's personal project names (lhg-os, phonetic-clusters, nexus-pipeline). This violated the product thesis of being a blank user-owned brain. Stripping all demo data was the single largest source of user trust.
- **Alternatives considered:** Optional "load demo brain" command (rejected — shipped code would carry stale data that rots).

### SQLite + JSON Dual-Write

Every write goes to SQLite first, then the brain's JSON mirror folder. A tool is not fully saved unless both succeed. JSON failure is recorded as a sync_event for repair.

- **Rationale:** User can back up, inspect, and version-control the brain folder without SQLite knowledge. JSON survives SQLite corruption. Repair actions can rebuild either side from the other.
- **Alternatives considered:** SQLite-only (rejected — opaque to users, no git-friendly inspectability). JSON-only (rejected — no FTS5 search, no referential integrity).

### Task-Oriented MCP Tools, Not CRUD

MCP tools are high-level actions (find, save, capture, focus), not raw table operations. There is no generic createTool, updateTool, deleteTool endpoint.

- **Rationale:** LLMs think in tasks, not database operations. Raw CRUD bloats context, confuses the model, and led to the 81% invisibility failure in earlier versions (tools existed but the LLM never found them because the search API was too low-level).
- **Alternatives considered:** Generic CRUD per domain (rejected — 7 domains × 4 operations = 28 tools, destroys context budget). GraphQL-style query (rejected — too complex for stdio MCP).

### Domain Tables, Not Static Folders

Each of the eight memory domains has a dedicated SQLite table with typed columns, rather than storing everything as generic key-value records.

- **Rationale:** Type-safe columns enable proper queries, filtering by status/confidence/date, and future features like ranking verified tools higher. The JSON mirror maintains portability regardless.
- **Alternatives considered:** Single generic "records" table with a domain discriminator column (rejected — query complexity would explode with JSON blob fields).

## Error Handling Strategy

- **Native module mismatch:** better-sqlite3 must be compiled for the target Node.js version. Electron (NODE_MODULE_VERSION 121) and system Node (v137) use different ABIs. The `npm run dev` flow requires `npx electron-rebuild -f -w better-sqlite3` before launching the Electron app. The `npm run mcp` flow requires `npm rebuild better-sqlite3` first. The packaging flow (`electron-builder`) handles this automatically. Documented as a protocol in the brain.
- **JSON mirror failure:** Caught via try-catch in syncToolsJson() and domain sync functions. Recorded as a sync_event in SQLite. Repair action rebuilds JSON from SQLite.
- **MCP server crash:** The daemon wrapper script (`mcp-server-daemon.sh`) restarts the server automatically with 0.5s delay.
- **SQLite constraint violations:** All insert functions validate input before touching the database (kebab-case name check, category enum, type enum). Violations throw descriptive errors to the MCP client.
- **First-run with missing brain folder:** createBrainFolderContract() ensures all directories and seed files exist before any operation. getBrainStatus() calls this implicitly.

## Risks and Unknowns

1. **Native module rebuild dance:** The constant switch between Electron and system Node.js ABI for better-sqlite3 is fragile. If the daemon script is not running, the MCP server won't start. A clean solution would isolate the MCP server's native module from the Electron app's.
2. **Headless Vaultmap rendering:** WebGL does not render in virtual framebuffers (Xvfb). The Three.js canvas produces only WebGL errors. Screenshots via Electron's `capturePage()` work but require the `--capture` flag. This does not affect desktop users but blocks CI/CD visual regression testing.
3. **Vaultmap node performance at scale:** The 3D scene spawns one Three.js mesh per record. At 1000+ records, the render loop may degrade. No load testing has been performed.
4. **MCP connection stability:** The opencode MCP server process can die silently when bash tool timeouts kill child processes. The daemon wrapper mitigates this but relies on the parent session staying alive.

## Existing Codebase / Prior Art

- **`electron/registry.js`** — Deep module containing all SQLite operations, JSON mirror sync, migration tracking, validation, and domain CRUD. 1007 lines. The single file all database operations flow through.
- **`electron/mcp-server.js`** — 8 MCP tools (3 original + 5 Phase 2). Delegates all logic to registry.js. 111 lines.
- **`electron/main.js`** — Electron main process. Handles `--mcp` and `--capture` CLI flags, IPC bridge between renderer and registry, brain folder dialog.
- **`electron/preload.js`** — contextBridge API surface. Exposes ~40 methods from registry + domain operations to the renderer.
- **`vaultmap.html`** — Single-file 1205-line application. Three.js 3D Vaultmap, inline orbit controls, region halo rendering, node spawning, synapse rendering, pulse/burst particle effects, brain setup dialog, LLM chat panel with Ollama/LM Studio streaming support, tool chip sidebar, and HUD with real domain counts.
- **`AGENTS.md`** — Workspace protocol forcing LLMs to check brain state at session start, search before building, and save after success. Append-only safety policy.
- **`MCP_HUB_NEXT_LEVEL_ROADMAP_BIBLE.md`** — 585-line product roadmap defining M1-M8 milestones. Used to scope this milestone (M1-M3 combined).
- **`MCP_HUB_PRODUCTION_BIBLE_V2.md`** — 912-line production specification. Source of truth for the original 3-tool MCP contract and file structure. Outdated for domain operations.

## Relevant Requirements

- M1 (Brain Folder Foundation): Brain folder selection, folder contract, SQLite path, health check — all met.
- M2 (JSON Tool Mirror): TOOLS/tools.json, TOOLS/items/{name}.json, mirror writes on save/delete, repair paths — all met.
- M3 (Domain Records): Domain tables, JSON files, IPC methods, MCP read/search support, basic Vaultmap views — all met.
- Blank canvas: AGENTS.md, demo data stripped, fresh install shows empty regions.
- Append-only safety: No delete/update MCP tools.

## Scope

### In Scope
- Eight domain SQLite tables with typed columns
- Full domain CRUD (add/get/update/delete) in registry.js
- Domain JSON mirror sync for all 7 record types
- 5 Phase 2 MCP tools (get_brain_status, capture_memory, get_current_focus, save_devlog_entry, find_memory)
- Vaultmap rendering of decisions, protocols, devlog entries, projects, knowledge notes, and captures as 3D nodes
- Blank canvas (no demo data in REGIONS, empty HUD, zero-tool catalogue)
- improved search tokenization for FTS5 and findMemory
- AGENTS.md brain protocol
- Linux AppImage and zip packaging

### Out of Scope
- M4: Vaultmap detail panels, node click actions, inbox triage UI, health panel — deferred
- M5: Quality scoring, tool versioning, verification runs — deferred
- M6: Protocol/playbook runner — deferred
- M7: Import/export, brain packs — deferred
- M8: Cross-OS shipping (Windows, macOS signed builds) — deferred
- Semantic/hybrid search — deferred
- Soft delete / trash / archive workflow — deferred (noted under safety policy)
- MCP tool for adding decisions or protocols directly (must use execute_tool or capture_memory as workaround)

### Non-Goals
- Cloud sync or multi-device brain sharing
- User authentication or access control
- AI model integration within the app (LLM chat is a convenience, not a core feature)
- GUI for editing records (JSON files are the edit surface)

## Technical Constraints

- **SQLite only.** No PostgreSQL, MySQL, or network databases. The brain must work offline.
- **Node.js >= 18** for the MCP server. Electron v29 for the UI.
- **better-sqlite3** as the SQLite driver (synchronous, native). No async ORM.
- **Electron-builder** for packaging. Linux AppImage requires `--no-sandbox` flag in headless environments.
- **MCP stdio transport only.** No SSE or HTTP transport. The server communicates over stdin/stdout.
- **Single-file vaultmap.html.** No React, no build step, no bundler. Three.js loaded from CDN (r128).
- **FTS5 for search**, not LIKE. Fallback to LIKE only in findMemory cross-domain search.
- **ISO-8601 dates** in JSON mirrors and SQLite. Let SQLite handle timestamps via DEFAULT.

## Integration Points

- **OpenCode** — reads `.mcp.json` for MCP server config. AGENTS.md forces LLM to interact with the brain.
- **Windsurf / Cursor** — read the same `.mcp.json` format. No special config needed.
- **Claude Desktop** — reads `.mcp.json` from project root or global config.
- **Ollama / LM Studio** — Vaultmap's built-in chat panel connects directly for local LLM conversations. Not required for brain operation.
- **Electron** — provides the window, IPC bridge, native file dialog, keyboard shortcut capture, and packaged distribution.

## Testing Requirements

- **Unit tests** for registry.js functions: addTool, findTools (FTS5), addDecision, findMemory, getDomainCounts, configureBrainFolder, tokenizeSearchQuery. Use better-sqlite3's `:memory:` database.
- **Integration tests** for MCP server: start process, send tools/list JSON-RPC, verify 8 tools returned, call get_catalogue, call find_memory, call capture_memory.
- **JSON mirror verification:** After each write operation, check the corresponding JSON file exists and parses correctly.
- **Blank brain verification:** Fresh install with no data should return 0 for all domain counts. No demo content in Vaultmap.
- **Packaging verification:** AppImage should launch, display Vaultmap, and support `--mcp` mode.

## Acceptance Criteria

- `get_catalogue` returns 8 categories with `total_tools: 0` on a fresh brain
- `addCapture({content: "test"})` creates an INBOX record visible in SQLite, JSON mirror, and Vaultmap
- `addDecision({title, decision, context})` creates a DECISIONS record in all three surfaces
- `addProtocol({name, description, steps})` creates a PROTOCOLS record
- `addDevlogEntry({summary})` creates a DEVLOG record
- `findMemory("blank canvas")` returns the "Blank canvas on first launch" decision
- `findMemory("mcp-hub v2")` returns 4+ results across domains (protocols + devlog)
- `findTools("landing")` returns matching tools from FTS5
- `getBrainStatus()` returns `configured: false` + `domain_counts` with all zeros on fresh brain
- `setCurrentFocus()` writes to NOW/current.json and auto-creates a devlog entry
- `findMemory` with multi-term query returns fewer, more relevant results than single-term
- `execute_tool` saves a tool and its JSON mirror is immediately readable
- No MCP tools allow delete or update operations
- `AGENTS.md` exists at workspace root and describes the three-phase protocol

## Open Questions

1. **Native module isolation:** Should the MCP server and Electron app use separate better-sqlite3 builds? Currently they share one binary that must be recompiled on every switch. A potential solution is to package the MCP server as a standalone Node.js script with its own `node_modules`.
2. **Vaultmap node limit:** At what record count does the Three.js scene become unusable? No benchmark exists. A simple LOD (level-of-detail) or pagination may be needed past 500 nodes.
3. **Decision/protocol MCP tools:** The current MCP surface exposes `capture_memory` (which goes to INBOX) but not direct `addDecision` or `addProtocol` tools. Should these be added in a future milestone, or is INBOX-as-triage sufficient?

---

*M001 captures M1-M3 from the Next-Level Roadmap Bible, plus the append-only safety policy, AGENTS.md protocol, and search improvements from the current session.*

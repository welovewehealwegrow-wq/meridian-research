# MCP-HUB

**You've already solved this. Stop solving it again.**

A local-first, offline, user-owned "brain" that persists reusable tools, workflows, decisions, and knowledge across LLM sessions. Every useful thing you build gets saved once and retrieved forever.

- **Electron desktop app** with the Vaultmap 3D visualization
- **8 MCP tools** for LLM clients (OpenCode, Claude Desktop, Windsurf, Cursor)
- **8 memory domains**: CORE, NOW, INBOX, DEVLOG, PROJECTS, KNOWLEDGE, DECISIONS, PROTOCOLS
- **SQLite + JSON dual-write**: every record stored in the database AND mirrored as readable JSON
- **Blank canvas**: fresh install shows zero demo data — your brain, your rules
- **Append-only safety**: the LLM can read and write but NEVER delete
- **Works offline**: no cloud, no API keys required for core function

## Quick Start

```bash
cd mcp-hub
npm install
npx electron-rebuild -f -w better-sqlite3   # compile native module for Electron
npm start                                      # launch Vaultmap UI
```

## 8 MCP Tools

| Tool | Purpose |
|---|---|
| `get_catalogue` | List categories and tool counts |
| `find_toolset` | Search saved tools via FTS5 |
| `execute_tool` | Save a completed artifact to the registry |
| `get_brain_status` | Brain health, domain counts, current focus |
| `capture_memory` | Save raw notes/commands to INBOX |
| `get_current_focus` | Read what you're working on |
| `save_devlog_entry` | Write a session summary to DEVLOG |
| `find_memory` | Cross-domain search across all 8 domains |

## Configure with Your LLM

**OpenCode** — the `.mcp.json` at the project root is picked up automatically. Or add to `opencode.jsonc`:

```jsonc
{
  "mcp": {
    "mcp-hub": {
      "type": "local",
      "command": ["node", "mcp-hub/electron/mcp-server.js"],
      "enabled": true
    }
  }
}
```

**Claude Desktop / Windsurf / Cursor** — use the `.mcp.json` format:

```json
{
  "mcpServers": {
    "mcp-hub": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-hub/electron/mcp-server.js"]
    }
  }
}
```

## Brain Folder

On first launch, MCP-HUB creates a brain folder with the eight memory domains:

```
MCP-HUB-Brain/
  CORE/         brain.json, settings.json, health.json
  NOW/          current.json
  INBOX/        captures.json, items/
  DEVLOG/       index.json, entries/
  PROJECTS/     index.json, items/
  KNOWLEDGE/    index.json, notes/
  DECISIONS/    index.json, records/
  PROTOCOLS/    index.json, playbooks/
  TOOLS/        tools.json, items/
  .mcp-hub/     registry.db, manifest.json, migrations.json
```

The SQLite database is the operational store. The JSON files are the portable, inspectable, git-friendly mirror. Back up by copying the entire brain folder.

## Run Modes

```bash
# Vaultmap UI (desktop)
npm start

# MCP server (standalone, via system Node.js)
npm run mcp

# MCP server (via Electron — shares native module with Vaultmap)
npm run start:mcp

# Headless screenshot
npx electron . --no-sandbox --capture /tmp/screenshot.png

# Run a brain script through Electron
npx electron . --no-sandbox --exec scripts/<script>.js
```

## Package for Distribution

```bash
npm run pack:linux   # AppImage + zip
npm run pack:win     # Windows portable + installer
npm run pack:mac     # macOS DMG + zip
```

The packaged app supports `--mcp` mode. Send the AppImage to friends.

## Architecture

```
┌─────────────────────┐   ┌──────────────────┐   ┌──────────────┐
│  LLM Client         │   │  Vaultmap UI     │   │  CLI --exec  │
│  (OpenCode, Claude) │   │  (Electron)      │   │  (Electron)  │
└────────┬────────────┘   └────────┬─────────┘   └──────┬───────┘
         │ MCP stdio              │ IPC                  │
         ▼                        ▼                      ▼
┌──────────────────────────────────────────────────────────────┐
│                    registry.js                                │
│  SQLite (better-sqlite3) · FTS5 search · Validation          │
│  JSON mirror sync · Migration tracking · Domain CRUD         │
└──────────────────────┬───────────────────────────────────────┘
                       │
              ┌────────┴────────┐
              │  Brain Folder   │
              │  SQLite + JSON  │
              └─────────────────┘
```

## Principles

- **Local first.** One brain folder. Copy it anywhere. It works.
- **Offline always.** Core function requires zero internet.
- **Append-only LLM.** The model reads and writes but never deletes.
- **Blank canvas.** Fresh install has zero demo data.
- **Dual-write.** SQLite + JSON. Both must succeed.
- **Task-oriented tools.** MCP tools are actions (find, save, capture), not CRUD endpoints.

## Roadmap

The full roadmap is at `MCP_HUB_NEXT_LEVEL_ROADMAP_BIBLE.md` in the repository root. Current milestone (M001) ships the eight-domain brain infrastructure, Phase 2 MCP tools, blank canvas Vaultmap, and the append-only safety model.

## License

MIT

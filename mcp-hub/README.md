# MCP-HUB

Local-first registry for reusable tools, scaffolds, scripts, mappings, and snippets.

MCP-HUB stores artifacts in one SQLite database and exposes them through a small stdio MCP server. The same package can launch as the Vaultmap desktop UI or as an MCP server for an LLM.

## Tools

The MCP server exposes exactly three tools:

- `get_catalogue`: list categories and tool counts.
- `find_toolset`: search saved tools before rebuilding work.
- `execute_tool`: save a completed working artifact to the registry.

## Setup

Install dependencies on the machine where the app will run:

```bash
npm install
```

Do not copy `node_modules` between Windows, Linux, and macOS. `better-sqlite3` includes a native binary and must be installed or rebuilt per OS.

## Run The MCP Server

From source with system Node:

```bash
npm run mcp
```

From the Electron runtime:

```bash
npm run start:mcp
```

From a packaged app, point the LLM's MCP config at the packaged executable with `--mcp`.

Debug the registry bootstrap without starting MCP stdio:

```bash
node electron/mcp-server.js --export-tools
```

## Run The Electron UI

```bash
npm start
```

The UI loads `vaultmap.html` directly. There is no renderer build step.

## MCP Config

This repo includes a project-local `.mcp.json` at the repository root. If your MCP client needs a global config, use the same command and absolute server path from that file.

## Data Location

The registry defaults to:

```text
mcp-hub/data/registry.db
```

In source/dev mode this keeps the database inside the same folder as the app, so the whole hub can be moved or backed up as one directory.

Packaged builds use `data/registry.db` beside the executable or app bundle, so the shipped app can stay read-only while the brain stays portable. Set `MCP_HUB_DATA_DIR` only if you need to place the database somewhere else.

## Package

Build for the current OS:

```bash
npm run pack
```

Platform-specific scripts are available:

```bash
npm run pack:linux
npm run pack:win
npm run pack:mac
```

Native dependencies must be installed on the OS doing the build.

Core function is offline and does not require API keys.

## Roadmap

The next-level implementation plan lives in `../MCP_HUB_NEXT_LEVEL_ROADMAP_BIBLE.md`. It covers blank-canvas install, user-selected brain folders, the eight memory domains, JSON tool mirrors, Vaultmap upgrades, and cross-OS shipping.

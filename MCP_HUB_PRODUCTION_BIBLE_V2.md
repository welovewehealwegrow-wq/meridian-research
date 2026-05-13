# MCP-HUB · Complete Production Bible
**Version 2.0 · Fresh Start · 2026-05-13**
**Single file. Complete context. Build from this. Nothing else.**

---

## THE PROBLEM THIS SOLVES

Every LLM session starts from zero. You've built landing pages, MCP servers, Electron apps, Bitwig controllers — hundreds of hours of successful work. The next session, a new mind rebuilds the same foundations from scratch. Token by token. Again and again.

You lose a year of your life re-explaining things that are already solved.

The fix is simple: **when something works, save it. When you need it again, retrieve it.**

MCP-HUB is the system that makes that happen.

---

## THE ONE SENTENCE

> You've already solved this. Stop solving it again.

---

## WHAT IT IS

A local-first Electron desktop app that:
1. Stores every tool, scaffold, script, and API mapping you've ever built in a SQLite database
2. Exposes that database to any AI (Claude, Ollama, LM Studio, llama.cpp) via an MCP server
3. Forces the AI to check what already exists before building anything new
4. Works completely offline — no cloud, no API keys required for core function

**Not a cloud service. Not an AI assistant. Not a project manager. Just a registry that works.**

---

## PRINCIPLES (NON-NEGOTIABLE)

1. **Local first.** One SQLite file. Copy it anywhere. It works.
2. **Offline always.** Core function requires zero internet.
3. **Dead simple.** If saving a tool takes more than 10 seconds, it won't get used.
4. **No AI in the registry layer.** The hub itself is dumb infrastructure. Fast. Reliable.
5. **The AI reaches into the hub. Not the other way around.**
6. **Three MCP tools only.** Context stays clean. The database is the intelligence.
7. **One file per concern.** registry.js, mcp-server.js. Never duplicate.
8. **Ship Phase 1 before designing Phase 2.** Scope kills projects.

---

## ARCHITECTURE

```
┌─────────────────────────────────────────────────────┐
│              AI CLIENT LAYER                         │
│  Claude Desktop / Windsurf / Cursor /               │
│  Continue (Ollama) / Open WebUI / LM Studio         │
└─────────────────┬───────────────────────────────────┘
                  │ stdio MCP protocol
                  ▼
┌─────────────────────────────────────────────────────┐
│              MCP SERVER (mcp-server.js)              │
│  3 tools: get_catalogue, find_toolset, execute_tool  │
│  Runs as standalone Node process or app --mcp        │
│  Packaged executable can be used by LLM clients      │
└─────────────────┬───────────────────────────────────┘
                  │ require()
                  ▼
┌─────────────────────────────────────────────────────┐
│              REGISTRY (registry.js)                  │
│  better-sqlite3 · FTS5 search · Auto-init            │
│  Single source of truth for all operations           │
└─────────────────┬───────────────────────────────────┘
                  │ reads/writes
                  ▼
┌─────────────────────────────────────────────────────┐
│              DATABASE (registry.db)                  │
│  mcp-hub/data/registry.db                            │
│  Lives inside the hub folder for transferability.    │
└─────────────────────────────────────────────────────┘
                  ▲
                  │ IPC (contextBridge)
┌─────────────────┴───────────────────────────────────┐
│              ELECTRON UI                             │
│  main.js → loads vaultmap.html                       │
│  preload.js → exposes registry ops to renderer       │
│  vaultmap.html → the visual interface                │
└─────────────────────────────────────────────────────┘
```

---

## THE THREE MCP TOOLS

Claude (or any AI) sees exactly three tools. No more.

```
get_catalogue   → "What categories and tools exist?"
find_toolset    → "Find me tools matching this query"
execute_tool    → "Save this completed work to the registry"
                  (called crystallize in some docs — same thing)
```

### Why three?
The database IS the intelligence layer. The AI retrieves context from it rather than having context baked into the server. This keeps the MCP server lean, the AI's context window clean, and the system composable with any LLM.

### Tool Flow
```
Session starts
    ↓
AI calls get_catalogue()
    → Sees: web(12), audio(7), mcp(5), scripts(9)...
    ↓
AI calls find_toolset("landing page")
    → Returns: lhg-landing-page scaffold, music-label-template, etc.
    ↓
Tool found → AI uses it, fills parameters → Done. Zero tokens wasted.
Tool not found → AI builds it → User confirms it works
    ↓
AI calls execute_tool({name, description, category, type, content})
    → Saved to registry. Available forever. Never built again.
```

---

## THE DATABASE

### Canonical Path
```
mcp-hub/data/registry.db
```

**This never changes. Ever. One location inside the hub folder.**

On every OS, the default database lives at `data/registry.db` relative to the `mcp-hub` folder.

In source mode, the MCP server and Electron app both resolve the database from the project folder by default. In packaged mode, the database lives in a `data` folder beside the executable/app bundle so the app can act as a portable LLM brain. Set `MCP_HUB_DATA_DIR` only for a deployment that deliberately stores data elsewhere.

### Schema (complete, final)

```sql
-- Key-value config
CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT
);

-- Tool categories
CREATE TABLE IF NOT EXISTS categories (
    name        TEXT PRIMARY KEY,
    description TEXT,
    icon        TEXT
);

-- The registry (core table)
CREATE TABLE IF NOT EXISTS tools (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    name        TEXT NOT NULL UNIQUE,         -- kebab-case, e.g. "lhg-landing-page"
    description TEXT NOT NULL,               -- one sentence: what it does
    category    TEXT NOT NULL,               -- must match categories.name
    tags        TEXT,                        -- comma-separated: "html,landing,music"
    type        TEXT NOT NULL,               -- scaffold | script | mapping | snippet
    content     TEXT NOT NULL,               -- the actual saved work
    params      TEXT,                        -- JSON: named slots for templates
    use_count   INTEGER DEFAULT 0,           -- incremented on every retrieval
    created_at  TEXT DEFAULT (datetime('now')),
    updated_at  TEXT DEFAULT (datetime('now'))
);

-- FTS index (mirrors tools table for fast search)
CREATE VIRTUAL TABLE IF NOT EXISTS tools_fts USING fts5(
    name, description, tags, content
);

-- Sync triggers (all three required)
CREATE TRIGGER IF NOT EXISTS tools_ai AFTER INSERT ON tools BEGIN
    INSERT INTO tools_fts(rowid, name, description, tags, content)
    VALUES (new.id, new.name, new.description,
            COALESCE(new.tags,''), COALESCE(new.content,''));
END;

CREATE TRIGGER IF NOT EXISTS tools_ad AFTER DELETE ON tools BEGIN
    DELETE FROM tools_fts WHERE rowid = old.id;
END;

CREATE TRIGGER IF NOT EXISTS tools_au AFTER UPDATE ON tools BEGIN
    UPDATE tools_fts
    SET name=new.name, description=new.description,
        tags=COALESCE(new.tags,''), content=COALESCE(new.content,'')
    WHERE rowid = new.id;
END;
```

### Tool Types

| Type | What it stores | Example |
|---|---|---|
| `scaffold` | Template with `{{param}}` slots | HTML page, Electron boilerplate |
| `script` | Shell command or sequence | Setup script, build pipeline |
| `mapping` | API endpoint schema | Bitwig OSC path, REST endpoint |
| `snippet` | Reusable code block | TypeScript function, SQL query |

### Default Categories (seeded on first run)

| Name | Description | Icon |
|---|---|---|
| `web` | Pages and UI | 🌐 |
| `scripts` | Automation, setup, build | ⚡ |
| `apis` | API mappings, OSC, REST | 🔌 |
| `audio` | DAW tools, Bitwig, audio processing | 🎵 |
| `electron` | Desktop app scaffolds | 🖥️ |
| `mcp` | MCP server tools and schemas | 🤖 |
| `data` | SQL, data transforms, schemas | 📊 |
| `general` | Everything else | 📦 |

---

## FILE STRUCTURE

```
mcp-hub/
├── electron/
│   ├── main.js          ← Electron main process (loads vaultmap.html)
│   ├── registry.js      ← ALL database operations. One file. Never duplicate.
│   ├── mcp-server.js    ← MCP stdio server. 3 tools. Never duplicate.
│   └── preload.js       ← IPC contextBridge for renderer
│
├── data/
│   └── registry.db      ← Portable local SQLite database
│
├── vaultmap.html        ← The UI. Single HTML file. All CSS/JS inline.
│
├── package.json
├── .windsurfrules       ← Agent rules (see Agent Rules section)
├── MCP_SERVER_BIBLE.md  ← This file (or a reference to it)
└── README.md
```

**No src/ directory. No React. No Vite. No build step for the UI.**
The renderer is `vaultmap.html` — a single self-contained HTML file loaded directly by Electron.

---

## REGISTRY.JS (complete canonical implementation)

```javascript
"use strict";

/**
 * MCP-HUB · registry.js · Canonical v2.0
 * All database operations. One file. Fix or extend — never replace.
 * See MCP_SERVER_BIBLE for rules.
 */

const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

// ─── DB PATH ─────────────────────────────────────────────────────────────────
// Default:
// - Dev/source: mcp-hub/data/registry.db
// - Packaged app: data/registry.db beside the app/executable bundle
// MCP_HUB_DATA_DIR can override this for deliberate custom deployments.

const DATA_DIR = process.env.MCP_HUB_DATA_DIR || resolveDefaultDataDir();
const DB_PATH = path.join(DATA_DIR, "registry.db");
const dbDir = path.dirname(DB_PATH);
if (!fs.existsSync(dbDir)) fs.mkdirSync(dbDir, { recursive: true });

const db = new Database(DB_PATH);

function resolveDefaultDataDir() {
    if (Boolean(process.versions?.electron) && !process.defaultApp) {
        if (process.platform === "darwin") {
            const marker = ".app/Contents/MacOS";
            const markerIndex = process.execPath.indexOf(marker);
            if (markerIndex !== -1) {
                return path.join(path.dirname(process.execPath.slice(0, markerIndex + 4)), "data");
            }
        }
        return path.join(path.dirname(process.execPath), "data");
    }
    return path.join(__dirname, "..", "data");
}

// ─── SCHEMA + INIT ───────────────────────────────────────────────────────────

function initializeDatabase() {
    db.exec(`
        CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY, value TEXT
        );
        CREATE TABLE IF NOT EXISTS categories (
            name TEXT PRIMARY KEY, description TEXT, icon TEXT
        );
        CREATE TABLE IF NOT EXISTS tools (
            id          INTEGER PRIMARY KEY AUTOINCREMENT,
            name        TEXT NOT NULL UNIQUE,
            description TEXT NOT NULL,
            category    TEXT NOT NULL,
            tags        TEXT,
            type        TEXT NOT NULL,
            content     TEXT NOT NULL,
            params      TEXT,
            use_count   INTEGER DEFAULT 0,
            created_at  TEXT DEFAULT (datetime('now')),
            updated_at  TEXT DEFAULT (datetime('now'))
        );
        CREATE VIRTUAL TABLE IF NOT EXISTS tools_fts USING fts5(
            name, description, tags, content
        );
        CREATE TRIGGER IF NOT EXISTS tools_ai AFTER INSERT ON tools BEGIN
            INSERT INTO tools_fts(rowid, name, description, tags, content)
            VALUES (new.id, new.name, new.description,
                    COALESCE(new.tags,''), COALESCE(new.content,''));
        END;
        CREATE TRIGGER IF NOT EXISTS tools_ad AFTER DELETE ON tools BEGIN
            DELETE FROM tools_fts WHERE rowid = old.id;
        END;
        CREATE TRIGGER IF NOT EXISTS tools_au AFTER UPDATE ON tools BEGIN
            UPDATE tools_fts SET
                name=new.name, description=new.description,
                tags=COALESCE(new.tags,''), content=COALESCE(new.content,'')
            WHERE rowid = new.id;
        END;
    `);

    // Seed settings
    db.prepare("INSERT OR IGNORE INTO settings (key,value) VALUES (?,?)")
      .run("version", "2.0");

    // Seed categories
    const ic = db.prepare("INSERT OR IGNORE INTO categories (name,description,icon) VALUES (?,?,?)");
    [
        ["web",      "Pages and UI",               "🌐"],
        ["scripts",  "Automation, setup, build",    "⚡"],
        ["apis",     "API mappings, OSC, REST",      "🔌"],
        ["audio",    "DAW tools, Bitwig, audio",     "🎵"],
        ["electron", "Desktop app scaffolds",        "🖥️"],
        ["mcp",      "MCP server tools and schemas", "🤖"],
        ["data",     "SQL, data transforms, schemas","📊"],
        ["general",  "Everything else",              "📦"],
    ].forEach(([n,d,i]) => ic.run(n,d,i));

    // Always rebuild FTS on init — catches rows that pre-date triggers
    rebuildFtsIndex();
}

// ─── FTS REBUILD ─────────────────────────────────────────────────────────────
// Called every initializeDatabase(). Safe to run multiple times.
// This is why the 81% discovery failure cannot happen again.

function rebuildFtsIndex() {
    db.exec("DELETE FROM tools_fts;");
    db.exec(`
        INSERT INTO tools_fts(rowid, name, description, tags, content)
        SELECT id, name, COALESCE(description,''),
               COALESCE(tags,''), COALESCE(content,'')
        FROM tools;
    `);
    return db.prepare("SELECT COUNT(*) as count FROM tools_fts").get();
}

// ─── CORE FUNCTIONS (used by mcp-server.js) ──────────────────────────────────

function addTool(tool) {
    // Do NOT pass timestamps — let SQLite handle via DEFAULT
    db.prepare(`
        INSERT INTO tools (name, description, type, category, content, tags, params)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
        tool.name, tool.description || "", tool.type,
        tool.category, tool.content,
        tool.tags || "", tool.params || ""
    );
}

function findTools(query, category, limit) {
    // ALWAYS use FTS5 MATCH — never LIKE
    // Wrap in quotes for safe phrase matching
    const safeQuery = `"${query.replace(/"/g, '""')}"`;
    let sql = `
        SELECT t.id, t.name, t.type, t.category,
               t.description, t.content, t.tags, t.use_count
        FROM tools t
        JOIN tools_fts fts ON t.id = fts.rowid
        WHERE tools_fts MATCH ?
    `;
    const params = [safeQuery];
    if (category) { sql += " AND t.category = ?"; params.push(category); }
    sql += " ORDER BY rank";
    if (limit)    { sql += " LIMIT ?";            params.push(limit); }
    return db.prepare(sql).all(...params);
}

function getAllTools(category) {
    if (category) {
        return db.prepare(
            "SELECT * FROM tools WHERE category=? ORDER BY updated_at DESC"
        ).all(category);
    }
    return db.prepare("SELECT * FROM tools ORDER BY updated_at DESC").all();
}

function getTool(id) {
    return db.prepare("SELECT * FROM tools WHERE id=?").get(id);
}

function deleteTool(id) {
    return db.prepare("DELETE FROM tools WHERE id=?").run(id);
}

function incrementUseCount(id) {
    db.prepare("UPDATE tools SET use_count=use_count+1 WHERE id=?").run(id);
}

function getAllCategories() {
    return db.prepare(`
        SELECT c.name, c.description, c.icon, COUNT(t.id) as count
        FROM categories c
        LEFT JOIN tools t ON c.name = t.category
        GROUP BY c.name, c.description, c.icon
        ORDER BY c.name
    `).all();
}

function getStats() {
    return {
        total: db.prepare("SELECT COUNT(*) as count FROM tools").get().count,
        fts:   db.prepare("SELECT COUNT(*) as count FROM tools_fts").get().count,
        categories: getAllCategories()
    };
}

// ─── EXPORTS ─────────────────────────────────────────────────────────────────

module.exports = {
    db,
    initializeDatabase,
    init: initializeDatabase,
    rebuildFtsIndex,
    addTool,
    findTools,
    getAllTools,
    getTool,
    deleteTool,
    incrementUseCount,
    getAllCategories,
    getStats,
};

// ─── AUTO-INIT ───────────────────────────────────────────────────────────────
initializeDatabase();
```

---

## MCP-SERVER.JS (complete canonical implementation)

```javascript
"use strict";

/**
 * MCP-HUB · mcp-server.js · Canonical v2.0
 * 3 tools. stdio transport. Delegates everything to registry.js.
 * Run standalone: node electron/mcp-server.js
 * Do NOT add tools without updating this bible.
 */

const { Server }             = require("@modelcontextprotocol/sdk/server/index.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z }                  = require("zod");
const { getAllCategories, findTools, addTool, incrementUseCount } = require("./registry.js");

const server = new Server(
    { name: "mcp-hub", version: "2.0.0" },
    { capabilities: { tools: {} } }
);

const ListSchema = z.object({ method: z.literal("tools/list"), params: z.object({}).optional() });
const CallSchema = z.object({
    method: z.literal("tools/call"),
    params: z.object({ name: z.string(), arguments: z.any().optional() })
});

server.setRequestHandler(ListSchema, async () => ({
    tools: [
        {
            name: "get_catalogue",
            description: "Get all categories and tool counts. Call this at the start of every session before building anything.",
            inputSchema: { type: "object", properties: {} }
        },
        {
            name: "find_toolset",
            description: "Search the registry before building anything. If a tool exists here, use it — do not rebuild it.",
            inputSchema: {
                type: "object",
                properties: {
                    query:    { type: "string", description: "Natural language query, e.g. 'landing page' or 'bitwig tempo'" },
                    category: { type: "string", description: "Filter by: web|scripts|apis|audio|electron|mcp|data|general" },
                    limit:    { type: "number", description: "Max results (default 10)" }
                },
                required: ["query"]
            }
        },
        {
            name: "execute_tool",
            description: "Save a completed, working tool to the registry. Call after any successful work the user confirms.",
            inputSchema: {
                type: "object",
                properties: {
                    name:        { type: "string", description: "Unique kebab-case name, e.g. 'lhg-landing-page'" },
                    description: { type: "string", description: "One sentence: what it does and when to use it" },
                    category:    { type: "string", description: "web|scripts|apis|audio|electron|mcp|data|general" },
                    type:        { type: "string", description: "scaffold|script|mapping|snippet" },
                    tags:        { type: "string", description: "Comma-separated search tags" },
                    content:     { type: "string", description: "The full saved work — code, script, template, or mapping" },
                    params:      { type: "string", description: "Optional JSON of named parameters this tool accepts" }
                },
                required: ["name", "description", "category", "type", "content"]
            }
        }
    ]
}));

server.setRequestHandler(CallSchema, async (request) => {
    const { name, arguments: args } = request.params;

    if (name === "get_catalogue") {
        const categories = getAllCategories();
        const total = categories.reduce((a, c) => a + (c.count || 0), 0);
        return { content: [{ type: "text", text: JSON.stringify({ categories, total_tools: total }, null, 2) }] };
    }

    if (name === "find_toolset") {
        const { query, category, limit = 10 } = args ?? {};
        if (!query) throw new Error("query is required");
        const tools = findTools(query, category, limit);
        // Increment use count for each returned tool
        tools.forEach(t => incrementUseCount(t.id));
        return { content: [{ type: "text", text: JSON.stringify({ count: tools.length, tools }, null, 2) }] };
    }

    if (name === "execute_tool") {
        const { name: n, description, category, type, tags, content, params } = args ?? {};
        if (!n || !description || !category || !type || !content)
            throw new Error("Missing required: name, description, category, type, content");
        addTool({ name: n, description, category, type, tags, content, params });
        return { content: [{ type: "text", text: JSON.stringify({ success: true, message: `"${n}" saved to registry` }, null, 2) }] };
    }

    throw new Error(`Unknown tool: ${name}`);
});

const transport = new StdioServerTransport();
server.connect(transport);
```

---

## MAIN.JS (Electron entry point)

```javascript
"use strict";

const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const {
    getAllTools, getAllCategories, findTools,
    addTool, deleteTool, getStats, rebuildFtsIndex
} = require("./registry.js");

let mainWindow;

function createWindow() {
    mainWindow = new BrowserWindow({
        width: 1400,
        height: 900,
        backgroundColor: "#0a0a0a",
        webPreferences: {
            preload: path.join(__dirname, "preload.js"),
            contextIsolation: true,
            nodeIntegration: false,
        },
        titleBarStyle: "hiddenInset",
        title: "MCP-HUB"
    });

    // Load vaultmap.html directly — no build step, no dev server
    mainWindow.loadFile(path.join(__dirname, "../vaultmap.html"));
}

app.whenReady().then(createWindow);
app.on("window-all-closed", () => { if (process.platform !== "darwin") app.quit(); });
app.on("activate", () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });

// ─── IPC HANDLERS (renderer → main → registry) ───────────────────────────────

ipcMain.handle("registry:getStats",       ()               => getStats());
ipcMain.handle("registry:getAllTools",    (_, category)    => getAllTools(category));
ipcMain.handle("registry:getAllCategories",()              => getAllCategories());
ipcMain.handle("registry:findTools",     (_, q, cat, lim) => findTools(q, cat, lim));
ipcMain.handle("registry:addTool",       (_, tool)        => { addTool(tool); return { success: true }; });
ipcMain.handle("registry:deleteTool",    (_, id)          => { deleteTool(id); return { success: true }; });
ipcMain.handle("registry:rebuildFts",    ()               => rebuildFtsIndex());
```

---

## PRELOAD.JS

```javascript
"use strict";

const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("mcpHub", {
    getStats:         ()               => ipcRenderer.invoke("registry:getStats"),
    getAllTools:       (category)       => ipcRenderer.invoke("registry:getAllTools", category),
    getAllCategories:  ()               => ipcRenderer.invoke("registry:getAllCategories"),
    findTools:        (q, cat, limit)  => ipcRenderer.invoke("registry:findTools", q, cat, limit),
    addTool:          (tool)           => ipcRenderer.invoke("registry:addTool", tool),
    deleteTool:       (id)             => ipcRenderer.invoke("registry:deleteTool", id),
    rebuildFts:       ()               => ipcRenderer.invoke("registry:rebuildFts"),
});
```

In `vaultmap.html`, all registry operations are available as `window.mcpHub.*`.

---

## PACKAGE.JSON

```json
{
    "name": "mcp-hub",
    "version": "2.0.0",
    "description": "Local-first tool registry. Build it once, use it forever.",
    "main": "electron/main.js",
    "scripts": {
        "start": "electron .",
        "start:mcp": "electron . --mcp",
        "mcp":   "node electron/mcp-server.js",
        "pack":  "electron-builder",
        "pack:linux": "electron-builder --linux",
        "pack:win": "electron-builder --win",
        "pack:mac": "electron-builder --mac"
    },
    "dependencies": {
        "better-sqlite3": "^9.4.3",
        "@modelcontextprotocol/sdk": "^1.0.0",
        "zod": "^3.22.0"
    },
    "devDependencies": {
        "electron": "^29.0.0",
        "electron-builder": "^24.0.0"
    }
}
```

---

## VAULTMAP.HTML (UI Contract)

`vaultmap.html` is a single self-contained HTML file — all CSS and JS inline. It is loaded directly by Electron with no build step.

It has access to `window.mcpHub` (exposed by preload.js) for all database operations.

### Three screens minimum:

**Library** — Browse all tools
- Sidebar: categories with tool counts (from `window.mcpHub.getAllCategories()`)
- Main: tool cards — name, type badge, category, use_count
- Click card → full content preview panel
- Button: "Save New Tool" → navigates to Crystallize screen

**Search** — Find tools fast
- Large search input at top
- Live results as you type (calls `window.mcpHub.findTools(query)`)
- Filter by category
- Same card layout as Library

**Crystallize** — Save new tool
- Name (text input)
- Description (text input)
- Category (dropdown, seeded from categories table)
- Type (dropdown: scaffold / script / mapping / snippet)
- Tags (text input, comma-separated)
- Content (large textarea — paste the work here)
- Save button → calls `window.mcpHub.addTool(data)`

### Status bar (always visible):
```
MCP-HUB · {total_tools} tools · {db_path} · ● Connected
```

---

## OFFLINE LLM SUPPORT

The MCP server works with any client that supports the MCP stdio protocol.

### Claude Desktop
```json
{
    "mcpServers": {
        "mcp-hub": {
            "command": "node",
            "args": ["C:/absolute/path/to/mcp-hub/electron/mcp-server.js"]
        }
    }
}
```

### Windsurf / Cursor
Same config — add to MCP settings in the IDE.

### Ollama via Continue.dev (VS Code)
In `.continue/config.json`:
```json
{
    "mcpServers": [
        {
            "name": "mcp-hub",
            "command": "node",
            "args": ["/absolute/path/to/mcp-hub/electron/mcp-server.js"]
        }
    ]
}
```

### LM Studio
LM Studio supports OpenAI-compatible tool calling. The MCP server doesn't directly connect — instead, generate a tool definitions JSON from the catalogue and inject it into the LM Studio system prompt:

```javascript
// Run: node electron/mcp-server.js --export-tools
// Outputs tool definitions JSON you can paste into LM Studio
```

Add this export flag to mcp-server.js as a simple CLI mode:
```javascript
if (process.argv.includes("--export-tools")) {
    const { getAllCategories } = require("./registry.js");
    console.log(JSON.stringify(getAllCategories(), null, 2));
    process.exit(0);
}
```

### llama.cpp / Open WebUI
Open WebUI has native MCP support. Point it at the same config as Claude Desktop.

---

## BUILD ORDER

Do this in order. Do not skip steps. Each step validates the one before.

```
Step 1 — Create folder structure
  mkdir mcp-hub
  cd mcp-hub
  mkdir electron
  npm init -y
  npm install better-sqlite3 @modelcontextprotocol/sdk zod
  npm install --save-dev electron electron-builder

Step 2 — Write registry.js
  Copy from this bible exactly.
  Test: node -e "require('./electron/registry.js'); console.log('OK')"
  Expected: no errors, data/registry.db created

Step 3 — Verify database
  node -e "
    const r = require('./electron/registry.js');
    console.log(r.getStats());
  "
  Expected: { total: 0, fts: 0, categories: [...8 items] }

Step 4 — Write mcp-server.js
  Copy from this bible exactly.
  Test: node electron/mcp-server.js
  Expected: process starts, no errors, waiting on stdin

Step 4b — Verify packaged MCP entry mode
  electron . --mcp
  Expected: app runs as MCP stdio server instead of opening the UI

Step 5 — Test MCP with Claude
  Add to Claude Desktop config. Restart Claude.
  Ask Claude: "use get_catalogue"
  Expected: JSON with 8 categories, total_tools: 0

Step 6 — Save first tool via Claude
  Ask Claude: "save a tool called 'hello-world' in general category,
               type snippet, content 'console.log(Hello MCP-HUB)'"
  Expected: success message
  Verify: node -e "const r=require('./electron/registry.js'); console.log(r.getStats())"
  Expected: total: 1, fts: 1

Step 7 — Write preload.js
  Copy from this bible exactly.

Step 8 — Write main.js
  Copy from this bible exactly.

Step 9 — Create vaultmap.html
  Build the three screens. Use window.mcpHub.* for all data.
  Test: npm start
  Expected: Electron window opens, shows library with 1 tool

Step 10 — Done. Phase 1 complete.
```

---

## AGENT RULES (paste into .windsurfrules)

```
# MCP-HUB Agent Rules — Read before every session

MANDATORY FIRST ACTION: Call find_toolset before writing any code.
If find_toolset returns a match — use it. Do not rewrite it.

ONE FILE PER CONCERN:
- registry.js handles ALL database operations
- mcp-server.js exposes EXACTLY 3 tools
- main.js handles Electron window and IPC
- preload.js exposes window.mcpHub to renderer
- vaultmap.html is the entire UI

YOU ARE FORBIDDEN FROM:
- Creating registry2.js, registry-new.js, or any variant
- Creating a second database or changing the DB path
- Using LIKE for search (always use FTS5 MATCH)
- Adding more than 3 tools to mcp-server.js
- Passing Date.now() to datetime columns
- Rewriting working functions to "clean them up"
- Running the app before Step 2-6 of the build order are complete

IF SOMETHING IS BROKEN:
1. Read the error exactly
2. Find the specific line causing it
3. Fix that line only
4. Do not refactor surrounding code

IF YOU ARE UNSURE: Ask. Do not experiment on source files.
```

---

## DEBUGGING REFERENCE

**Database not found:**
```bash
# Windows PowerShell
Test-Path ".\data\registry.db"
```

**Tool count mismatch (FTS out of sync):**
```javascript
const r = require('./electron/registry.js');
console.log(r.rebuildFtsIndex()); // force rebuild
console.log(r.getStats());        // verify counts match
```

**MCP server won't connect:**
```bash
node electron/mcp-server.js
# Read the error. It's almost always a wrong path in require()
```

**Search returns empty:**
```javascript
// Test FTS directly
const r = require('./electron/registry.js');
console.log(r.findTools("web"));      // try a broad term
console.log(r.getAllTools());          // bypass search, get everything
```

**Electron won't open:**
- Check `main` field in package.json points to `electron/main.js`
- Check `mainWindow.loadFile()` path resolves to an existing file

---

## WHAT THIS BECOMES

**Phase 1 (now):** Local app. Solves your problem. Used daily.

**Phase 2:** API doc ingestion — paste 18,000 lines of Bitwig OSC docs, MCP-HUB parses them into a structured tool catalogue automatically. No tokens burned. No repeated setup.

**Phase 3:** Community hub — a central registry where tools are shared. First person maps the Bitwig API, everyone else grabs it for free. Open source. Self-hostable.

**But Phase 1 first. Always.**

---

## KNOWN HISTORY / LESSONS LEARNED

These failures happened in previous sessions. Do not repeat them.

| Failure | Root cause | Prevention |
|---|---|---|
| 81% tools invisible | `LIKE` instead of FTS5 `MATCH` | FTS rebuild on every init |
| Database split | Two sessions used different paths | One canonical path: `mcp-hub/data/registry.db` |
| Orphaned files | Agent created variants instead of fixing originals | One file per concern rule |
| Context rot | Too many sessions in same project folder | Fresh folder, this bible, audit prompt first |
| `Date.now()` in datetime | Agent passed Unix ms instead of ISO | Let SQLite handle via `DEFAULT (datetime('now'))` |

---

*"Build it once. Use it forever."*
*MCP-HUB Production Bible v2.0 — Complete.*

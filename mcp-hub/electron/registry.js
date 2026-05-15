"use strict";

/**
 * MCP-HUB · registry.js · Canonical v2.0
 * All database operations. One file. Fix or extend — never replace.
 * See MCP_SERVER_BIBLE for rules.
 */

if (require.resolve?.("../dual-abi.js")) {
    require("../dual-abi.js");
}

const Database = require("better-sqlite3");
const path = require("path");
const fs = require("fs");

// ─── DB PATH ─────────────────────────────────────────────────────────────────
// Default:
// - Dev/source: mcp-hub/data/registry.db
// - Packaged app: data/registry.db beside the app/executable bundle
// MCP_HUB_DATA_DIR can override this for deliberate custom deployments.

const DATA_DIR = process.env.MCP_HUB_DATA_DIR || resolveDefaultDataDir();
const BRAIN_POINTER_PATH = path.join(DATA_DIR, "selected-brain.json");
const BRAIN_DOMAINS = ["CORE", "NOW", "INBOX", "DEVLOG", "PROJECTS", "KNOWLEDGE", "DECISIONS", "PROTOCOLS"];

const CATEGORIES = ["web", "scripts", "apis", "audio", "electron", "mcp", "data", "general"];
const TOOL_TYPES = ["scaffold", "script", "mapping", "snippet"];
const MAX_SEARCH_LIMIT = 50;
let brainRoot = resolveBrainRoot();
let db = openDatabase(getDbPath(brainRoot));

function resolveDefaultDataDir() {
    if (isPackagedElectron()) {
        return path.join(resolvePackagedRoot(), "data");
    }
    return path.join(__dirname, "..", "data");
}

function isPackagedElectron() {
    return Boolean(process.versions?.electron) && !process.defaultApp;
}

function resolvePackagedRoot() {
    if (process.platform === "darwin") {
        const marker = ".app/Contents/MacOS";
        const markerIndex = process.execPath.indexOf(marker);
        if (markerIndex !== -1) {
            return path.dirname(process.execPath.slice(0, markerIndex + 4));
        }
    }
    return path.dirname(process.execPath);
}

function resolveBrainRoot() {
    if (process.env.MCP_HUB_BRAIN_DIR) {
        return path.resolve(process.env.MCP_HUB_BRAIN_DIR);
    }
    const selected = readSelectedBrainRoot();
    if (selected) return selected;
    return path.join(DATA_DIR, "brain");
}

function readSelectedBrainRoot() {
    try {
        const raw = fs.readFileSync(BRAIN_POINTER_PATH, "utf8");
        const parsed = JSON.parse(raw);
        return typeof parsed.path === "string" && parsed.path.trim()
            ? path.resolve(parsed.path)
            : null;
    } catch {
        return null;
    }
}

function getDbPath(root = brainRoot) {
    return path.join(root, ".mcp-hub", "registry.db");
}

function openDatabase(dbPath) {
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    const nextDb = new Database(dbPath);
    nextDb.pragma("foreign_keys = ON");
    return nextDb;
}

function writeJson(filePath, data) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf8");
}

function writeJsonIfMissing(filePath, data) {
    if (!fs.existsSync(filePath)) writeJson(filePath, data);
}

function createBrainFolderContract(root = brainRoot) {
    fs.mkdirSync(root, { recursive: true });
    fs.mkdirSync(path.join(root, ".mcp-hub"), { recursive: true });
    BRAIN_DOMAINS.forEach((domain) => fs.mkdirSync(path.join(root, domain), { recursive: true }));
    fs.mkdirSync(path.join(root, "INBOX", "items"), { recursive: true });
    fs.mkdirSync(path.join(root, "DEVLOG", "entries"), { recursive: true });
    fs.mkdirSync(path.join(root, "PROJECTS", "items"), { recursive: true });
    fs.mkdirSync(path.join(root, "KNOWLEDGE", "notes"), { recursive: true });
    fs.mkdirSync(path.join(root, "DECISIONS", "records"), { recursive: true });
    fs.mkdirSync(path.join(root, "PROTOCOLS", "playbooks"), { recursive: true });
    fs.mkdirSync(path.join(root, "TOOLS", "items"), { recursive: true });
    fs.mkdirSync(path.join(root, "EXPORTS"), { recursive: true });

    writeJsonIfMissing(path.join(root, "CORE", "brain.json"), {
        schema_version: 1,
        name: "MCP-HUB Brain",
        created_at: new Date().toISOString(),
    });
    writeJsonIfMissing(path.join(root, "CORE", "settings.json"), { schema_version: 1 });
    writeJsonIfMissing(path.join(root, "CORE", "health.json"), { schema_version: 1, status: "ok" });
    writeJsonIfMissing(path.join(root, "NOW", "current.json"), { schema_version: 1, focus: null });
    writeJsonIfMissing(path.join(root, "INBOX", "captures.json"), { schema_version: 1, items: [] });
    writeJsonIfMissing(path.join(root, "DEVLOG", "index.json"), { schema_version: 1, entries: [] });
    writeJsonIfMissing(path.join(root, "PROJECTS", "index.json"), { schema_version: 1, items: [] });
    writeJsonIfMissing(path.join(root, "KNOWLEDGE", "index.json"), { schema_version: 1, notes: [] });
    writeJsonIfMissing(path.join(root, "DECISIONS", "index.json"), { schema_version: 1, records: [] });
    writeJsonIfMissing(path.join(root, "PROTOCOLS", "index.json"), { schema_version: 1, playbooks: [] });
    writeJsonIfMissing(path.join(root, "TOOLS", "tools.json"), { schema_version: 1, tools: [] });
    writeJsonIfMissing(path.join(root, ".mcp-hub", "migrations.json"), { schema_version: 1, migrations: [] });
    writeJson(path.join(root, ".mcp-hub", "manifest.json"), {
        schema_version: 1,
        brain_root: root,
        database: getDbPath(root),
        domains: BRAIN_DOMAINS,
        updated_at: new Date().toISOString(),
    });
}

function getBrainStatus() {
    createBrainFolderContract(brainRoot);
    const configured = Boolean(process.env.MCP_HUB_BRAIN_DIR || readSelectedBrainRoot());
    const domains = BRAIN_DOMAINS.map((domain) => ({
        name: domain,
        path: path.join(brainRoot, domain),
        exists: fs.existsSync(path.join(brainRoot, domain)),
    }));
    return {
        configured,
        brain_root: brainRoot,
        data_dir: DATA_DIR,
        database: getDbPath(brainRoot),
        tools_json: path.join(brainRoot, "TOOLS", "tools.json"),
        domains,
        stats: getStats(),
        domain_counts: getDomainCounts(),
        current_focus: getCurrentFocus(),
    };
}

function configureBrainFolder(root) {
    if (typeof root !== "string" || root.trim() === "") {
        throw new Error("Brain folder path is required.");
    }
    const nextRoot = path.resolve(root);
    createBrainFolderContract(nextRoot);
    fs.mkdirSync(DATA_DIR, { recursive: true });
    writeJson(BRAIN_POINTER_PATH, {
        schema_version: 1,
        path: nextRoot,
        selected_at: new Date().toISOString(),
    });
    db.close();
    brainRoot = nextRoot;
    db = openDatabase(getDbPath(brainRoot));
    initializeDatabase();
    syncToolsJson();
    return getBrainStatus();
}

// ─── SCHEMA + INIT ───────────────────────────────────────────────────────────

function initializeDatabase() {
    createBrainFolderContract(brainRoot);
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

    // ─── DOMAIN TABLES ──────────────────────────────────────────────────────────
    db.exec(`
        CREATE TABLE IF NOT EXISTS migrations (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            applied_at TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS captures (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            content TEXT NOT NULL,
            source TEXT DEFAULT 'manual',
            status TEXT DEFAULT 'pending',
            tags TEXT,
            created_at TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS projects (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            description TEXT DEFAULT '',
            status TEXT DEFAULT 'active',
            tags TEXT,
            linked_tools TEXT DEFAULT '[]',
            created_at TEXT DEFAULT (datetime('now')),
            updated_at TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS knowledge_notes (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            content TEXT NOT NULL,
            source TEXT DEFAULT '',
            tags TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            updated_at TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS decisions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            title TEXT NOT NULL,
            context TEXT DEFAULT '',
            decision TEXT NOT NULL,
            consequences TEXT DEFAULT '',
            status TEXT DEFAULT 'active',
            superseded_by INTEGER DEFAULT NULL,
            confidence INTEGER DEFAULT 5,
            tags TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            updated_at TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS protocols (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL UNIQUE,
            description TEXT DEFAULT '',
            steps TEXT DEFAULT '[]',
            required_tools TEXT DEFAULT '[]',
            tags TEXT,
            created_at TEXT DEFAULT (datetime('now')),
            updated_at TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS devlog_entries (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            date TEXT NOT NULL,
            summary TEXT NOT NULL,
            details TEXT DEFAULT '',
            tags TEXT,
            session_id TEXT DEFAULT '',
            created_at TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS links (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            source_type TEXT NOT NULL,
            source_id INTEGER NOT NULL,
            target_type TEXT NOT NULL,
            target_id INTEGER NOT NULL,
            relation_type TEXT DEFAULT 'references',
            created_at TEXT DEFAULT (datetime('now'))
        );
        CREATE TABLE IF NOT EXISTS sync_events (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            event_type TEXT NOT NULL,
            status TEXT NOT NULL,
            details TEXT DEFAULT '',
            created_at TEXT DEFAULT (datetime('now'))
        );
    `);

    // Apply pending migrations
    const migrationNames = ["v2-domain-tables"];
    const applied = new Set(
        db.prepare("SELECT name FROM migrations").all().map(r => r.name)
    );
    migrationNames.forEach(name => {
        if (!applied.has(name)) {
            db.prepare("INSERT INTO migrations (name) VALUES (?)").run(name);
        }
    });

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
    syncToolsJson();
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
    const clean = validateTool(tool);
    // Do NOT pass timestamps — let SQLite handle via DEFAULT
    const result = db.prepare(`
        INSERT INTO tools (name, description, type, category, content, tags, params)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
        clean.name, clean.description, clean.type,
        clean.category, clean.content,
        clean.tags, clean.params
    );
    syncToolsJson();
    return getTool(result.lastInsertRowid);
}

function findTools(query, category, limit) {
    const cleanCategory = normalizeCategory(category, false);
    const cleanLimit = normalizeLimit(limit);
    const terms = tokenizeSearchQuery(query);
    // Use quote-wrapped terms to avoid FTS5 column-name parsing conflicts
    // FTS5 default tokenizer splits on hyphens, so "mcp-hub" indexes as ["mcp", "hub"]
    const andQuery = terms.map((term) => `"${term}"`).join(" AND ");
    const orQuery = terms.map((term) => `"${term}"`).join(" OR ");

    try {
        const results = runFtsSearch(andQuery, cleanCategory, cleanLimit);
        if (results.length > 0 || terms.length === 1) return results;
    } catch {}
    try {
        return runFtsSearch(orQuery, cleanCategory, cleanLimit);
    } catch {
        return [];
    }
}

function runFtsSearch(ftsQuery, category, limit) {
    let sql = `
        SELECT t.id, t.name, t.type, t.category,
               t.description, t.content, t.tags, t.use_count
        FROM tools t
        JOIN tools_fts fts ON t.id = fts.rowid
        WHERE tools_fts MATCH ?
    `;
    const params = [ftsQuery];
    if (category) { sql += " AND t.category = ?"; params.push(category); }
    sql += " ORDER BY rank";
    if (limit)    { sql += " LIMIT ?";            params.push(limit); }
    return db.prepare(sql).all(...params);
}

function validateTool(tool) {
    if (!tool || typeof tool !== "object") {
        throw new Error("Tool payload must be an object.");
    }

    const name = normalizeRequiredString(tool.name, "name");
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(name)) {
        throw new Error("Tool name must be kebab-case, e.g. 'lhg-landing-page'.");
    }

    const description = normalizeRequiredString(tool.description, "description");
    const type = normalizeToolType(tool.type);
    const category = normalizeCategory(tool.category, true);
    const content = normalizeRequiredString(tool.content, "content");
    const tags = normalizeOptionalString(tool.tags);
    const params = normalizeParams(tool.params);

    return { name, description, type, category, content, tags, params };
}

function normalizeRequiredString(value, field) {
    if (typeof value !== "string" || value.trim() === "") {
        throw new Error(`${field} is required and must be a non-empty string.`);
    }
    return value.trim();
}

function normalizeOptionalString(value) {
    if (value === undefined || value === null) return "";
    if (typeof value !== "string") {
        throw new Error("tags must be a comma-separated string.");
    }
    return value.trim();
}

function normalizeToolType(value) {
    const type = normalizeRequiredString(value, "type");
    if (!TOOL_TYPES.includes(type)) {
        throw new Error(`type must be one of: ${TOOL_TYPES.join(", ")}.`);
    }
    return type;
}

function normalizeCategory(value, required) {
    if (!required && (value === undefined || value === null || value === "")) return undefined;
    const category = normalizeRequiredString(value, "category");
    if (!CATEGORIES.includes(category)) {
        throw new Error(`category must be one of: ${CATEGORIES.join(", ")}.`);
    }
    return category;
}

function normalizeParams(value) {
    if (value === undefined || value === null || value === "") return "";
    if (typeof value !== "string") {
        throw new Error("params must be a JSON string when provided.");
    }
    JSON.parse(value);
    return value.trim();
}

function normalizeLimit(value) {
    if (value === undefined || value === null || value === "") return 10;
    const limit = Number(value);
    if (!Number.isInteger(limit) || limit < 1) {
        throw new Error("limit must be a positive integer.");
    }
    return Math.min(limit, MAX_SEARCH_LIMIT);
}

function tokenizeSearchQuery(query) {
    if (typeof query !== "string" || query.trim() === "") {
        throw new Error("query is required and must be a non-empty string.");
    }
    // FTS5 default tokenizer splits on hyphens, so "mcp-hub" → ["mcp", "hub"]
    // We preserve hyphens for LIKE-based findMemory, but strip for FTS5 MATCH
    const terms = query.toLowerCase().match(/[a-z0-9_]+/g);
    if (!terms || terms.length === 0) {
        throw new Error("query must contain at least one searchable letter or number.");
    }
    return [...new Set(terms)].filter(Boolean);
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
    const result = db.prepare("DELETE FROM tools WHERE id=?").run(id);
    syncToolsJson();
    return result;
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

function syncToolsJson() {
    const tools = getAllTools();
    const indexTools = tools.map((tool) => ({
        id: tool.id,
        name: tool.name,
        description: tool.description,
        category: tool.category,
        type: tool.type,
        tags: splitTags(tool.tags),
        use_count: tool.use_count || 0,
        created_at: tool.created_at,
        updated_at: tool.updated_at,
        path: `TOOLS/items/${tool.name}.json`,
    }));

    writeJson(path.join(brainRoot, "TOOLS", "tools.json"), {
        schema_version: 1,
        updated_at: new Date().toISOString(),
        tools: indexTools,
    });

    const itemDir = path.join(brainRoot, "TOOLS", "items");
    fs.mkdirSync(itemDir, { recursive: true });
    const activeNames = new Set(tools.map((tool) => `${tool.name}.json`));
    fs.readdirSync(itemDir)
        .filter((name) => name.endsWith(".json") && !activeNames.has(name))
        .forEach((name) => fs.unlinkSync(path.join(itemDir, name)));

    tools.forEach((tool) => {
        writeJson(path.join(itemDir, `${tool.name}.json`), toToolJson(tool));
    });
}

function splitTags(tags) {
    if (!tags) return [];
    return String(tags)
        .split(",")
        .map((tag) => tag.trim())
        .filter(Boolean);
}

function toToolJson(tool) {
    return {
        schema_version: 1,
        id: `tool_${tool.id}`,
        name: tool.name,
        description: tool.description,
        domain: categoryToDomain(tool.category),
        category: tool.category,
        type: tool.type,
        tags: splitTags(tool.tags),
        content: tool.content,
        params: parseParams(tool.params),
        quality: {
            status: "draft",
            score: 0,
            verified_at: null,
            verified_on: null,
            verification_command: null,
            expected_output: null,
        },
        usage: {
            use_count: tool.use_count || 0,
            last_used_at: null,
        },
        provenance: {
            created_at: tool.created_at,
            updated_at: tool.updated_at,
            source_project: null,
            created_by: "mcp-hub",
        },
        links: {
            projects: [],
            decisions: [],
            protocols: [],
            knowledge: [],
        },
    };
}

function parseParams(params) {
    if (!params) return {};
    try {
        return JSON.parse(params);
    } catch {
        return {};
    }
}

function categoryToDomain(category) {
    const map = {
        web: "PROJECTS",
        mcp: "PROTOCOLS",
        audio: "PROJECTS",
        data: "KNOWLEDGE",
        general: "CORE",
        electron: "PROJECTS",
        scripts: "PROTOCOLS",
        apis: "KNOWLEDGE",
    };
    return map[category] || "CORE";
}

// ─── DOMAIN CRUD: CAPTURES ────────────────────────────────────────────────────

function addCapture(data) {
    const result = db.prepare(`
        INSERT INTO captures (content, source, status, tags)
        VALUES (?, ?, ?, ?)
    `).run(data.content, data.source || 'manual', data.status || 'pending', data.tags || '');
    syncCapturesJson();
    return getCapture(result.lastInsertRowid);
}

function getCapture(id) {
    return db.prepare("SELECT * FROM captures WHERE id=?").get(id);
}

function getCaptures(status) {
    if (status) {
        return db.prepare("SELECT * FROM captures WHERE status=? ORDER BY created_at DESC").all(status);
    }
    return db.prepare("SELECT * FROM captures ORDER BY created_at DESC").all();
}

function updateCaptureStatus(id, status) {
    db.prepare("UPDATE captures SET status=? WHERE id=?").run(status, id);
    syncCapturesJson();
}

function deleteCapture(id) {
    const result = db.prepare("DELETE FROM captures WHERE id=?").run(id);
    syncCapturesJson();
    return result;
}

function syncCapturesJson() {
    const items = db.prepare("SELECT * FROM captures ORDER BY created_at DESC").all();
    writeJson(path.join(brainRoot, "INBOX", "captures.json"), {
        schema_version: 1,
        updated_at: new Date().toISOString(),
        items,
    });
}

// ─── DOMAIN CRUD: PROJECTS ────────────────────────────────────────────────────

function addProject(data) {
    const result = db.prepare(`
        INSERT INTO projects (name, description, status, tags, linked_tools)
        VALUES (?, ?, ?, ?, ?)
    `).run(data.name, data.description || '', data.status || 'active', data.tags || '', JSON.stringify(data.linked_tools || []));
    syncProjectsJson();
    return getProject(result.lastInsertRowid);
}

function getProject(id) {
    return db.prepare("SELECT * FROM projects WHERE id=?").get(id);
}

function getProjects(status) {
    if (status) {
        return db.prepare("SELECT * FROM projects WHERE status=? ORDER BY updated_at DESC").all(status);
    }
    return db.prepare("SELECT * FROM projects ORDER BY updated_at DESC").all();
}

function updateProject(id, data) {
    db.prepare(`
        UPDATE projects SET description=?, status=?, tags=?, linked_tools=?, updated_at=datetime('now')
        WHERE id=?
    `).run(data.description || '', data.status || 'active', data.tags || '', JSON.stringify(data.linked_tools || []), id);
    syncProjectsJson();
}

function deleteProject(id) {
    db.prepare("DELETE FROM projects WHERE id=?").run(id);
    syncProjectsJson();
}

function syncProjectsJson() {
    const items = db.prepare("SELECT * FROM projects ORDER BY updated_at DESC").all();
    writeJson(path.join(brainRoot, "PROJECTS", "index.json"), {
        schema_version: 1,
        updated_at: new Date().toISOString(),
        items,
    });
}

// ─── DOMAIN CRUD: KNOWLEDGE NOTES ─────────────────────────────────────────────

function addKnowledgeNote(data) {
    const result = db.prepare(`
        INSERT INTO knowledge_notes (title, content, source, tags)
        VALUES (?, ?, ?, ?)
    `).run(data.title, data.content, data.source || '', data.tags || '');
    syncKnowledgeJson();
    return getKnowledgeNote(result.lastInsertRowid);
}

function getKnowledgeNote(id) {
    return db.prepare("SELECT * FROM knowledge_notes WHERE id=?").get(id);
}

function getKnowledgeNotes() {
    return db.prepare("SELECT * FROM knowledge_notes ORDER BY updated_at DESC").all();
}

function updateKnowledgeNote(id, data) {
    db.prepare(`
        UPDATE knowledge_notes SET title=?, content=?, source=?, tags=?, updated_at=datetime('now')
        WHERE id=?
    `).run(data.title, data.content, data.source || '', data.tags || '', id);
    syncKnowledgeJson();
}

function deleteKnowledgeNote(id) {
    db.prepare("DELETE FROM knowledge_notes WHERE id=?").run(id);
    syncKnowledgeJson();
}

function syncKnowledgeJson() {
    const notes = db.prepare("SELECT * FROM knowledge_notes ORDER BY updated_at DESC").all();
    writeJson(path.join(brainRoot, "KNOWLEDGE", "index.json"), {
        schema_version: 1,
        updated_at: new Date().toISOString(),
        notes,
    });
}

// ─── DOMAIN CRUD: DECISIONS ───────────────────────────────────────────────────

function addDecision(data) {
    const result = db.prepare(`
        INSERT INTO decisions (title, context, decision, consequences, status, confidence, tags)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(data.title, data.context || '', data.decision, data.consequences || '', data.status || 'active', data.confidence || 5, data.tags || '');
    syncDecisionsJson();
    return getDecision(result.lastInsertRowid);
}

function getDecision(id) {
    return db.prepare("SELECT * FROM decisions WHERE id=?").get(id);
}

function getDecisions(status) {
    if (status) {
        return db.prepare("SELECT * FROM decisions WHERE status=? ORDER BY updated_at DESC").all(status);
    }
    return db.prepare("SELECT * FROM decisions ORDER BY updated_at DESC").all();
}

function updateDecision(id, data) {
    db.prepare(`
        UPDATE decisions SET title=?, context=?, decision=?, consequences=?, status=?, confidence=?, tags=?, updated_at=datetime('now')
        WHERE id=?
    `).run(data.title, data.context || '', data.decision, data.consequences || '', data.status || 'active', data.confidence || 5, data.tags || '', id);
    syncDecisionsJson();
}

function deleteDecision(id) {
    db.prepare("DELETE FROM decisions WHERE id=?").run(id);
    syncDecisionsJson();
}

function syncDecisionsJson() {
    const records = db.prepare("SELECT * FROM decisions ORDER BY updated_at DESC").all();
    writeJson(path.join(brainRoot, "DECISIONS", "index.json"), {
        schema_version: 1,
        updated_at: new Date().toISOString(),
        records,
    });
}

// ─── DOMAIN CRUD: PROTOCOLS ───────────────────────────────────────────────────

function addProtocol(data) {
    const result = db.prepare(`
        INSERT INTO protocols (name, description, steps, required_tools, tags)
        VALUES (?, ?, ?, ?, ?)
    `).run(data.name, data.description || '', JSON.stringify(data.steps || []), JSON.stringify(data.required_tools || []), data.tags || '');
    syncProtocolsJson();
    return getProtocol(result.lastInsertRowid);
}

function getProtocol(id) {
    return db.prepare("SELECT * FROM protocols WHERE id=?").get(id);
}

function getProtocols(name) {
    if (name) {
        return db.prepare("SELECT * FROM protocols WHERE name=? ORDER BY updated_at DESC").all(name);
    }
    return db.prepare("SELECT * FROM protocols ORDER BY updated_at DESC").all();
}

function updateProtocol(id, data) {
    db.prepare(`
        UPDATE protocols SET description=?, steps=?, required_tools=?, tags=?, updated_at=datetime('now')
        WHERE id=?
    `).run(data.description || '', JSON.stringify(data.steps || []), JSON.stringify(data.required_tools || []), data.tags || '', id);
    syncProtocolsJson();
}

function deleteProtocol(id) {
    db.prepare("DELETE FROM protocols WHERE id=?").run(id);
    syncProtocolsJson();
}

function syncProtocolsJson() {
    const playbooks = db.prepare("SELECT * FROM protocols ORDER BY updated_at DESC").all();
    writeJson(path.join(brainRoot, "PROTOCOLS", "index.json"), {
        schema_version: 1,
        updated_at: new Date().toISOString(),
        playbooks,
    });
}

// ─── DOMAIN CRUD: DEVLOG ──────────────────────────────────────────────────────

function addDevlogEntry(data) {
    const result = db.prepare(`
        INSERT INTO devlog_entries (date, summary, details, tags, session_id)
        VALUES (?, ?, ?, ?, ?)
    `).run(data.date || new Date().toISOString().split('T')[0], data.summary, data.details || '', data.tags || '', data.session_id || '');
    syncDevlogJson();
    return getDevlogEntry(result.lastInsertRowid);
}

function getDevlogEntry(id) {
    return db.prepare("SELECT * FROM devlog_entries WHERE id=?").get(id);
}

function getDevlogEntries(limit) {
    const lim = Math.min(limit || 100, 500);
    return db.prepare("SELECT * FROM devlog_entries ORDER BY date DESC, created_at DESC LIMIT ?").all(lim);
}

function deleteDevlogEntry(id) {
    db.prepare("DELETE FROM devlog_entries WHERE id=?").run(id);
    syncDevlogJson();
}

function syncDevlogJson() {
    const entries = db.prepare("SELECT * FROM devlog_entries ORDER BY date DESC, created_at DESC LIMIT 500").all();
    writeJson(path.join(brainRoot, "DEVLOG", "index.json"), {
        schema_version: 1,
        updated_at: new Date().toISOString(),
        entries,
    });
}

// ─── DOMAIN CRUD: LINKS ───────────────────────────────────────────────────────

function addLink(data) {
    return db.prepare(`
        INSERT INTO links (source_type, source_id, target_type, target_id, relation_type)
        VALUES (?, ?, ?, ?, ?)
    `).run(data.source_type, data.source_id, data.target_type, data.target_id, data.relation_type || 'references');
}

function getLinksFor(sourceType, sourceId) {
    return db.prepare(`
        SELECT * FROM links WHERE (source_type=? AND source_id=?) OR (target_type=? AND target_id=?)
        ORDER BY created_at DESC
    `).all(sourceType, sourceId, sourceType, sourceId);
}

// ─── DOMAIN COUNTS ─────────────────────────────────────────────────────────────

function getDomainCounts() {
    const safe = (sql) => {
        try { return db.prepare(sql).get().count; } catch { return 0; }
    };
    return {
        captures: safe("SELECT COUNT(*) as count FROM captures"),
        projects: safe("SELECT COUNT(*) as count FROM projects"),
        knowledge: safe("SELECT COUNT(*) as count FROM knowledge_notes"),
        decisions: safe("SELECT COUNT(*) as count FROM decisions"),
        protocols: safe("SELECT COUNT(*) as count FROM protocols"),
        devlog: safe("SELECT COUNT(*) as count FROM devlog_entries"),
        tools: safe("SELECT COUNT(*) as count FROM tools"),
    };
}

// ─── CURRENT FOCUS ─────────────────────────────────────────────────────────────

function getCurrentFocus() {
    try {
        const raw = fs.readFileSync(path.join(brainRoot, "NOW", "current.json"), "utf8");
        return JSON.parse(raw);
    } catch {
        return { schema_version: 1, focus: null };
    }
}

function setCurrentFocus(focus) {
    const data = {
        schema_version: 1,
        focus: focus || null,
        updated_at: new Date().toISOString(),
    };
    writeJson(path.join(brainRoot, "NOW", "current.json"), data);
    if (focus) {
        addDevlogEntry({
            date: new Date().toISOString().split('T')[0],
            summary: `Focus set: ${typeof focus === 'string' ? focus : (focus.title || focus.name || 'untitled')}`,
            details: JSON.stringify(focus),
            tags: 'focus,now',
            session_id: null,
        });
    }
    return data;
}

// ─── CROSS-DOMAIN SEARCH ───────────────────────────────────────────────────────

function findMemory(query, domain, limit) {
    const results = [];
    const max = Math.ceil((limit || 20) / 7);
    const raw = (query || '').toLowerCase();
    const terms = raw.split(/\s+/).filter(Boolean);
    if (terms.length === 0) return results;
    const dom = domain ? domain.toUpperCase() : null;

    // Fuzzy each term: strip trailing punctuation, keep hyphens within words
    const clean = terms.map(t => t.replace(/[^a-z0-9_\-]+/g, '').replace(/^-+|-+$/g, '')).filter(Boolean);
    if (clean.length === 0) return results;

    const trySearch = (table, label, nameField, descField, extraFields) => {
        if (dom && dom !== label) return;
        const searchFields = [nameField, descField, ...(extraFields || [])].filter(Boolean);

        // Build AND query first (all terms must match somewhere)
        const andClauses = clean.map(t =>
            searchFields.map(f => `LOWER(${f}) LIKE ?`).join(' OR ')
        ).join(') AND (');
        const andSql = `SELECT id, ${nameField || 'id'} AS name, ${descField || "''"} AS description FROM ${table} WHERE (${andClauses}) LIMIT ?`;
        const params = [];
        clean.forEach(t => searchFields.forEach(() => params.push(`%${t}%`)));
        params.push(max);

        try {
            const rows = db.prepare(andSql).all(...params);
            if (rows.length > 0) {
                rows.forEach(r => results.push({ domain: label, id: r.id, name: r.name, description: (r.description || '').slice(0, 200) }));
                return;
            }
        } catch {}

        // Fallback: OR query (any term matches)
        const orClauses = clean.map(t =>
            searchFields.map(f => `LOWER(${f}) LIKE ?`).join(' OR ')
        ).join(' OR ');
        const orSql = `SELECT id, ${nameField || 'id'} AS name, ${descField || "''"} AS description FROM ${table} WHERE (${orClauses}) LIMIT ?`;
        const orParams = [];
        clean.forEach(t => searchFields.forEach(() => orParams.push(`%${t}%`)));
        orParams.push(max);
        try {
            const rows = db.prepare(orSql).all(...orParams);
            rows.forEach(r => results.push({ domain: label, id: r.id, name: r.name, description: (r.description || '').slice(0, 200) }));
        } catch {}
    };

    if (!dom || dom === 'TOOLS') {
        try {
            const tools = findTools(query, null, max);
            tools.forEach(t => results.push({ domain: 'TOOLS', id: t.id, name: t.name, description: t.description }));
        } catch {}
    }

    trySearch('projects', 'PROJECTS', 'name', 'description', ['tags']);
    trySearch('knowledge_notes', 'KNOWLEDGE', 'title', 'content', ['tags']);
    trySearch('decisions', 'DECISIONS', 'title', 'context', ['decision', 'tags']);
    trySearch('protocols', 'PROTOCOLS', 'name', 'description', ['tags']);
    trySearch('devlog_entries', 'DEVLOG', 'summary', 'details', ['tags']);
    trySearch('captures', 'INBOX', 'content', 'source', ['tags']);

    return results.slice(0, limit || 20);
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
    getBrainStatus,
    configureBrainFolder,
    syncToolsJson,
    // Domain CRUD: Captures
    addCapture, getCapture, getCaptures, updateCaptureStatus, deleteCapture,
    // Domain CRUD: Projects
    addProject, getProject, getProjects, updateProject, deleteProject,
    // Domain CRUD: Knowledge Notes
    addKnowledgeNote, getKnowledgeNote, getKnowledgeNotes, updateKnowledgeNote, deleteKnowledgeNote,
    // Domain CRUD: Decisions
    addDecision, getDecision, getDecisions, updateDecision, deleteDecision,
    // Domain CRUD: Protocols
    addProtocol, getProtocol, getProtocols, updateProtocol, deleteProtocol,
    // Domain CRUD: Devlog
    addDevlogEntry, getDevlogEntry, getDevlogEntries, deleteDevlogEntry,
    // Domain CRUD: Links
    addLink, getLinksFor,
    // Domain utilities
    getDomainCounts, getCurrentFocus, setCurrentFocus, findMemory,
    CATEGORIES,
    TOOL_TYPES,
    BRAIN_DOMAINS,
};

// ─── AUTO-INIT ───────────────────────────────────────────────────────────────
initializeDatabase();

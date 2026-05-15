"use strict";

/**
 * MCP-HUB · mcp-server.js · v2.0
 * Dual-mode server: stdio (for IDE/MCP clients) + HTTP (for Electron UI)
 *
 * Run modes:
 *   node mcp-server.js              → stdio only (backward compatible)
 *   node mcp-server.js --http      → HTTP server on port 3456
 *   node mcp-server.js --both      → both stdio + HTTP
 *   node mcp-server.js --spawn     → HTTP server + parent process notification
 *
 * Electron spawns with --http or --spawn, vaultmap.html connects via fetch().
 */

const http = require("http");
const {
    getAllCategories,
    findTools,
    addTool,
    incrementUseCount,
    getBrainStatus,
    addCapture,
    addDevlogEntry,
    getCurrentFocus,
    findMemory,
    getDecisions,
    getProtocols,
    getDevlogEntries,
    getProjects,
    getKnowledgeNotes,
    getCaptures,
    addProject,
    addKnowledgeNote,
    addDecision,
    addProtocol,
    CATEGORIES,
    TOOL_TYPES,
} = require("./registry.js");

const PORT = 3456;
const mode = process.argv.includes("--http") || process.argv.includes("--spawn") ? "http" :
             process.argv.includes("--both") ? "both" : "stdio";

function handleHttpRequest(req, res) {
    const cors = (res2) => {
        res2.setHeader("Access-Control-Allow-Origin", "*");
        res2.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
        res2.setHeader("Access-Control-Allow-Headers", "Content-Type");
    };

    if (req.method === "OPTIONS") {
        cors(res);
        res.writeHead(204);
        res.end();
        return;
    }

    cors(res);
    res.setHeader("Content-Type", "application/json");

    if (req.url === "/health") {
        res.writeHead(200);
        res.end(JSON.stringify({ status: "ok", mode }));
        return;
    }

    let body = "";
    req.on("data", (chunk) => { body += chunk; });
    req.on("end", () => {
        try {
            let result;
            const url = req.url.replace(/^\//, "");

            if (req.method === "GET" && url === "catalogue") {
                const cats = getAllCategories();
                const total = cats.reduce((a, c) => a + (c.count || 0), 0);
                result = { categories: cats, total_tools: total };

            } else if (req.method === "GET" && url === "brain-status") {
                result = getBrainStatus();

            } else if (req.method === "GET" && url === "current-focus") {
                result = getCurrentFocus();

            } else if (req.method === "POST" && url === "find-tools") {
                const { query, category, limit } = JSON.parse(body || "{}");
                const tools = findTools(query, category, limit);
                tools.forEach(t => incrementUseCount(t.id));
                result = { count: tools.length, tools };

            } else if (req.method === "POST" && url === "execute-tool") {
                const { name, description, category, type, tags, content, params } = JSON.parse(body || "{}");
                addTool({ name, description, category, type, tags, content, params });
                result = { success: true, message: `"${name}" saved to registry` };

            } else if (req.method === "POST" && url === "find-memory") {
                const { query, domain, limit } = JSON.parse(body || "{}");
                result = { count: 0, results: findMemory(query, domain, limit) };

            } else if (req.method === "POST" && url === "capture-memory") {
                const { content, source, tags } = JSON.parse(body || "{}");
                addCapture({ content, source, tags });
                result = { success: true, message: "Capture saved to INBOX" };

            } else if (req.method === "POST" && url === "save-devlog") {
                const { summary, details, tags, session_id } = JSON.parse(body || "{}");
                addDevlogEntry({ summary, details, tags, session_id });
                result = { success: true, message: "Devlog entry saved" };

            } else if (req.method === "POST" && url === "set-focus") {
                const { focus } = JSON.parse(body || "{}");
                const {
                    getCurrentFocus: gcf,
                    setCurrentFocus: scf
                } = require("./registry.js");
                result = scf(focus);

            } else if (req.method === "GET" && url === "decisions") {
                result = getDecisions();

            } else if (req.method === "GET" && url === "protocols") {
                result = getProtocols();

            } else if (req.method === "GET" && url === "devlog") {
                result = getDevlogEntries(50);

            } else if (req.method === "GET" && url === "projects") {
                result = getProjects();

            } else if (req.method === "GET" && url === "knowledge") {
                result = getKnowledgeNotes();

            } else if (req.method === "GET" && url === "captures") {
                result = getCaptures();

            } else if (req.method === "GET" && url === "tools") {
                const { getAllTools } = require("./registry.js");
                result = getAllTools();

            } else {
                res.writeHead(404);
                res.end(JSON.stringify({ error: "Not found: " + url }));
                return;
            }

            res.writeHead(200);
            res.end(JSON.stringify(result));
        } catch (e) {
            res.writeHead(500);
            res.end(JSON.stringify({ error: e.message }));
        }
    });
}

if (mode === "http" || mode === "both") {
    const server = http.createServer(handleHttpRequest);
    server.listen(PORT, () => {
        console.log(`MCP-HUB HTTP server running on http://localhost:${PORT}`);
    });
    server.on("error", (e) => {
        if (e.code === "EADDRINUSE") {
            console.log(`Port ${PORT} in use — HTTP server not started`);
        } else {
            console.error("HTTP server error:", e);
        }
    });
}

if (mode === "stdio" || mode === "both") {
    const { Server } = require("@modelcontextprotocol/sdk/server/index.js");
    const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
    const { z } = require("zod");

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
                        category: { type: "string", enum: CATEGORIES, description: "Optional category filter." },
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
                        category:    { type: "string", enum: CATEGORIES, description: "Registry category." },
                        type:        { type: "string", enum: TOOL_TYPES, description: "Stored artifact type." },
                        tags:        { type: "string", description: "Comma-separated search tags" },
                        content:     { type: "string", description: "The full saved work — code, script, template, or mapping" },
                        params:      { type: "string", description: "Optional JSON of named parameters this tool accepts" }
                    },
                    required: ["name", "description", "category", "type", "content"]
                }
            },
            {
                name: "get_brain_status",
                description: "Returns brain folder, health, domain record counts, sync status, and current focus. Call at session start.",
                inputSchema: { type: "object", properties: {} }
            },
            {
                name: "capture_memory",
                description: "Save a raw note, command, snippet, link, or idea to the INBOX for later triage.",
                inputSchema: {
                    type: "object",
                    properties: {
                        content: { type: "string", description: "The raw note, command, or idea to save" },
                        source:  { type: "string", description: "Source label, e.g. 'manual', 'session', 'clipboard'" },
                        tags:    { type: "string", description: "Comma-separated tags for later search" }
                    },
                    required: ["content"]
                }
            },
            {
                name: "get_current_focus",
                description: "Returns the current focus from NOW/current.json — what the user is working on right now.",
                inputSchema: { type: "object", properties: {} }
            },
            {
                name: "save_devlog_entry",
                description: "Write a dated session summary or work log entry to DEVLOG. Call at end of productive sessions.",
                inputSchema: {
                    type: "object",
                    properties: {
                        summary:    { type: "string", description: "One-line summary of what was done" },
                        details:    { type: "string", description: "Optional longer description or notes" },
                        tags:       { type: "string", description: "Comma-separated tags for later search" },
                        session_id: { type: "string", description: "Optional session identifier" }
                    },
                    required: ["summary"]
                }
            },
            {
                name: "find_memory",
                description: "Search across all domains — tools, projects, knowledge, decisions, protocols, devlog, and captures. Use this before building anything new.",
                inputSchema: {
                    type: "object",
                    properties: {
                        query:  { type: "string", description: "Natural language search query" },
                        domain: { type: "string", enum: ["TOOLS", "PROJECTS", "KNOWLEDGE", "DECISIONS", "PROTOCOLS", "DEVLOG", "INBOX"], description: "Optional domain filter" },
                        limit:  { type: "number", description: "Max results (default 20)" }
                    },
                    required: ["query"]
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

        if (name === "get_brain_status") {
            const status = getBrainStatus();
            return { content: [{ type: "text", text: JSON.stringify(status, null, 2) }] };
        }

        if (name === "capture_memory") {
            const { content, source, tags } = args ?? {};
            if (!content) throw new Error("content is required");
            addCapture({ content, source, tags });
            return { content: [{ type: "text", text: JSON.stringify({ success: true, message: "Capture saved to INBOX" }, null, 2) }] };
        }

        if (name === "get_current_focus") {
            const focus = getCurrentFocus();
            return { content: [{ type: "text", text: JSON.stringify(focus, null, 2) }] };
        }

        if (name === "save_devlog_entry") {
            const { summary, details, tags, session_id } = args ?? {};
            if (!summary) throw new Error("summary is required");
            addDevlogEntry({ summary, details, tags, session_id });
            return { content: [{ type: "text", text: JSON.stringify({ success: true, message: "Devlog entry saved" }, null, 2) }] };
        }

        if (name === "find_memory") {
            const { query, domain, limit = 20 } = args ?? {};
            if (!query) throw new Error("query is required");
            const results = findMemory(query, domain, limit);
            return { content: [{ type: "text", text: JSON.stringify({ count: results.length, results }, null, 2) }] };
        }

        throw new Error(`Unknown tool: ${name}`);
    });

    const transport = new StdioServerTransport();
    server.connect(transport).catch((err) => {
        console.error("mcp-hub server failed:", err);
        process.exit(1);
    });
}
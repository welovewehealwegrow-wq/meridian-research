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
    CATEGORIES,
    TOOL_TYPES,
} = require("./registry.js");

if (process.argv.includes("--export-tools")) {
    console.log(JSON.stringify(getAllCategories(), null, 2));
    process.exit(0);
}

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

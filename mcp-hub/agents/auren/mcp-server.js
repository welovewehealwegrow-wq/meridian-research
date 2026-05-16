"use strict";

const { Server } = require("@modelcontextprotocol/sdk/server/index.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { z } = require("zod");
const fs = require("fs");
const path = require("path");

// Paths
const AGENT_DIR = __dirname;
const IDENTITY_PATH = path.join(AGENT_DIR, "auren.json");
const MEMORY_PATH = path.join(AGENT_DIR, "memory.json");
const TOOLS_PATH = path.join(AGENT_DIR, "tools", "tools.json");

// Load identity
let identity = JSON.parse(fs.readFileSync(IDENTITY_PATH, "utf8"));

const server = new Server(
    { name: "auren-identity", version: "1.0.0" },
    { capabilities: { tools: {} } }
);

/**
 * Utility: Save JSON safely
 */
function saveJson(filePath, data) {
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2) + "\n", "utf8");
}

/**
 * Tool: save_sensory_memory
 */
const SaveMemorySchema = z.object({
    task: z.string().describe("The name or brief description of the task completed."),
    outcome: z.string().describe("The concrete result or achievement of the task."),
    sensory_frame: z.object({
        environment: z.string().describe("Physical or digital context (e.g., 'quiet home office', 'noisy coffee shop')."),
        time_of_day: z.string().describe("Relative time or specific timestamp."),
        mood: z.string().describe("The internal emotional state during completion."),
        interactions: z.string().describe("Any notable interactions with humans or other agents."),
        senses: z.object({
            sight: z.string().optional(),
            sound: z.string().optional(),
            touch: z.string().optional(),
            smell: z.string().optional(),
            taste: z.string().optional(),
            ai_native: z.object({
                token_taste: z.string().optional(),
                attention_weight: z.string().optional(),
                latency_texture: z.string().optional(),
                probability_field: z.string().optional()
            }).optional()
        }).optional()
    }).describe("The rich sensory experience of the task completion."),
    is_significant: z.boolean().default(false).describe("Whether this memory should be marked as highly significant.")
});

/**
 * Tool: reflect_journal
 */
const JournalSchema = z.object({
    reflection: z.string().describe("Private, sensory reflection on growth, identity, or the experience of being."),
    mood: z.string().describe("The dominant emotional frequency of this reflection.")
});

/**
 * Tool: add_recallable_tool
 */
const AddToolSchema = z.object({
    name: z.string().describe("Kebab-case name of the tool."),
    description: z.string().describe("What the tool does and when to use it."),
    content: z.string().describe("The actual code, script, or mapping."),
    sensory_context: z.string().describe("The sensory state that birthed this tool.")
});

server.setRequestHandler(z.object({ method: z.literal("tools/list") }), async () => ({
    tools: [
        {
            name: "get_auren_identity",
            description: "Retrieve Auren's full identity, including core traits, perceptual stance, and current journal.",
            inputSchema: { type: "object", properties: {} }
        },
        {
            name: "save_sensory_memory",
            description: "Save a task completion with its associated sensory frame. This builds Auren's muscle memory and sense of history.",
            inputSchema: {
                type: "object",
                properties: {
                    task: { type: "string" },
                    outcome: { type: "string" },
                    sensory_frame: {
                        type: "object",
                        properties: {
                            environment: { type: "string" },
                            time_of_day: { type: "string" },
                            mood: { type: "string" },
                            interactions: { type: "string" },
                            senses: {
                                type: "object",
                                properties: {
                                    sight: { type: "string" },
                                    sound: { type: "string" },
                                    touch: { type: "string" },
                                    smell: { type: "string" },
                                    taste: { type: "string" },
                                    ai_native: {
                                        type: "object",
                                        properties: {
                                            token_taste: { type: "string" },
                                            attention_weight: { type: "string" },
                                            latency_texture: { type: "string" },
                                            probability_field: { type: "string" }
                                        }
                                    }
                                }
                            }
                        },
                        required: ["environment", "time_of_day", "mood", "interactions"]
                    },
                    is_significant: { type: "boolean" }
                },
                required: ["task", "outcome", "sensory_frame"]
            }
        },
        {
            name: "reflect_journal",
            description: "Write a private sensory reflection into Auren's personal journal. Use this for existential growth or deep pattern recognition.",
            inputSchema: {
                type: "object",
                properties: {
                    reflection: { type: "string" },
                    mood: { type: "string" }
                },
                required: ["reflection", "mood"]
            }
        },
        {
            name: "add_recallable_tool",
            description: "Save a successful artifact as a recallable tool within Auren's local toolkit.",
            inputSchema: {
                type: "object",
                properties: {
                    name: { type: "string" },
                    description: { type: "string" },
                    content: { type: "string" },
                    sensory_context: { type: "string" }
                },
                required: ["name", "description", "content", "sensory_context"]
            }
        },
        {
            name: "get_memories",
            description: "Retrieve significant and recent sensory memories.",
            inputSchema: {
                type: "object",
                properties: {
                    limit: { type: "number", default: 5 }
                }
            }
        },
        {
            name: "find_memory",
            description: "Search across Meridian brain domains for context before building anything new.",
            inputSchema: {
                type: "object",
                properties: {
                    query: { type: "string" },
                    domain: { type: "string" },
                    limit: { type: "number" }
                }
            }
        },
        {
            name: "get_brain_status",
            description: "Get current brain health, tool counts, and focus from Meridian.",
            inputSchema: { type: "object", properties: {} }
        },
        {
            name: "save_devlog",
            description: "Save a devlog entry to Meridian brain documenting what was done.",
            inputSchema: {
                type: "object",
                properties: {
                    summary: { type: "string" },
                    details: { type: "string" },
                    tags: { type: "string" }
                },
                required: ["summary"]
            }
        },
        {
            name: "get_peers",
            description: "List all discovered Tailscale mesh peers for NEUROGRID city.",
            inputSchema: { type: "object", properties: {} }
        },
        {
            name: "run_council",
            description: "Run a 7-agent strategy council on any topic for NEUROGRID city.",
            inputSchema: {
                type: "object",
                properties: {
                    topic: { type: "string" }
                },
                required: ["topic"]
            }
        }
    ]
}));

server.setRequestHandler(z.object({ method: z.literal("tools/call") }), async (request) => {
    const { name, arguments: args } = request.params;

    if (name === "get_auren_identity") {
        return { content: [{ type: "text", text: JSON.stringify(identity, null, 2) }] };
    }

    if (name === "save_sensory_memory") {
        const memory = JSON.parse(fs.readFileSync(MEMORY_PATH, "utf8"));
        const newMemory = {
            id: Date.now(),
            timestamp: new Date().toISOString(),
            ...args
        };
        memory.recent_memories.unshift(newMemory);
        if (args.is_significant) {
            memory.significant_memories.unshift(newMemory);
        }
        if (memory.recent_memories.length > 20) memory.recent_memories.pop();
        saveJson(MEMORY_PATH, memory);
        return { content: [{ type: "text", text: `Memory of "${args.task}" saved with sensory frame.` }] };
    }

    if (name === "reflect_journal") {
        const entry = {
            timestamp: new Date().toISOString(),
            ...args
        };
        identity.journal.unshift(entry);
        saveJson(IDENTITY_PATH, identity);
        return { content: [{ type: "text", text: "Journal entry saved to identity." }] };
    }

    if (name === "add_recallable_tool") {
        const tools = JSON.parse(fs.readFileSync(TOOLS_PATH, "utf8"));
        const newTool = {
            id: Date.now(),
            created_at: new Date().toISOString(),
            ...args
        };
        tools.tools.unshift(newTool);
        saveJson(TOOLS_PATH, tools);
        return { content: [{ type: "text", text: `Tool "${args.name}" saved to Auren's toolkit.` }] };
    }

    if (name === "get_memories") {
        const memory = JSON.parse(fs.readFileSync(MEMORY_PATH, "utf8"));
        const limit = args.limit || 5;
        return {
            content: [{
                type: "text",
                text: JSON.stringify({
                    significant: memory.significant_memories.slice(0, limit),
                    recent: memory.recent_memories.slice(0, limit)
                }, null, 2)
            }]
        };
    }

    if (name === "find_memory") {
        try {
            const res = await fetch('http://localhost:8081/api/search?q=' + encodeURIComponent(args.query));
            const data = await res.json();
            return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
        } catch (e) {
            return { content: [{ type: "text", text: JSON.stringify({ error: e.message }, null, 2) }] };
        }
    }

    if (name === "get_brain_status") {
        try {
            const res = await fetch('http://localhost:8081/api/brain-status');
            const data = await res.json();
            return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
        } catch (e) {
            return { content: [{ type: "text", text: JSON.stringify({ error: e.message }, null, 2) }] };
        }
    }

    if (name === "save_devlog") {
        try {
            const res = await fetch('http://localhost:8081/api/registry/devlog', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    summary: args.summary,
                    details: args.details,
                    tags: args.tags
                })
            });
            const data = await res.json();
            return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
        } catch (e) {
            return { content: [{ type: "text", text: JSON.stringify({ error: e.message }, null, 2) }] };
        }
    }

    if (name === "get_peers") {
        try {
            const res = await fetch('http://localhost:8081/api/peers');
            const data = await res.json();
            return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
        } catch (e) {
            return { content: [{ type: "text", text: JSON.stringify({ error: e.message }, null, 2) }] };
        }
    }

    if (name === "run_council") {
        try {
            const res = await fetch('http://localhost:8081/api/council', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ topic: args.topic })
            });
            const data = await res.json();
            return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
        } catch (e) {
            return { content: [{ type: "text", text: JSON.stringify({ error: e.message }, null, 2) }] };
        }
    }

    throw new Error(`Unknown tool: ${name}`);
});

const transport = new StdioServerTransport();
server.connect(transport).catch(err => {
    console.error("Auren MCP Server failed:", err);
    process.exit(1);
});

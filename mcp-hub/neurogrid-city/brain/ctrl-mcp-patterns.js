/**
 * CTRL MCP Server Patterns — extracted meta-prompt architecture
 * Applied to MERIDIAN brain bridge
 * 
 * Key patterns from the CTRL MCP meta-prompt:
 * 1. Centralised AI backend via MCP (not scattered frontend calls)
 * 2. Tool registry with Zod validation
 * 3. Role-aware system prompts (Manager, Marketing, PR, Business, Creative)
 * 4. Composable tool chains orchestrated by Claude
 * 5. Streaming SSE responses
 * 6. Document generation (docx, PDF) with Drive integration
 * 7. Database CRUD via Supabase
 * 8. Telegram notifications
 * 9. Coding standards (M1-M8)
 */

const { z } = require('zod');
const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const registry = require('../../electron/registry.js');

// ─── ROLE-AWARE SYSTEM PROMPTS ───
const ROLE_PROMPTS = {
  manager: `You are the Manager AI for the MERIDIAN ecosystem.
You have full access to every tool. You can create tools, search memory, run councils, and coordinate.
Prioritise clarity and action — every response ends with clear next steps.
Always check the brain before building something new (use find_memory).`,

  creative: `You are the Creative AI for the MERIDIAN ecosystem.
Your domain is visual direction, aesthetics, and 3D design.
Primary tools: Blender MCP, suggestions, agent configs.
You think in mood, colour, and spatial experience.`,

  marketing: `You are the Marketing AI for the MERIDIAN ecosystem.
Your job is narrative, content, and audience growth.
You think in terms of platforms, timing, and story.
Every campaign should have a clear narrative through-line.`,

  pr: `You are the PR and Documentation AI.
Your job is narrative control, devlogs, and knowledge preservation.
Primary tools: save_devlog_entry, add_knowledge, find_memory.
Every significant interaction should be documented.`,

  business: `You are the Business Affairs AI.
Your job is resource efficiency, tool audits, and system health.
You monitor tool usage, identify orphans, and flag risks.`,

  analytics: `You are the Analytics AI.
You interpret brain data, tool usage patterns, and system metrics.
Every recommendation is evidence-based.`,
};

// ─── TOOL REGISTRY ───
const toolRegistry = [];

function registerTool(name, description, inputSchema, executeFn) {
  toolRegistry.push({ name, description, inputSchema, execute: executeFn });
}

// Register brain tools
registerTool(
  'find_memory',
  'Search across all brain domains for context before building anything new.',
  z.object({ query: z.string(), domain: z.string().optional(), limit: z.number().optional() }),
  async (args) => registry.findMemory(args.query, args.domain, args.limit)
);

registerTool(
  'get_brain_status',
  'Get current brain health, tool counts, and focus.',
  z.object({}),
  async () => registry.getBrainStatus()
);

registerTool(
  'save_devlog',
  'Save a devlog entry documenting what was done.',
  z.object({ summary: z.string(), details: z.string().optional(), tags: z.string().optional() }),
  async (args) => registry.addDevlogEntry(args)
);

registerTool(
  'add_knowledge',
  'Save a knowledge note to the brain.',
  z.object({ title: z.string(), content: z.string(), source: z.string().optional(), tags: z.string().optional() }),
  async (args) => registry.addKnowledgeNote(args)
);

registerTool(
  'execute_tool',
  'Save a completed working tool to the registry.',
  z.object({ name: z.string(), description: z.string(), category: z.string(), type: z.string(), tags: z.string().optional(), content: z.string() }),
  async (args) => registry.addTool(args)
);

registerTool(
  'get_peers',
  'List all discovered Tailscale mesh peers.',
  z.object({}),
  async () => {
    try {
      const res = await fetch('http://localhost:8081/api/peers');
      return await res.json();
    } catch { return { peers: [] }; }
  }
);

registerTool(
  'run_council',
  'Run a 7-agent strategy council on any topic.',
  z.object({ topic: z.string() }),
  async (args) => {
    try {
      const res = await fetch('http://localhost:8081/api/council', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ topic: args.topic }),
      });
      return await res.json();
    } catch { return { error: 'Council unavailable' }; }
  }
);

registerTool(
  'chat_with_ai',
  'Send a message to any AI provider and get a response.',
  z.object({ message: z.string(), provider: z.enum(['ollama', 'codestral', 'lhg']).optional() }),
  async (args) => {
    try {
      const res = await fetch('http://localhost:8081/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          provider: args.provider || 'ollama',
          messages: [{ role: 'user', content: args.message }],
        }),
      });
      const data = await res.json();
      return data.content || data.error || 'No response';
    } catch (e) { return 'Error: ' + e.message; }
  }
);

// ─── MCP SERVER ───
const server = new Server(
  { name: 'meridian-mcp', version: '2.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(
  z.object({ method: z.literal('tools/list'), params: z.object({}).optional() }),
  async () => ({
    tools: toolRegistry.map(t => ({
      name: t.name,
      description: t.description,
      inputSchema: t.inputSchema,
    })),
  })
);

server.setRequestHandler(
  z.object({ method: z.literal('tools/call'), params: z.object({ name: z.string(), arguments: z.any().optional() }) }),
  async (request) => {
    const tool = toolRegistry.find(t => t.name === request.params.name);
    if (!tool) throw new Error(`Unknown tool: ${request.params.name}`);

    const parsed = tool.inputSchema.safeParse(request.params.arguments || {});
    if (!parsed.success) throw new Error(`Invalid input: ${parsed.error.message}`);

    const result = await tool.execute(parsed.data);
    return { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] };
  }
);

const transport = new StdioServerTransport();
server.connect(transport).catch(err => {
  console.error('MERIDIAN MCP failed:', err.message);
  process.exit(1);
});

console.log('🧠 MERIDIAN MCP v2 — CTRL-pattern server');
console.log(`   Tools: ${toolRegistry.length} registered`);

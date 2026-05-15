const { Server } = require('@modelcontextprotocol/sdk/server/index.js');
const { StdioServerTransport } = require('@modelcontextprotocol/sdk/server/stdio.js');
const { z } = require('zod');

const BRAIN_API = process.env.BRAIN_API || 'http://localhost:8081';
const REGISTRY_PATH = require('path').resolve(__dirname, '..', '..', 'electron', 'registry.js');
let registry;
try { registry = require(REGISTRY_PATH); } catch { registry = null; }

const server = new Server(
  { name: 'neurogrid-brain', version: '1.0.0' },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(
  z.object({ method: z.literal('tools/list'), params: z.object({}).optional() }),
  async () => ({
    tools: [
      {
        name: 'get_brain_status',
        description: 'Returns brain health, domain counts, and current focus from NEUROGRID.',
        inputSchema: { type: 'object', properties: {} }
      },
      {
        name: 'query_agents',
        description: 'Get the 7 AI agent definitions with their roles and current brain context.',
        inputSchema: { type: 'object', properties: { agent: { type: 'string', description: 'Optional agent key (manager, creative, marketing, ar, business, pr, analytics)' } } }
      },
      {
        name: 'get_suggestions',
        description: 'Get context-aware suggestions from a specific agent.',
        inputSchema: { type: 'object', properties: { agent: { type: 'string', enum: ['manager', 'creative', 'marketing', 'ar', 'business', 'pr', 'analytics'], description: 'Agent role' }, count: { type: 'number', description: 'Number of suggestions (default 3)' } }, required: ['agent'] }
      },
      {
        name: 'run_council',
        description: 'Run a 7-agent strategy council on a topic.',
        inputSchema: { type: 'object', properties: { topic: { type: 'string', description: 'The strategy topic for council discussion' } }, required: ['topic'] }
      },
      {
        name: 'get_peers',
        description: 'List all discovered Tailscale mesh peers on the neurogrid network.',
        inputSchema: { type: 'object', properties: {} }
      },
      {
        name: 'get_context',
        description: 'Get the full brain context for AI prompts (tools, domains, focus).',
        inputSchema: { type: 'object', properties: {} }
      },
      {
        name: 'chat',
        description: 'Send a chat message to an AI provider (Ollama, LM Studio, Codestral, or lhg remote).',
        inputSchema: { type: 'object', properties: { message: { type: 'string', description: 'Your message' }, provider: { type: 'string', enum: ['ollama', 'lmstudio', 'codestral', 'lhg'], description: 'AI provider' } }, required: ['message'] }
      },
    ]
  })
);

server.setRequestHandler(
  z.object({ method: z.literal('tools/call'), params: z.object({ name: z.string(), arguments: z.any().optional() }) }),
  async (request) => {
    const { name, arguments: args } = request.params;

    if (name === 'get_brain_status') {
      if (registry) {
        const status = registry.getBrainStatus();
        return { content: [{ type: 'text', text: JSON.stringify(status, null, 2) }] };
      }
      try {
        const res = await fetch(BRAIN_API + '/api/brain-status');
        const data = await res.json();
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch (e) {
        return { content: [{ type: 'text', text: JSON.stringify({ error: e.message }) }] };
      }
    }

    if (name === 'query_agents') {
      const ep = args?.agent ? '/api/agent-meta' : '/api/agents';
      try {
        const res = await fetch(BRAIN_API + ep);
        const data = await res.json();
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch (e) {
        return { content: [{ type: 'text', text: JSON.stringify({ error: e.message }) }] };
      }
    }

    if (name === 'get_suggestions') {
      try {
        const res = await fetch(BRAIN_API + '/api/suggestions?agent=' + (args?.agent || 'manager') + '&count=' + (args?.count || 3));
        const data = await res.json();
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch (e) {
        return { content: [{ type: 'text', text: JSON.stringify({ error: e.message }) }] };
      }
    }

    if (name === 'run_council') {
      try {
        const res = await fetch(BRAIN_API + '/api/council', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ topic: args?.topic || 'General strategy' }),
        });
        const data = await res.json();
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch (e) {
        return { content: [{ type: 'text', text: JSON.stringify({ error: e.message }) }] };
      }
    }

    if (name === 'get_peers') {
      try {
        const res = await fetch(BRAIN_API + '/api/peers');
        const data = await res.json();
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch (e) {
        return { content: [{ type: 'text', text: JSON.stringify({ error: e.message }) }] };
      }
    }

    if (name === 'get_context') {
      try {
        const res = await fetch(BRAIN_API + '/api/context');
        const data = await res.json();
        return { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };
      } catch (e) {
        return { content: [{ type: 'text', text: JSON.stringify({ error: e.message }) }] };
      }
    }

    if (name === 'chat') {
      try {
        const res = await fetch(BRAIN_API + '/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ provider: args?.provider || 'lhg', model: 'google/gemma-4-e4b', messages: [{ role: 'user', content: args?.message || '' }] }),
        });
        const data = await res.json();
        return { content: [{ type: 'text', text: data.content || JSON.stringify(data) }] };
      } catch (e) {
        return { content: [{ type: 'text', text: JSON.stringify({ error: e.message }) }] };
      }
    }

    throw new Error('Unknown tool: ' + name);
  }
);

const transport = new StdioServerTransport();
server.connect(transport).catch(err => {
  console.error('neurogrid MCP failed:', err);
  process.exit(1);
});

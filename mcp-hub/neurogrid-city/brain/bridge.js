const http = require('http');
const path = require('path');
const fs = require('fs');

const REGISTRY_PATH = path.resolve(__dirname, '..', '..', 'electron', 'registry.js');
const CONFIGS_DIR = path.resolve(__dirname, '..', 'agents', 'configs');

let registry;
try {
  registry = require(REGISTRY_PATH);
} catch (e) {
  console.error('Failed to load registry:', e.message);
  process.exit(1);
}

const { getAllAgentStatus, buildAgentPrompt } = require('./agents.js');
const { generateCouncil, getPastSessions } = require('./council-engine.js');
const { generateSuggestions, getAllSuggestions } = require('./suggestions.js');
const { getPeers, getSelfStatus } = require('../peers/discovery.js');
const worldTick = require('../core/tick.js');

const PORT = parseInt(process.env.BRAIN_PORT || '8081', 10);
const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS, POST',
  'Access-Control-Allow-Headers': 'Content-Type',
};

function jsonResponse(res, data, status = 200) {
  res.writeHead(status, { ...CORS_HEADERS, 'Content-Type': 'application/json' });
  res.end(JSON.stringify(data, null, 2));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => body += chunk);
    req.on('end', () => {
      try { resolve(JSON.parse(body)); }
      catch { resolve({}); }
    });
    req.on('error', reject);
  });
}

function loadAgentConfigs() {
  const configs = [];
  try {
    if (!fs.existsSync(CONFIGS_DIR)) return configs;
    const files = fs.readdirSync(CONFIGS_DIR).filter(f => f.endsWith('.json'));
    for (const file of files) {
      try {
        const raw = fs.readFileSync(path.join(CONFIGS_DIR, file), 'utf8');
        const cfg = JSON.parse(raw);
        configs.push({ file, ...cfg });
      } catch { }
    }
  } catch { }
  return configs;
}

function categoryColor(category) {
  const map = {
    web: 0xff00ff, scripts: 0x39ff14, apis: 0x00f5ff, audio: 0xff6600,
    electron: 0xaa00ff, mcp: 0x00ffaa, data: 0xffaa00, general: 0x00f5ff,
  };
  return map[category] || 0x00f5ff;
}

const server = http.createServer(async (req, res) => {
  if (req.method === 'OPTIONS') {
    res.writeHead(204, CORS_HEADERS);
    res.end();
    return;
  }

  const url = new URL(req.url, `http://localhost:${PORT}`);
  const route = url.pathname;

  // ─── REGISTRY ENDPOINTS ───

  if (route === '/api/brain-status') {
    try {
      const status = registry.getBrainStatus();
      jsonResponse(res, status);
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  if (route === '/api/tools') {
    try {
      const tools = registry.getAllTools();
      jsonResponse(res, { count: tools.length, tools });
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  if (route === '/api/domains') {
    try {
      const counts = registry.getDomainCounts();
      jsonResponse(res, counts);
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  if (route === '/api/focus') {
    try {
      const focus = registry.getCurrentFocus();
      jsonResponse(res, focus);
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  if (route === '/api/search') {
    const query = url.searchParams.get('q');
    if (!query) { jsonResponse(res, { error: 'query param q is required' }, 400); return; }
    try {
      const results = registry.findMemory(query);
      jsonResponse(res, { query, count: results.length, results });
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  // ─── DOMAIN RECORD ENDPOINTS (for vaultmap) ───

  if (route === '/api/registry/decisions') {
    try { const records = registry.getDecisions(); jsonResponse(res, records); }
    catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }
  if (route === '/api/registry/protocols') {
    try { const records = registry.getProtocols(); jsonResponse(res, records); }
    catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }
  if (route === '/api/registry/devlog') {
    const limit = parseInt(url.searchParams.get('limit') || '50', 10);
    try { const records = registry.getDevlogEntries(limit); jsonResponse(res, records); }
    catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }
  if (route === '/api/registry/projects') {
    try { const records = registry.getProjects(); jsonResponse(res, records); }
    catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }
  if (route === '/api/registry/knowledge') {
    try { const records = registry.getKnowledgeNotes(); jsonResponse(res, records); }
    catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }
  if (route === '/api/registry/captures') {
    try { const records = registry.getCaptures(); jsonResponse(res, records); }
    catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  // ─── AGENT ENDPOINTS (from CTRL OS) ───

  if (route === '/api/agents') {
    try {
      const tools = registry.getAllTools();
      const configs = loadAgentConfigs();

      const agents = tools.map(t => ({
        id: `tool_${t.id}`, name: t.name, description: t.description,
        type: t.type, category: t.category, source: 'registry',
        color: categoryColor(t.category), behavior: 'wander', tool: t.name,
      }));

      const configured = configs.map(c => ({
        id: c.file.replace('.json', ''), name: c.name || c.file.replace('.json', ''),
        description: c.description || '', type: 'config', category: c.category || 'general',
        source: 'config', color: c.color || '#00f5ff', behavior: c.behavior || 'wander',
        tool: c.tool || null, config: c,
      }));

      jsonResponse(res, { count: agents.length + configured.length, agents: [...agents, ...configured] });
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  if (route === '/api/agent-meta') {
    try {
      const meta = getAllAgentStatus();
      jsonResponse(res, meta);
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  if (route === '/api/context') {
    try {
      const { getBrainContext } = require('./agents.js');
      const ctx = getBrainContext();
      jsonResponse(res, ctx);
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  if (route === '/api/suggestions') {
    const agent = url.searchParams.get('agent') || 'all';
    const count = parseInt(url.searchParams.get('count') || '2', 10);
    try {
      if (agent === 'all') {
        const all = getAllSuggestions(count);
        jsonResponse(res, all);
      } else {
        const suggestions = generateSuggestions(agent, count);
        jsonResponse(res, { agent, count: suggestions.length, suggestions });
      }
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  if (route === '/api/council') {
    if (req.method === 'POST') {
      const body = await readBody(req);
      const topic = body.topic || url.searchParams.get('topic');
      if (!topic) { jsonResponse(res, { error: 'topic is required' }, 400); return; }
      try {
        const session = await generateCouncil(topic);
        jsonResponse(res, session);
      } catch (e) { jsonResponse(res, { error: e.message }, 500); }
      return;
    }

    try {
      const sessions = getPastSessions();
      jsonResponse(res, { count: sessions.length, sessions });
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  // ─── PEER / MESH ENDPOINTS ───

  if (route === '/api/peers') {
    try {
      const peers = getPeers();
      jsonResponse(res, { count: peers.length, peers });
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  if (route === '/neurogrid-status') {
    try {
      const status = getSelfStatus();
      jsonResponse(res, status);
    } catch (e) { jsonResponse(res, { error: e.message }, 500); }
    return;
  }

  // ─── WORLD TICK ───

  if (route === '/api/tick') {
    jsonResponse(res, worldTick.getStatus());
    return;
  }

  // ─── AI CHAT PROXY ───
  if (route === '/api/chat' && req.method === 'POST') {
    const body = await readBody(req);
    const provider = body.provider || 'lhg';
    const messages = body.messages || [];

    const tryProvider = async (prov, model) => {
      if (prov === 'ollama') {
        const ep = 'http://localhost:11434/api/chat';
        const payload = { model: model || 'llama3.1:8b', messages, stream: false };
        const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(30000) });
        if (!r.ok) throw new Error(`Ollama HTTP ${r.status}`);
        const d = await r.json();
        return { provider: 'ollama', model: payload.model, content: d.message?.content || '' };
      } else if (prov === 'lmstudio') {
        const ep = 'http://localhost:1234/v1/chat/completions';
        const payload = { model: model || 'google/gemma-4-e2b', messages, stream: false };
        const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(30000) });
        if (!r.ok) throw new Error(`LM Studio HTTP ${r.status}`);
        const d = await r.json();
        return { provider: 'lmstudio', model: payload.model, content: d.choices?.[0]?.message?.content || '' };
      } else if (prov === 'lhg') {
        // Remote LM Studio on Windows machine (lhg)
        const ep = 'http://192.168.0.90:1234/v1/responses';
        const key = process.env.LM_STUDIO_KEY || 'sk-lm-KiocawhL:KH5bM6NOUs1JHTgnTAIN';
        const payload = { model: model || 'google/gemma-4-e4b', input: messages.map(m => m.content).join('\n'), max_tokens: 2000 };
        const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key }, body: JSON.stringify(payload), signal: AbortSignal.timeout(60000) });
        if (!r.ok) throw new Error(`lhg LM Studio HTTP ${r.status}`);
        const d = await r.json();
        return { provider: 'lhg', model: payload.model, content: d.output?.[0]?.content?.[0]?.text || '' };
      } else if (prov === 'codestral') {
        const key = process.env.MISTRAL_API_KEY || '';
        if (!key) throw new Error('MISTRAL_API_KEY not set');
        const ep = 'https://codestral.mistral.ai/v1/chat/completions';
        const payload = { model: 'codestral-latest', messages, max_tokens: 2000 };
        const r = await fetch(ep, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + key }, body: JSON.stringify(payload), signal: AbortSignal.timeout(30000) });
        if (!r.ok) throw new Error(`Codestral HTTP ${r.status}`);
        const d = await r.json();
        return { provider: 'codestral', model: 'codestral-latest', content: d.choices?.[0]?.message?.content || '' };
      } else {
        throw new Error('Unknown provider: ' + prov);
      }
    };

    try {
      const result = await tryProvider(provider, body.model);
      jsonResponse(res, result);
    } catch (e) {
      // Fallback: try the other provider
      const fallback = provider === 'ollama' ? 'lmstudio' : 'ollama';
      try {
        const result = await tryProvider(fallback, null);
        jsonResponse(res, { ...result, fallback: true });
      } catch (e2) {
        jsonResponse(res, { error: `Primary failed: ${e.message}, Fallback failed: ${e2.message}` }, 502);
      }
    }
    return;
  }

  if (route === '/api/models') {
    try {
      const [ollamaRes, lmRes] = await Promise.allSettled([
        fetch('http://localhost:11434/api/tags', { signal: AbortSignal.timeout(3000) }),
        fetch('http://localhost:1234/v1/models', { signal: AbortSignal.timeout(3000) }),
      ]);

      const ollamaModels = ollamaRes.status === 'fulfilled'
        ? (await ollamaRes.value.json()).models?.map(m => ({ name: m.name, provider: 'ollama' })) || []
        : [];
      const lmModels = lmRes.status === 'fulfilled'
        ? (await lmRes.value.json()).data?.map(m => ({ name: m.id, provider: 'lmstudio' })) || []
        : [];

      jsonResponse(res, {
        ollama: { online: ollamaRes.status === 'fulfilled', models: ollamaModels },
        lmstudio: { online: lmRes.status === 'fulfilled', models: lmModels },
      });
    } catch (e) {
      jsonResponse(res, { error: e.message }, 500);
    }
    return;
  }

  jsonResponse(res, { error: 'Not found' }, 404);
});

// Start mesh peer discovery
const { startDiscovery } = require('../peers/discovery.js');
startDiscovery();

// Start world tick
worldTick.start();
worldTick.on('infrastructure', () => {
  try {
    const ctx = registry.getBrainStatus();
    worldTick.updateState({
      toolsRegistered: ctx.stats?.total || 0,
    });
  } catch {}
});
worldTick.on('heartbeat', (h) => {
  console.log(`[HEARTBEAT] ${h.uptime}s uptime · ${h.beatsElapsed} beats · ${h.bpm} BPM`);
});

server.listen(PORT, () => {
  console.log(`🧠 MERIDIAN BRAIN BRIDGE v2`);
  console.log(`   http://localhost:${PORT}`);
  console.log(``);
  console.log(`   REGISTRY`);
  console.log(`   /api/brain-status  - brain health and stats`);
  console.log(`   /api/tools         - all registered tools`);
  console.log(`   /api/domains       - domain counts`);
  console.log(`   /api/focus         - current focus`);
  console.log(`   /api/search?q=...  - cross-domain search`);
  console.log(``);
  console.log(`   AGENTS`);
  console.log(`   /api/agents        - tools + configs as city agents`);
  console.log(`   /api/agent-meta    - 7 agent definitions with context`);
  console.log(`   /api/context       - brain context for AI prompts`);
  console.log(`   /api/suggestions?agent=all - per-agent suggestions`);
  console.log(`   POST /api/council  - run multi-agent council`);
  console.log(`   GET  /api/council  - past council sessions`);
  console.log(``);
  console.log(`   MESH`);
  console.log(`   /api/peers        - discovered tailscale peers`);
  console.log(`   /neurogrid-status - this node's status (for peer ping)`);
  console.log(``);
  console.log(`   AI`);
  console.log(`   POST /api/chat    - chat via LM Studio or Ollama`);
  console.log(   `   /api/models      - available models from both providers`);
   console.log(``);
   console.log(`   WORLD TICK`);
   console.log(`   /api/tick        - world clock status (174 BPM)`);
});

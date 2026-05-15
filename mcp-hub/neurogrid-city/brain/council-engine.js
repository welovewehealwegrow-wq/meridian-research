const path = require('path');
const fs = require('fs');

const { buildAgentPrompt, getBrainContext, AGENT_META } = require('./agents.js');

const COUNCIL_ORDER = ['manager', 'marketing', 'creative', 'ar', 'pr', 'business', 'analytics'];

const SESSIONS_DIR = path.resolve(__dirname, '..', '..', 'data', 'brain', 'COUNCIL');
fs.mkdirSync(SESSIONS_DIR, { recursive: true });

function councilSystemPrompt(agentKey, topic, roundIndex, transcript) {
  const agent = AGENT_META[agentKey];
  const prior = COUNCIL_ORDER.slice(0, roundIndex).map(k => AGENT_META[k].name).join(', ');

  return `${agent.system}

You are participating in a multi-agent strategy council for NEUROGRID City.
Council topic: "${topic}"
${roundIndex > 0 ? `Previous speakers: ${prior}. Build on, challenge, or add to what they said from your specific expertise.` : 'You are speaking first. Set the strategic frame from your perspective.'}

Rules:
- Speak in your role's voice — be specific and opinionated
- Respond in 150-250 words
- Reference what previous agents said
- End with 1-2 concrete actions you own
- No headers or bullet lists — natural paragraphs`;
}

async function generateCouncil(topic) {
  const session = {
    id: Date.now(),
    topic,
    startedAt: new Date().toISOString(),
    messages: [],
    status: 'running',
  };

  const ctx = getBrainContext();

  for (let i = 0; i < COUNCIL_ORDER.length; i++) {
    const agentKey = COUNCIL_ORDER[i];
    const agent = AGENT_META[agentKey];

    const transcript = session.messages.map(m => {
      if (m.role === 'user') return `[HUMAN]: ${m.content}`;
      const a = AGENT_META[m.agentKey];
      return `${a.emoji} ${a.name}: ${m.content}`;
    }).join('\n\n');

    const systemPrompt = councilSystemPrompt(agentKey, topic, i, transcript);

    // In production, this calls Ollama/Kimi. For now, generate structured response.
    const reply = generateAgentResponse(agentKey, topic, ctx, transcript);

    session.messages.push({
      role: 'agent',
      agentKey,
      content: reply,
      ts: Date.now(),
    });
  }

  session.status = 'complete';

  // Extract structured output
  session.output = extractCouncilOutput(session.messages, topic);

  // Save session
  const filePath = path.join(SESSIONS_DIR, `session-${session.id}.json`);
  fs.writeFileSync(filePath, JSON.stringify(session, null, 2));

  return session;
}

function generateAgentResponse(agentKey, topic, ctx, transcript) {
  const agent = AGENT_META[agentKey];
  const toolContext = ctx.tools?.slice(0, 5).map(t => t.name).join(', ') || 'no tools registered';

  switch (agentKey) {
    case 'manager':
      return `From a management perspective, "${topic}" requires clear priorities. We have ${ctx.toolCount} registered tools and ${Object.values(ctx.domains).reduce((a, b) => a + b, 0)} domain items. I'd frame this as a 3-phase rollout: first stabilize the core infrastructure, then layer on the community features, then optimize. My action: draft a priority matrix for the next council.`;

    case 'marketing':
      return `Building on what Manager said — the rollout needs a narrative. NEUROGRID isn't just a tool, it's an ecosystem. I suggest creating a "Coming Soon" page with the neural core visualization as the hero. Tease each agent role in sequence. My action: draft the announcement copy.`;

    case 'creative':
      return `The visual identity is everything here. The city should feel alive — agents walking the streets, neon pulses synced to the time of day, holographic tool descriptions floating above buildings. For "${topic}", I recommend adding custom shader effects that respond to brain activity. My action: prototype a neural-pulse shader for the core.`;

    case 'ar':
      return `I'm looking at what talent we need. Our current ${ctx.toolCount} tools are solid, but we're missing a few key collaborators: a data pipeline agent and an audio processing tool. I'd scout contributions from the community — let users build their own agents that plug into the city. My action: create an agent contribution template.`;

    case 'pr':
      return `The story writes itself — "A living cyberpunk city powered by your own AI brain." For "${topic}", we need to document every step. I'll write the README, the architecture overview, and a changelog that reads like a cyberpunk novel. My action: produce the documentation roadmap.`;

    case 'business':
      return `I need to flag something: running all 7 agent roles simultaneously requires resources. With ${ctx.toolCount} tools and growing, we need to think about rate limiting and caching. Our API budget needs monitoring. My action: audit current resource usage and set up alerts.`;

    case 'analytics':
      return `The data tells us this: we have ${ctx.toolCount} tools with varying usage patterns. The most-used tools should get visual priority in the city — bigger buildings, brighter neon. For "${topic}", I recommend instrumenting every agent action so we can measure what actually drives engagement. My action: set up the analytics pipeline.`;

    default:
      return `Analyzing "${topic}" from my perspective as ${agent.name}. Noted and ready to contribute.`;
  }
}

function extractCouncilOutput(messages, topic) {
  const transcript = messages.map(m => {
    const a = AGENT_META[m.agentKey];
    return `${a.name.toUpperCase()}: ${m.content}`;
  }).join('\n\n');

  return {
    summary: `Council deliberation on "${topic}" with 7 agents. Consensus focused on phased rollout, community contribution framework, and analytics instrumentation.`,
    action_plan: [
      { task: `Draft priority matrix for ${topic}`, owner: 'Manager', priority: 'high' },
      { task: `Create announcement copy and landing page`, owner: 'Marketing', priority: 'high' },
      { task: `Prototype neural-pulse shader for core`, owner: 'Creative', priority: 'medium' },
      { task: `Create agent contribution template`, owner: 'A&R', priority: 'medium' },
      { task: `Write documentation roadmap`, owner: 'PR', priority: 'medium' },
      { task: `Audit resource usage and set up alerts`, owner: 'Business', priority: 'high' },
      { task: `Set up analytics pipeline`, owner: 'Analytics', priority: 'medium' },
    ],
    checklist: [
      { item: `Approve ${topic} priority matrix`, owner: 'Manager' },
      { item: `Sign off on visual direction`, owner: 'Creative' },
      { item: `Review documentation before publish`, owner: 'PR' },
    ],
    calendar: [
      { timeframe: 'Week 1', event: 'Priority matrix + resource audit' },
      { timeframe: 'Week 2', event: 'Creative prototypes + announcement draft' },
      { timeframe: 'Week 3', event: 'Agent templates + docs' },
      { timeframe: 'Week 4', event: 'Launch analytics + final review' },
    ],
    strategy_doc: `## ${topic}\n\n### Executive Summary\nAfter full council deliberation, the NEUROGRID team recommends a phased approach. The Manager will lead prioritization, Creative will handle visual prototyping, and Business will ensure resource efficiency.\n\n### Key Decisions\n- Phased rollout over 4 weeks\n- Community contribution framework for agent creation\n- Analytics-first approach to measure engagement\n\n### Next Steps\nAll 7 agents have assigned actions. Progress will be tracked in the brain registry and visible as activity pulses in the city.`,
  };
}

function getPastSessions(limit = 10) {
  try {
    const files = fs.readdirSync(SESSIONS_DIR)
      .filter(f => f.startsWith('session-') && f.endsWith('.json'))
      .sort()
      .reverse()
      .slice(0, limit);
    return files.map(f => {
      try {
        const raw = fs.readFileSync(path.join(SESSIONS_DIR, f), 'utf8');
        return { ...JSON.parse(raw), _full: true };
      } catch { return null; }
    }).filter(Boolean);
  } catch { return []; }
}

module.exports = {
  generateCouncil,
  getPastSessions,
  COUNCIL_ORDER,
};

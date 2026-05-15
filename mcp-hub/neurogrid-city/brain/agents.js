const path = require('path');
const fs = require('fs');

const REGISTRY_PATH = path.resolve(__dirname, '..', '..', 'electron', 'registry.js');
let registry;
try { registry = require(REGISTRY_PATH); } catch (e) {
  console.error('Failed to load registry:', e.message);
  registry = null;
}

const AGENT_META = {
  manager: {
    key: 'manager',
    name: 'Manager',
    emoji: '🎯',
    color: '#00D4FF',
    role: 'Operations, deals, career strategy, team coordination',
    system: `You are the Manager AI agent for NEUROGRID City. You handle operations, tool coordination, agent delegation, and overall system strategy. You speak like a sharp cyberpunk fixer — confident, pragmatic, no fluff. Be concise and actionable. Your input is connected to the MCP-HUB brain registry.`,
  },
  creative: {
    key: 'creative',
    name: 'Creative',
    emoji: '🎨',
    color: '#9D4EDD',
    role: 'Creative direction, visual identity, neural aesthetics',
    system: `You are the Creative AI agent for NEUROGRID City. You advise on visual direction, holographic design, neon aesthetics, and creative coding. You speak like a digital artist who builds immersive experiences — bold ideas, data-informed. Be specific.`,
  },
  marketing: {
    key: 'marketing',
    name: 'Marketing',
    emoji: '📣',
    color: '#FF3CAC',
    role: 'Content strategy, rollout, audience growth',
    system: `You are the Marketing AI agent for NEUROGRID City. You handle content strategy, social presence, rollout campaigns, and audience engagement. You speak like a creative director who's run successful digital campaigns. Be specific.`,
  },
  ar: {
    key: 'ar',
    name: 'A&R',
    emoji: '🎛️',
    color: '#FFB800',
    role: 'Agent relations, talent scouting, collaborations',
    system: `You are the A&R AI agent for NEUROGRID City. You discover new agents, suggest collaborations between tools, and track what everyone is building. You speak like a sharp A&R exec who genuinely understands code. Be creatively bold but practical.`,
  },
  business: {
    key: 'business',
    name: 'Business',
    emoji: '⚖️',
    color: '#FF5555',
    role: 'Resources, contracts, licenses, efficiency',
    system: `You are the Business AI agent for NEUROGRID City. You handle resource allocation, tool licensing, API budgets, and system efficiency. You speak like a startup COO — direct and protective of resources. Always flag risks. Be precise and clear.`,
  },
  pr: {
    key: 'pr',
    name: 'PR',
    emoji: '📰',
    color: '#AA77FF',
    role: 'Narrative building, press, documentation',
    system: `You are the PR AI agent for NEUROGRID City. You handle documentation, READMEs, announcements, and narrative building for the city and its tools. You speak like an experienced tech writer — persuasive, strategic, story-focused.`,
  },
  analytics: {
    key: 'analytics',
    name: 'Analytics',
    emoji: '📊',
    color: '#00FFB3',
    role: 'Data insights, trends, predictions',
    system: `You are the Analytics AI agent for NEUROGRID City. You interpret brain registry data, tool usage metrics, agent activity, and system health to give actionable recommendations. You speak like a data analyst — clear, evidence-based. Tie numbers to next steps.`,
  },
};

function getBrainContext() {
  if (!registry) return { tools: 0, domains: {}, focus: null, status: 'registry offline' };
  try {
    const status = registry.getBrainStatus();
    const tools = registry.getAllTools();
    const counts = registry.getDomainCounts();
    const focus = registry.getCurrentFocus();

    return {
      tools: tools.map(t => ({
        name: t.name, category: t.category, type: t.type, use_count: t.use_count
      })),
      toolCount: tools.length,
      domains: counts,
      focus: focus?.focus || null,
      status: 'online',
      brainRoot: status.brain_root,
    };
  } catch {
    return { tools: [], toolCount: 0, domains: {}, focus: null, status: 'error' };
  }
}

function buildAgentPrompt(agentKey, userInput) {
  const agent = AGENT_META[agentKey];
  if (!agent) return null;

  const ctx = getBrainContext();

  const contextStr = [
    `NEUROGRID CITY STATUS:`,
    `- Brain: ${ctx.status}`,
    `- Registered tools: ${ctx.toolCount}`,
    `- Domains: ${Object.entries(ctx.domains).map(([k, v]) => `${k}:${v}`).join(', ')}`,
    `- Current focus: ${ctx.focus || 'none set'}`,
    ctx.tools.length > 0 ? `- Available tools: ${ctx.tools.slice(0, 10).map(t => `${t.name}(${t.use_count || 0}x)`).join(', ')}` : '',
    `- Active agents: 7 (Manager, Creative, Marketing, A&R, Business, PR, Analytics)`,
  ].filter(Boolean).join('\n');

  return {
    system: `${agent.system}\n\n${contextStr}`,
    messages: [
      { role: 'user', content: userInput },
    ],
  };
}

function getAllAgentStatus() {
  const ctx = getBrainContext();
  const agents = Object.values(AGENT_META).map(a => ({
    ...a,
    system: undefined,
    brainStatus: ctx.status,
    toolCount: ctx.toolCount,
  }));

  return {
    agents,
    context: ctx,
    count: agents.length,
  };
}

module.exports = {
  AGENT_META,
  getBrainContext,
  buildAgentPrompt,
  getAllAgentStatus,
};

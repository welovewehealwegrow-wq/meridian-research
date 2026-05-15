const { getBrainContext, AGENT_META } = require('./agents.js');

function generateSuggestions(agentKey, count = 3) {
  const ctx = getBrainContext();

  switch (agentKey) {
    case 'manager':
      return generateManagerSuggestions(ctx, count);
    case 'creative':
      return generateCreativeSuggestions(ctx, count);
    case 'marketing':
      return generateMarketingSuggestions(ctx, count);
    case 'ar':
      return generateARSuggestions(ctx, count);
    case 'business':
      return generateBusinessSuggestions(ctx, count);
    case 'pr':
      return generatePRSuggestions(ctx, count);
    case 'analytics':
      return generateAnalyticsSuggestions(ctx, count);
    default:
      return [{ text: `Agent ${agentKey} ready. No suggestions available.`, priority: 'low', action: null }];
  }
}

function generateManagerSuggestions(ctx, count) {
  const suggestions = [];
  const { toolCount, domains, focus } = ctx;

  if (toolCount === 0) {
    suggestions.push({
      text: 'No tools registered in the brain. Start by saving your first tool via execute_tool.',
      priority: 'high',
      action: 'execute_tool',
    });
  }

  if (!focus || focus === null) {
    suggestions.push({
      text: 'No current focus set. Define what you\'re working on to align the agents.',
      priority: 'high',
      action: 'set_focus',
    });
  }

  suggestions.push({
    text: `${toolCount} tools available across ${Object.keys(domains).length} domains. Consider reviewing unused tools for cleanup.`,
    priority: 'medium',
    action: 'review_tools',
  });

  return suggestions.slice(0, count);
}

function generateCreativeSuggestions(ctx, count) {
  const suggestions = [];

  suggestions.push({
    text: 'The neural core visual could be enhanced with particle trails. Add a trail renderer to the orbitting particles.',
    priority: 'medium',
    action: 'creative_enhance',
  });

  suggestions.push({
    text: 'Agent holograms could pulse brighter when their associated tool is used. Wire use_count to emissive intensity.',
    priority: 'medium',
    action: 'creative_enhance',
  });

  suggestions.push({
    text: 'Add a custom neon shader for the district labels — make them scroll like cyberpunk news tickers.',
    priority: 'low',
    action: 'creative_enhance',
  });

  return suggestions.slice(0, count);
}

function generateMarketingSuggestions(ctx, count) {
  return [
    {
      text: `NEUROGRID has ${ctx.toolCount} tools — create a public "tool showcase" page.`,
      priority: 'medium',
      action: 'create_page',
    },
    {
      text: 'Share a devlog GIF of the neural core on social. The visual is the hook.',
      priority: 'medium',
      action: 'social_post',
    },
    {
      text: 'Draft a "What is NEUROGRID?" README section explaining the mesh vision.',
      priority: 'low',
      action: 'write_doc',
    },
  ].slice(0, count);
}

function generateARSuggestions(ctx, count) {
  return [
    {
      text: `${ctx.toolCount} tools registered. Review each for contribution potential — which could be open-sourced?`,
      priority: 'medium',
      action: 'review_contributions',
    },
    {
      text: 'Create a standardized agent config template so external devs can build their own city agents.',
      priority: 'high',
      action: 'create_template',
    },
    {
      text: 'Look for unused tool slots — categories with 0 tools need attention.',
      priority: 'low',
      action: 'scout_tools',
    },
  ].slice(0, count);
}

function generateBusinessSuggestions(ctx, count) {
  return [
    {
      text: `Audit tool usage patterns — ${ctx.toolCount} tools, check which are never used and archive them.`,
      priority: 'high',
      action: 'audit_tools',
    },
    {
      text: 'Set up rate limiting on the brain bridge to prevent overload from the 3D city polling.',
      priority: 'medium',
      action: 'setup_limits',
    },
    {
      text: 'Cache brain status responses to reduce database reads.',
      priority: 'low',
      action: 'optimize_cache',
    },
  ].slice(0, count);
}

function generatePRSuggestions(ctx, count) {
  return [
    {
      text: 'Write an architecture overview documenting how the brain bridge connects the 3D city to MCP-HUB.',
      priority: 'high',
      action: 'write_doc',
    },
    {
      text: 'Create a changelog that reads like a cyberpunk novel — make updates exciting.',
      priority: 'medium',
      action: 'write_doc',
    },
    {
      text: 'Document the 7 agent roles and their personalities as "NEUROGRID City Council Members."',
      priority: 'medium',
      action: 'write_doc',
    },
  ].slice(0, count);
}

function generateAnalyticsSuggestions(ctx, count) {
  const totalDomainItems = Object.values(ctx.domains).reduce((a, b) => a + b, 0);
  return [
    {
      text: `Brain health: ${ctx.toolCount} tools, ${totalDomainItems} total domain items. Trending ${ctx.toolCount > 0 ? 'up' : 'flat'}.`,
      priority: 'medium',
      action: 'view_insights',
    },
    {
      text: 'Track which agents get the most interactions. Wire city agent movement speed to usage stats.',
      priority: 'medium',
      action: 'add_tracking',
    },
    {
      text: 'Set up a weekly brain summary report showing tool creation, usage trends, and agent activity.',
      priority: 'low',
      action: 'setup_report',
    },
  ].slice(0, count);
}

function getAllSuggestions(count = 2) {
  const agents = Object.keys(AGENT_META);
  const all = {};
  for (const a of agents) {
    all[a] = generateSuggestions(a, count);
  }
  return all;
}

module.exports = {
  generateSuggestions,
  getAllSuggestions,
};

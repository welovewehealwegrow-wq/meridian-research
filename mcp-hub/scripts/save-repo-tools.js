"use strict";
const r = require("../electron/registry.js");

r.addProtocol({
  name: "github-repo-setup",
  description: "How to properly configure a public GitHub repository for MCP-HUB or similar open-source projects.",
  steps: [
    { step: 1, action: "Create repo: gh repo create <name> --public --source=. --remote=origin --push" },
    { step: 2, action: "Add README.md: project description, quick start, architecture, configuration, license" },
    { step: 3, action: "Add LICENSE: MIT for open-source tools (copy standard MIT template)" },
    { step: 4, action: "Add .gitignore: node_modules/, dist/, data/, *.db, *.log" },
    { step: 5, action: "Add .mcp.json for MCP auto-discovery by LLM clients" },
    { step: 6, action: "Set branch protection on master: require PRs, require status checks" },
    { step: 7, action: "Add GitHub Actions CI: npm install + electron-rebuild + test on push" },
    { step: 8, action: "Create GitHub Pages or release workflow for packaged builds" }
  ],
  required_tools: ["gh", "git", "npm"],
  tags: "github,repository,setup,configuration"
});

r.addDecision({
  title: "Branch topology: public master + local personal",
  context: "MCP-HUB code is public but each user's brain data (decisions, tools, protocols) is private.",
  decision: "Master branch is public and code-only (brain data in .gitignore). A local 'personal' branch tracks brain JSON files for backup and restore. The personal branch is never pushed to the remote.",
  consequences: "Public repo stays clean. Brain data is version-controlled locally. Anyone can clone master and run the app.",
  status: "active",
  confidence: 9,
  tags: "architecture,github,branching,privacy"
});

console.log("Protocol and decision saved");
const bs = r.getBrainStatus();
console.log("Counts:", JSON.stringify(bs.domain_counts));

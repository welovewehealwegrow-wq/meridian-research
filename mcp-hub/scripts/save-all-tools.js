"use strict";
const r = require("../electron/registry.js");

const tools = [
  {
    name: "electron-exec-brain",
    description: "Run any MCP-HUB brain operation through Electron's Node.js, sharing the same native module as the running Vaultmap.",
    category: "scripts",
    type: "script",
    tags: "electron,exec,native-module,brain",
    content: `# Run a brain script through Electron (no native module swap needed)
cd mcp-hub
npx electron . --no-sandbox --exec scripts/<script>.js

# Example: save a decision
npx electron . --no-sandbox --exec - <<< '
const r = require("./electron/registry.js");
r.addDecision({ title: "Example", decision: "Yes", context: "Testing" });
'

# For persistent operations, use systemd-run to prevent bash timeout killing:
systemd-run --user --scope -E DISPLAY=:1 \\
  /path/to/electron /path/to/mcp-hub --no-sandbox --exec scripts/<script>.js`
  },
  {
    name: "github-repo-create",
    description: "Create a public GitHub repo, push local code, and set up master/personal branch topology.",
    category: "scripts",
    type: "script",
    tags: "github,repository,setup,git",
    content: `# Create and push a public GitHub repo from local project
gh repo create <repo-name> --public --source=. --remote=origin --push

# Verify
gh repo view <owner>/<repo-name>

# Set up personal branch (local only, tracks brain JSON data)
git checkout -b personal
# Remove data/ from inner .gitignore
git add -A
git commit -m "Personal brain data"
git checkout master

# Update with future changes
git checkout personal
git rebase master
git checkout master`
  },
  {
    name: "mcp-hub-brain-protocol-check",
    description: "Execute the MCP-HUB brain protocol: check status, current focus, and recent memory at session start.",
    category: "mcp",
    type: "snippet",
    tags: "protocol,brain,session-start,AGENTS",
    content: `## MCP-HUB Brain Protocol (Session Start)
1. Call get_brain_status → understand domain counts and health
2. Call get_current_focus → see what the user was working on
3. Call find_memory with the project/task keywords

## Before Building
1. Call find_toolset or find_memory with task keywords
2. If a match exists → use it, do not rebuild
3. If no match → build it, then save it

## After Success
1. Call execute_tool to save the completed artifact
2. Call capture_memory for raw notes
3. Call save_devlog_entry at session end`
  },
  {
    name: "landing-page-scaffold",
    description: "Minimal HTML landing page with dark theme, grid background, and glitch-style typography.",
    category: "web",
    type: "scaffold",
    tags: "html,landing,scaffold,dark-theme",
    content: `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{{title}}</title>
<style>
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:100%;height:100%;background:#020304;color:rgba(200,230,255,0.85);font-family:system-ui,-apple-system,sans-serif;display:grid;place-items:center}
main{text-align:center;padding:2rem}
h1{font-size:clamp(2rem,6vw,4rem);letter-spacing:-0.02em;font-weight:600;color:rgba(200,255,0,0.9);margin-bottom:0.5rem}
p{font-size:1.125rem;line-height:1.7;color:rgba(160,200,255,0.6);max-width:540px}
a{color:rgba(200,255,0,0.7);text-decoration:none;border-bottom:1px solid rgba(200,255,0,0.2)}
a:hover{color:rgba(200,255,0,1)}
.sec{margin-top:3rem;display:flex;gap:1rem;flex-wrap:wrap;justify-content:center}
</style>
</head>
<body>
<main>
<h1>{{title}}</h1>
<p>{{subtitle}}</p>
<div class="sec">
<a href="{{link_url}}">{{link_text}}</a>
</div>
</main>
</body>
</html>`,
    params: JSON.stringify({
      title: "Page title",
      subtitle: "Page subtitle text",
      link_url: "https://example.com",
      link_text: "Get started"
    })
  },
  {
    name: "save-brain-decision",
    description: "Quick script to save an architecture decision to the MCP-HUB brain via --exec.",
    category: "scripts",
    type: "script",
    tags: "brain,decision,cli,architecture",
    content: `#!/usr/bin/env node
"use strict";
const r = require("./electron/registry.js");
const [,, title, decision, context] = process.argv;
if (!title || !decision) {
  console.error("Usage: node scripts/save-brain-decision.js <title> <decision> [context]");
  process.exit(1);
}
r.addDecision({
  title,
  decision,
  context: context || "",
  status: "active",
  confidence: 7,
  tags: "cli-saved"
});
console.log("Decision saved:", title);

// Run via Electron:
// npx electron . --no-sandbox --exec scripts/save-brain-decision.js "My Title" "My Decision" "Context here"`
  }
];

tools.forEach(t => {
  try {
    r.addTool(t);
    console.log("  ✓", t.name);
  } catch(e) {
    console.log("  ✗", t.name, "-", e.message);
  }
});

const bs = r.getBrainStatus();
console.log("\nTools saved:", bs.domain_counts.tools);

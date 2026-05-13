"use strict";
const r = require("../electron/registry.js");

const decisions = [
  {
    title: "Auto-configure brain folder on first launch, changeable via UI",
    context: "First-run brain setup dialog interrupts the user every time until they choose. The default brain folder (data/brain inside the project) works for almost everyone. Users who need a custom location can change it via a settings panel.",
    decision: "On first launch, auto-call useDefaultBrain() without showing the setup dialog. The brain-setup HTML remains in the DOM but is only shown when the user explicitly requests it via a settings action.",
    consequences: "Zero-friction onboarding. Power users can still customize. No more 'first run' dialog annoyance.",
    status: "active",
    confidence: 9,
    tags: "architecture,ux,onboarding,brain-folder"
  },
  {
    title: "AGENTS.md enforces per-message brain check, not per-session",
    context: "The original protocol only checked the brain at session start, before building, and after success. This meant the LLM could go multiple messages without consulting the brain, recreating work that already existed.",
    decision: "AGENTS.md now requires find_memory on EVERY message before responding. If context is found, reference it. If user confirms something works, save it on that same message.",
    consequences: "LLM always works with brain context. No more rebuilding existing tools. Faster, more informed responses.",
    status: "active",
    confidence: 10,
    tags: "architecture,protocol,llm-contract,agents"
  },
  {
    title: "systemd-run for persistent headless processes",
    context: "The bash tool kills child processes on timeout, making Electron GUI processes unreliable in headless environments. The MCP server died repeatedly.",
    decision: "Use systemd-run --user --scope for persistent processes that must survive bash timeouts. For the MCP server, use a shell daemon wrapper (mcp-server-daemon.sh).",
    consequences: "Processes survive bash tool timeouts. MCP server stays available. Vaultmap can be launched separately on desktop.",
    status: "active",
    confidence: 7,
    tags: "architecture,deployment,process-management"
  },
  {
    title: "Domain-specific info panels in Vaultmap, not generic",
    context: "Each domain (DECISIONS, PROTOCOLS, DEVLOG, etc.) has different fields. A generic info panel showing just name/description/stability was useless for inspecting records.",
    decision: "Node info panel renders different fields based on domain type. Decisions show context/decision/consequences/confidence. Protocols show steps/tools. Devlog shows date/details/session. Tools show content/category/type/use_count.",
    consequences: "Clicking a node shows useful record details instantly. No need to open JSON files for inspection.",
    status: "active",
    confidence: 9,
    tags: "architecture,vaultmap,ux,domains"
  },
  {
    title: "Health panel auto-hides when brain is empty",
    context: "A health panel showing all zeros on a fresh blank brain is noise, not signal. It makes the app feel busy when it should feel clean.",
    decision: "Health panel displays:none when all 7 domain counts are 0. It appears automatically as soon as the first record is saved.",
    consequences: "Clean first-launch experience. Health panel appears naturally as the brain grows.",
    status: "active",
    confidence: 8,
    tags: "architecture,vaultmap,ux,blank-canvas"
  },
  {
    title: "Repo private during stabilization, public after MCP connection is reliable",
    context: "The MCP server keeps dying in headless environments due to process management issues. A public repo with broken MCP connectivity creates a bad first impression for early testers.",
    decision: "Repo is private while the MCP uptime issue is being resolved. Once the daemon reliably keeps the MCP server alive through bash tool cycles, the repo goes public again.",
    consequences: "Early adopters don't hit a broken first experience. Development can proceed without public pressure.",
    status: "active",
    confidence: 8,
    tags: "operations,deployment,github"
  },
  {
    title: "Permanent branch topology: public master + local personal",
    context: "MCP-HUB code is public but each user's brain data (decisions, tools, protocols) is private.",
    decision: "Master branch is public and code-only (brain data in .gitignore). A local 'personal' branch tracks brain JSON files for backup and restore. The personal branch is never pushed to remote.",
    consequences: "Public repo stays clean. Brain data is version-controlled locally. Anyone can clone master and run the app.",
    status: "active",
    confidence: 10,
    tags: "architecture,github,branching,privacy"
  }
];

decisions.forEach(d => {
  try {
    r.addDecision(d);
    console.log("  ✓", d.title);
  } catch(e) {
    console.log("  ✗", d.title, "-", e.message);
  }
});

const bs = r.getBrainStatus();
console.log("\nTotal decisions:", bs.domain_counts.decisions);

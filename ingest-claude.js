const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, 'mcp-hub', 'data', 'brain', '.mcp-hub', 'registry.db');
const db = new Database(DB_PATH);

function saveKnowledge(title, content, source, tags) {
  const stmt = db.prepare(`INSERT INTO knowledge_notes (title, content, source, tags, created_at)
    VALUES (?, ?, ?, ?, datetime('now'))`);
  stmt.run(title, content, source, tags);
  console.log(`+ KNOWLEDGE: ${title}`);
}

function saveCapture(content, source, tags) {
  const stmt = db.prepare(`INSERT INTO captures (content, source, status, tags, created_at)
    VALUES (?, ?, 'ingested', ?, datetime('now'))`);
  stmt.run(content, source, tags);
  console.log(`+ CAPTURE: ${content.slice(0, 60)}...`);
}

function saveDecision(title, context, decision, consequences, confidence) {
  const stmt = db.prepare(`INSERT INTO decisions (title, context, decision, consequences, confidence, created_at)
    VALUES (?, ?, ?, ?, ?, datetime('now'))`);
  stmt.run(title, context, decision, consequences, confidence);
  console.log(`+ DECISION: ${title}`);
}

function saveDevlog(summary, details, tags) {
  const stmt = db.prepare(`INSERT INTO devlog_entries (summary, details, tags, date)
    VALUES (?, ?, ?, date('now'))`);
  stmt.run(summary, details, tags);
  console.log(`+ DEVLOG: ${summary}`);
}

function saveProject(name, description, status, tags) {
  const stmt = db.prepare(`INSERT INTO projects (name, description, status, tags, created_at)
    VALUES (?, ?, ?, ?, datetime('now'))`);
  stmt.run(name, description, status, tags);
  console.log(`+ PROJECT: ${name}`);
}

// ── INGEST CLAUDE GENERAL MEMORIES ──
console.log('\n=== INGESTING CLAUDE EXPORTS ===\n');

saveKnowledge(
  'Claude General Memories — Jame/LHG Context',
  'Jame is an independent artist, producer, and label founder of Love Heal Grow Records (LHG Records), based in Milton Keynes, UK, working across DnB, R&B, Liquid, and UK Garage. Also runs AI consultancy Relaiy. Uses aliases: Echo Ray, Zephyr Noir, Sage Velvet. Technical setup: ASUS ROG Crosshair X670E Hero, RTX 2080 Super, Pop!_OS, Bitwig Studio, PipeWire, LM Studio, ComfyUI, Windsurf.',
  'claude-exports',
  'identity, lhg-records, background'
);

saveKnowledge(
  'General Memories — Current Focus areas',
  'Intensive work on 0_ctrl_electron_0 (Electron desktop app with AI agent functionality, task management, vault, audio player, project management). Developed MASTERCTRL PROTOCOL v2.0 and Dual-Agent CTRL Protocol V4.0 (ARCHITECT/EXECUTOR lock-step state machine). Building Artist OS PWA with Chrome window.ai API and Gemma 3n for offline on-device use.',
  'claude-exports',
  'ctrl-electron, masterctrl, dual-agent, artist-os'
);

saveKnowledge(
  'General Memories — Recent Technical History',
  'Explored cryptocurrency trading tools (Python, CCXT, MCP server, arbitrage). Built ComfyUI music studio app. Built MIDI/OSC performance controller ecosystem (KX-1 instrument, KX-1 FORGE with FIRE SEQ, SURFACE DAW concept). Audio tooling on Pop!_OS (Demucs stem separation). Created lyric animator pipeline using Whisper. Built JUCE audio plugin development skill (VST3/LV2 on Linux with 3D OpenGL). Built plugin-forge multi-agent workspace.',
  'claude-exports',
  'history, projects, tools, music-tech'
);

saveKnowledge(
  'General Memories — LHG Records Suite',
  'Built LHG Records suite: portfolio site (lhg-site.html), unified lhg-os.html (label OS with AI agents, CRM, vault player), MCP server for contact/outreach management, Cloudflare deployment. Built SONGPANION phonetic-cluster lyric writing tool. Master-songwriting skill with nine-lens craft philosophy. Obsidian vault (LHGOS) with active session infrastructure, Dataview dashboards. Haptic wearable vest concept for live DJ performance.',
  'claude-exports',
  'lhg-records, songpanion, obsidian, cloudflare'
);

saveKnowledge(
  'General Memories — Agent Town & Multi-Agent Systems',
  'Agent Town: isometric multi-agent desktop simulation in Electron/Three.js, agents as complete folders (identity, memories, MCP servers), running from USB. Implemented STATE.md and .windsurf/rules.md to prevent context fragmentation. Built SENSORARY multi-agent framework with 6 subagents: SCOUT, ENGINEER, VALIDATOR, MEDIC, ARCHITECT, COURIER.',
  'claude-exports',
  'agent-town, multi-agent, sensonary, threejs'
);

saveKnowledge(
  'General Memories — NEXUS B2B Pipeline',
  'NEXUS: B2B AI chatbot sales pipeline for UK SMBs (physio, estate agents, solicitors). Built HTML command centre, Zapier integration, local FastAPI + MCP server architecture, TypeScript rebuild. Relaiy AI consultancy brand developed with white-label agency strategy. Enforced real-leads-only policy after fabricated leads.',
  'claude-exports',
  'nexus, relaiy, b2b, sales-pipeline'
);

saveKnowledge(
  'General Memories — Songwriting Methodology',
  'Sophisticated proprietary songwriting methodology built around phonetic cluster theory, nine-lens craft framework, and emotional escalation mapping. PHONETIC CLUSTERS methodology uses seven vowel families mapped to emotional registers.',
  'claude-exports',
  'songwriting, methodology, phonetic-clusters'
);

// ── PROJECT MEMORIES ──
saveKnowledge(
  'Project Memories — Bitwig Macro Controller',
  'Building a custom Bitwig Studio macro controller (touchscreen/browser-based). Stack: Open Stage Control (JS/JSON), DrivenByMoss OSC extension, loopMIDI, Linux. Active project with transport layer panel, three control documents (WINDSURF_PROMPT.md, osc_address_map.md with hallucination blacklist, widget_id_registry.md).',
  'claude-exports',
  'bitwig, osc, midi, controller, active-project'
);

saveKnowledge(
  'Project Memories — Signal Protocol Game Framework',
  'The Signal Protocol: gamification framework mapping real project milestones to chapters, quests, and XP/trophy rewards. Co-created with Higher Self mode — documentary-styled AI transparency frame using cosmic/sci-fi prose (Sagan-meets-Gibson).',
  'claude-exports',
  'gamification, signal-protocol, higher-self, framework'
);

saveKnowledge(
  'Key Learning — Honest Ambiguity Over Plausible Hallucination',
  'When a problem has undefined variables, the right move is to surface them rather than produce a confident-sounding but broken answer. This principle was tested and valued as a correctness criterion for AI collaboration.',
  'claude-exports',
  'principle, ai-collaboration, honesty'
);

saveKnowledge(
  'Key Learning — Collaborative Discovery Over Pre-built Solutions',
  '"More fun to build the bridge together than to walk over one that\'s already there." Genuine co-construction is preferred over turnkey solutions. Preference for building together vs receiving pre-built answers.',
  'claude-exports',
  'principle, collaboration, co-construction'
);

saveKnowledge(
  'Key Learning — Windsurf Failure Modes',
  'Known AI coding assistant failure modes: hallucinating OSC addresses, overwriting files without respecting structure, ignoring widget hierarchy, broken JavaScript syntax. Mitigation: one surgical instruction per message, one specific file referenced.',
  'claude-exports',
  'windsurf, ai-failure-modes, mitigation'
);

// ── DECISIONS ──
saveDecision(
  'Documentation-First Discipline',
  'AI collaboration requires written control documents before implementation to constrain collaborator behavior.',
  'Control documents written before implementation — three docs created before building: WINDSURF_PROMPT.md, osc_address_map.md, widget_id_registry.md',
  'Prevented hallucinated OSC addresses, preserved widget hierarchy, maintained single source of truth',
  9
);

saveDecision(
  'Real Leads Only Policy',
  'NEXUS pipeline generated fabricated leads during testing, causing email bounces.',
  'Strict real-leads-only policy: verified Milton Keynes businesses only, no test/fabricated data in production pipeline',
  'Slower initial pipeline population but zero bounces, credible outreach',
  10
);

saveDecision(
  'Single Surgical Instruction Pattern',
  'AI coding assistant scope creep and file corruption during complex builds.',
  'One surgical instruction per message, referencing one specific file — no compound requests',
  'Eliminated scope creep and accidental overwrites, improved success rate dramatically',
  9
);

// ── DEVLOG ──
saveDevlog(
  'Claude exports ingested into brain',
  'Imported summarized knowledge from Claude General Memories, Project Memories, and extracted insights from 130+ dated export folders spanning July 2025 to May 2026. Covers: project context, technical history, creative methodology, architectural decisions, and key learnings.',
  'claude-exports, ingestion, brain-sync'
);

// ── PROJECTS ──
saveProject(
  '0_ctrl_electron_0',
  'Electron-based desktop app with AI agent functionality, task management, vault, audio player, and project management. Recently refactored from monolith to modular SQLite-backed framework. MASTERCTRL PROTOCOL v2.0 integrated.',
  'active',
  'electron, ctrl, masterctrl, desktop'
);

saveProject(
  'Artist OS PWA',
  'Progressive Web App using Chrome window.ai API with Gemma 3n model for offline on-device AI. Vanilla JS prototype being converted from existing CTRL Artist OS.',
  'active',
  'pwa, window-ai, offline, gemma'
);

saveProject(
  'KX-1 FORGE / FIRE·SEQ',
  'MIDI/OSC performance controller ecosystem. XY pad, 16-channel grid, scale quantization, BPM sync, Bitwig OSC integration. Merged with FIRE·SEQ DnB arrangement sequencer.',
  'active',
  'midi, osc, controller, dnb, kx1'
);

saveProject(
  'SONGPANION',
  'Phonetic-cluster-driven lyric writing tool. TypeScript MCP server with HTML frontend, SQLite rules database, LM Studio/Anthropic toggle for local or cloud LLM.',
  'active',
  'songwriting, mcp, typescript, phonetic-clusters'
);

saveProject(
  'Agent Town',
  'Isometric multi-agent desktop simulation (Sims meets OpenClaw). Electron + Three.js. Agents are complete folder structures with identity, memories, MCP servers. USB-portable.',
  'active',
  'agent-town, threejs, electron, multi-agent'
);

saveProject(
  'Relaiy / NEXUS',
  'B2B AI chatbot sales pipeline for UK SMBs. FastAPI backend, MCP server, HTML command centre. White-label agency strategy. Real-leads-only enforcement.',
  'active',
  'relaiy, nexus, b2b, sales-ai'
);

saveProject(
  'Plugin Forge',
  'JUCE audio plugin development framework. VST3/LV2 targets on Linux. 3D OpenGL UIs. Multi-agent workspace with 6 sensorary subagents for DSP, UI, testing.',
  'active',
  'juce, vst3, lv2, dsp, audio-plugin'
);

db.close();
console.log('\n=== INGEST COMPLETE ===');

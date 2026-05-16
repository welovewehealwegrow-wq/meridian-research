#!/bin/bash
DB="mcp-hub/data/brain/.mcp-hub/registry.db"

insert_knowledge() {
  sqlite3 "$DB" "INSERT INTO knowledge_notes (title, content, source, tags, created_at) VALUES ('$1', '$2', 'claude-exports', '$3', datetime('now'));"
  echo "+ KNOWLEDGE: $1"
}

insert_capture() {
  sqlite3 "$DB" "INSERT INTO captures (content, source, status, tags, created_at) VALUES ('$1', 'claude-exports', 'ingested', '$2', datetime('now'));"
  echo "+ CAPTURE: ${1:0:50}..."
}

insert_decision() {
  sqlite3 "$DB" "INSERT INTO decisions (title, context, decision, consequences, confidence, created_at) VALUES ('$1', '$2', '$3', '$4', $5, datetime('now'));"
  echo "+ DECISION: $1"
}

insert_devlog() {
  sqlite3 "$DB" "INSERT INTO devlog_entries (summary, details, tags, date) VALUES ('$1', '$2', '$3', date('now'));"
  echo "+ DEVLOG: $1"
}

insert_project() {
  sqlite3 "$DB" "INSERT INTO projects (name, description, status, tags, created_at) VALUES ('$1', '$2', '$3', '$4', datetime('now'));"
  echo "+ PROJECT: $1"
}

echo "=== INGESTING CLAUDE EXPORTS ===
"

# ESCAPE SINGLE QUOTES FOR SQLITE
E() { echo "$1" | sed "s/'/''/g"; }

# ── KNOWLEDGE ──
insert_knowledge "$(E "Claude General Context")" "$(E "Jame is an independent artist, producer, and label founder of Love Heal Grow Records (LHG Records), based in Milton Keynes, UK. Works across DnB, R&B, Liquid, UK Garage. Runs AI consultancy Relaiy. Aliases: Echo Ray, Zephyr Noir, Sage Velvet. Setup: ASUS ROG Crosshair X670E Hero, RTX 2080 Super, Pop!_OS, Bitwig, PipeWire, LM Studio, ComfyUI, Windsurf.")" "$(E "identity, lhg-records, background")"

insert_knowledge "$(E "Current Focus — CTRL Electron + Dual-Agent Protocol")" "$(E "Intensive work on 0_ctrl_electron_0 (Electron desktop app with AI agents, task management, vault, audio player). MASTERCTRL PROTOCOL v2.0 and Dual-Agent CTRL Protocol V4.0 (ARCHITECT/EXECUTOR lock-step state machine). Artist OS PWA with Chrome window.ai + Gemma 3n for offline AI.")" "$(E "ctrl, masterctrl, dual-agent, artist-os")"

insert_knowledge "$(E "Technical History — Music + AI Tools")" "$(E "Explored crypto trading tools (CCXT, MCP, arbitrage). ComfyUI music studio. MIDI/OSC controller ecosystem (KX-1, KX-1 FORGE, FIRE SEQ, SURFACE). Audio tooling (Demucs, Whisper lyric animator). JUCE plugin dev (VST3/LV2 Linux). Plugin-forge multi-agent workspace.")" "$(E "history, projects, music-tech, tools")"

insert_knowledge "$(E "LHG Records Suite")" "$(E "Built portfolio site, lhg-os label OS (AI agents, CRM, vault player), MCP outreach server, Cloudflare deployment. SONGPANION phonetic-cluster lyric tool. Obsidian vault with Templater/Dataview. Haptic wearable vest concept for DJ performance.")" "$(E "lhg-records, songpanion, obsidian, cloudflare")"

insert_knowledge "$(E "Agent Town — Multi-Agent Desktop Sim")" "$(E "Isometric multi-agent simulation in Electron/Three.js. Agents as complete folders (identity, memories, MCP servers). USB-portable. STATE.md and .windsurf/rules.md prevent context fragmentation. SENSORARY framework: SCOUT, ENGINEER, VALIDATOR, MEDIC, ARCHITECT, COURIER.")" "$(E "agent-town, multi-agent, sensonary, threejs")"

insert_knowledge "$(E "NEXUS B2B Pipeline + Relaiy")" "$(E "B2B AI chatbot sales pipeline for UK SMBs. HTML command centre, Zapier, FastAPI + MCP. TypeScript rebuild. Relaiy consultancy with white-label strategy. Real-leads-only enforcement after fabricated lead issue.")" "$(E "nexus, relaiy, b2b, sales-pipeline")"

insert_knowledge "$(E "Songwriting Methodology — Phonetic Clusters")" "$(E "Sophisticated proprietary methodology: seven phonetic vowel families mapped to emotional registers, nine-lens craft framework, emotional escalation mapping. Developed as compositional tool where sonic instinct comes first.")" "$(E "songwriting, methodology, phonetic-clusters, craft")"

insert_knowledge "$(E "Key Principle — Honest Ambiguity")" "$(E "When a problem has undefined variables, surface them rather than produce a confident-sounding but broken answer. Tested and valued as a correctness criterion for AI collaboration.")" "$(E "principle, ai-collaboration, honesty")"

insert_knowledge "$(E "Key Principle — Collaborative Co-Construction")" "$(E "More fun to build the bridge together than to walk over one that's already there. Genuine co-construction preferred over turnkey solutions.")" "$(E "principle, collaboration, co-construction")"

insert_knowledge "$(E "Windsurf AI Failure Modes")" "$(E "Known failure modes: hallucinating OSC addresses, overwriting files without respecting structure, ignoring widget hierarchy. Mitigation: one surgical instruction per message, one specific file.")" "$(E "windsurf, ai-failure-modes, mitigation")"

# ── DECISIONS ──
insert_decision "$(E "Documentation-First Discipline")" "$(E "AI collaboration requires written control documents before implementation to constrain collaborator behavior.")" "$(E "Control documents written before implementation — three docs created before building.")" "$(E "Prevented hallucinated OSC addresses, preserved widget hierarchy, single source of truth.")" 9

insert_decision "$(E "Real Leads Only Policy")" "$(E "NEXUS pipeline fabricated leads causing bounces.")" "$(E "Strict real-leads-only: verified Milton Keynes businesses only.")" "$(E "Slower initial population but zero bounces, credible outreach.")" 10

insert_decision "$(E "Single Surgical Instruction Pattern")" "$(E "AI scope creep during complex builds.")" "$(E "One instruction per message, one file at a time.")" "$(E "Eliminated scope creep and accidental overwrites.")" 9

# ── DEVLOG ──
insert_devlog "$(E "Claude exports ingested into brain")" "$(E "Imported summarized knowledge from Claude export vault on Windows (lhg). 130+ dated folders spanning Jul 2025 - May 2026. Covers: project context, technical history, creative work, decisions, and learnings.")" "$(E "claude-exports, ingestion, brain-sync")"

# ── PROJECTS ──
insert_project "$(E "0_ctrl_electron_0")" "$(E "Electron desktop app with AI agents, task management, vault, audio player, project management. Recently refactored from monolith to modular SQLite-backed. MASTERCTRL v2.0.")" "$(E "active")" "$(E "electron, ctrl, masterctrl")"

insert_project "$(E "Artist OS PWA")" "$(E "PWA using Chrome window.ai + Gemma 3n for offline AI. Converting existing CTRL Artist OS prototype.")" "$(E "active")" "$(E "pwa, window-ai, offline")"

insert_project "$(E "KX-1 FORGE / FIRE SEQ")" "$(E "MIDI/OSC performance controller. XY pad, 16-channel grid, scale quantization, BPM sync, Bitwig OSC. Merged DnB sequencer.")" "$(E "active")" "$(E "midi, osc, controller, dnb, kx1")"

insert_project "$(E "SONGPANION")" "$(E "Phonetic-cluster lyric writing tool. TypeScript MCP server, HTML frontend, SQLite rules DB, LM Studio toggle.")" "$(E "active")" "$(E "songwriting, mcp, typescript, phonetic-clusters")"

insert_project "$(E "Agent Town")" "$(E "Isometric multi-agent desktop sim (Sims meets Agents). Electron + Three.js. Agents as folders with identity, memories, MCPs.")" "$(E "active")" "$(E "agent-town, threejs, electron, multi-agent")"

insert_project "$(E "Relaiy / NEXUS")" "$(E "B2B AI chatbot sales pipeline. FastAPI, MCP server, HTML command centre. White-label strategy.")" "$(E "active")" "$(E "relaiy, nexus, b2b, sales-ai")"

insert_project "$(E "Plugin Forge")" "$(E "JUCE audio plugin framework. VST3/LV2 Linux. 3D OpenGL UIs. Multi-agent DSP workspace.")" "$(E "active")" "$(E "juce, vst3, lv2, dsp, audio-plugin")"

echo "
=== INGEST COMPLETE ==="

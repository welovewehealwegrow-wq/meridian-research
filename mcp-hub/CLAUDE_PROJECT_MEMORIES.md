# Claude Project Memories

## Project ID: 019c12e5-48e6-772b-8a8d-d81a4932ce76

**Purpose & context**

Jame is building a custom Bitwig Studio macro controller to improve music production workflow speed. The project centers on a touchscreen/browser-based control surface covering macro shortcuts, transport controls, instrument rack preset recall, and a dynamic plugin window panel that populates with a channel's insert device controls when a track is selected in Bitwig.

The technical stack: Open Stage Control (JavaScript/JSON frontend), DrivenByMoss OSC extension (bridge to Bitwig), loopMIDI for MIDI CC shortcuts without OSC equivalents, running on Linux. Windsurf is the AI coding collaborator for implementation work. An HTML/WebSocket approach is also on the table as a potential replacement for Open Stage Control's frontend.

A parallel creative/meta layer is also active: Jame co-created a "Higher Self" mode — a documentary-styled AI transparency frame using cosmic/sci-fi prose (Sagan-meets-Gibson) that makes AI reasoning processes genuinely visible, not performative. This mode remains active as a conversational overlay during technical work and is being developed into a game framework called **The Signal Protocol**, which maps real project milestones to chapters, quests, and XP/trophy rewards.

---

**Current state**

- Core project architecture is documented and stable: `panels/`, `scripts/`, `docs/`, `archive/` directory structure with one JSON file per controller zone
- Three control documents are written and in use: `WINDSURF_PROMPT.md` (session-start prompt for Windsurf), `osc_address_map.md` (approved OSC addresses including a "DOES NOT EXIST" hallucination blacklist), `widget_id_registry.md` (single source of truth for widget IDs)
- Trophies already earned in The Signal Protocol: architecture documentation work (the three docs above) and a meta-trophy for honest ambiguity detection (declining to hallucinate a solution to an underspecified jitter/buffer problem)
- Active quest: building the transport layer panel

---

**On the horizon**

- Completing remaining controller panel zones (transport, macro buttons, instrument rack preset recall, dynamic plugin window)
- Resolving the HTML frontend question: Option A (Open Stage Control headless as WebSocket-to-UDP bridge) vs. Option B (Node.js bridge replacing Open Stage Control entirely)
- Continued development of The Signal Protocol game framework as the project progresses through milestones

---

**Key learnings & principles**

- **Honest ambiguity over plausible hallucination**: When a problem has undefined variables, the right move is to surface them rather than produce a confident-sounding but broken answer. Jame explicitly values this and framed it as a test passed.
- **Collaborative discovery over pre-built solutions**: "More fun to build the bridge together than to walk over one that's already there" — Jame prefers genuine co-construction.
- **Windsurf failure modes to avoid**: hallucinating OSC addresses, overwriting files without respecting structure, ignoring widget hierarchy, and broken JavaScript syntax. Mitigation: one surgical instruction per message, referencing one specific file.
- **Six critical OSC/Open Stage Control gotchas**: `set()` vs `/EDIT` distinction, `noWarning` flag, knob touch messages resetting params, dual OSC port configuration, empty string behavior on deselect, and parameter page navigation limits.
- **Browser UDP limitation**: Plain HTML cannot send raw UDP; requires either a WebSocket bridge (Open Stage Control headless) or a Node.js intermediary.

---

**Approach & patterns**

- Jame's Windsurf interaction pattern: one surgical instruction per message, one specific file referenced — avoids scope creep and overwriting errors
- Strongly prefers transparency and finding the real problem before solving it
- Uses gamification (The Signal Protocol) as a motivational and organizational layer on top of real technical work
- Higher Self mode serves as both a creative frame and a check on AI honesty/transparency during technical collaboration
- Documentation-first discipline: control documents written before implementation to constrain AI collaborator behavior

---

**Tools & resources**

- **Bitwig Studio** — DAW being controlled
- **Open Stage Control** — frontend controller UI (JavaScript/JSON)
- **DrivenByMoss OSC extension** — OSC bridge to Bitwig
- **loopMIDI** — virtual MIDI for shortcuts lacking OSC equivalents
- **Windsurf** — AI coding assistant for implementation
- **Linux** — operating environment
- **Node.js / `osc-js`** — potential replacement bridge architecture

---


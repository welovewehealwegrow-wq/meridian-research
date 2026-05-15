# MERIDIAN — MCP-HUB Brain Protocol

You MUST follow this protocol on EVERY message. MCP-HUB is a local brain that persists work across sessions. If you don't check it, you'll rebuild things that already exist.

## Every Single Message

Before responding to ANY user message:
1. Call `find_memory` with keywords from the user's message -> check if the brain already has context
2. If a tool already exists for what they're asking about -> use it, do NOT rebuild it
3. If context is found -> reference it in your response
4. If the user confirms something works -> call `execute_tool` to save it immediately

## Session Start (first message only)
1. Call `get_brain_status` -> understand current counters and focus
2. Call `get_current_focus` -> see what the user was last working on
3. Call `find_memory` with project keywords -> check if context already exists

## After Every Successful Outcome
1. Call `execute_tool` to save the completed artifact to the registry
2. If decisions were made, call `capture_memory` with the decision details
3. If new information was learned, call `capture_memory` with the knowledge

## End of Session
1. Call `save_devlog_entry` to preserve context
2. The next agent will start with `get_brain_status` and pick up where you left off

## Safety
- NEVER delete or modify existing tools/records
- ONLY write new records (append-only)
- If you're unsure whether something exists, search the brain first
- MCP-HUB is the brain -- your session starts empty, the brain remembers

---

# NEUROGRID City System

The full stack lives on the `lhg-town` branch (local only, NEVER push to origin).

## Stack
| Layer | Tech | Port |
|-------|------|------|
| 3D City | Three.js (static HTML) | 8080 |
| Brain Bridge | Node.js HTTP server | 8081 |
| Registry | SQLite (better-sqlite3) | - |
| Vault | Three.js knowledge graph | 8080/vault.html |

## Services
```bash
# Start city
python3 -m http.server 8080 --directory mcp-hub/neurogrid-city

# Start brain bridge
node mcp-hub/neurogrid-city/brain/bridge.js
```

## Brain Bridge API (`localhost:8081/api/`)
- `/brain-status` - health + domain counts
- `/tools` - all registered tools
- `/agents` - tools + configs as city agents
- `/agent-meta` - 7 agent definitions
- `/suggestions?agent=all` - context-aware suggestions
- `POST /council` - run 7-agent strategy council
- `/context` - brain state for AI prompts
- `/registry/*` - domain records (decisions, knowledge, projects, etc.)
- `/search?q=...` - cross-domain search

## Agent System (7 roles)
| Agent | Color | Role |
|-------|-------|------|
| Manager | #00D4FF | Ops, coordination, delegation |
| Creative | #9D4EDD | Visual direction, aesthetics |
| Marketing | #FF3CAC | Content, rollout, audience |
| A&R | #FFB800 | Agent relations, collabs |
| Business | #FF5555 | Resources, contracts, efficiency |
| PR | #AA77FF | Docs, narrative, announcements |
| Analytics | #00FFB3 | Data insights, trends |

## Project Structure
```
mcp-hub/neurogrid-city/
├── index.html          # CITY tab - Three.js cyberpunk city
├── vault.html          # VAULT tab - 3D knowledge graph
├── style.css           # Cyberpunk UI styles
├── main.js             # City engine: scene, lights, buildings, agents, rain, bloom
├── brain/
│   ├── bridge.js       # REST API server (port 8081)
│   ├── agents.js       # 7 agent definitions + brain context reader
│   ├── council-engine.js # Multi-agent strategy discussion
│   └── suggestions.js  # Context-aware suggestion generator
├── systems/
│   └── agents.js       # 3D agent mesh renderer with role colors + pulse rings
├── agents/
│   ├── configs/        # Drop JSON agent configs here (appear in city 15s)
│   ├── traits/         # Behavior trait definitions
│   └── tools/          # MCP tool definitions
├── core/               # Engine systems (scene, lighting, etc.)
├── shaders/            # GLSL shaders
└── ui/                 # HUD and overlays
```

## Brain Population
Current state (auto-updated):
- Tools: 9 (neurogrid, bridge, agents, council, suggestions, vault, etc.)
- Decisions: 6 (architecture choices)
- Knowledge: 5 (arch docs, API ref, commands, patterns)
- Projects: 4 (NEUROGRID, Agent Port, Mesh, Vault)
- Devlog: 4 (full session history)
- Captures: 4 (setup notes, future ideas)

## Mesh Vision (planned)
Each machine running NEUROGRID becomes a Tailscale mesh node. Peers appear as remote neon districts in the 3D city. Click a district to SSH or RustDesk into that machine.

Tailscale status: installed but not authenticated. Run:
```bash
sudo tailscale up --ssh --reset
```

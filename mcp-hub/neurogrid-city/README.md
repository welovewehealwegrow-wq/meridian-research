# NEUROGRID // LOVEHEALGROW CITY

A living cyberpunk AI ecosystem rendered in Three.js with a real-time connection to MCP-HUB brain.

## Quick Start
```bash
# Start city
python3 -m http.server 8080 --directory .

# Start brain bridge (in another terminal)
node brain/bridge.js

# Open http://localhost:8080
```

## Tabs
- **CITY** - 3D cyberpunk city with neural core, AI agents, rain, bloom, time cycle
- **VAULT** - 3D knowledge graph of all brain domains (tools, decisions, knowledge, etc.)

## Brain Bridge
The city talks to MCP-HUB registry via `brain/bridge.js` on port 8081.
Full API at `/api/` endpoints documented in the brain knowledge records.

## Agent System
7 AI roles walk the city streets. Drop JSON configs into `agents/configs/` and they appear within 15s.

## Branch
All work on `lhg-town` branch — local only, never pushed to public GitHub.

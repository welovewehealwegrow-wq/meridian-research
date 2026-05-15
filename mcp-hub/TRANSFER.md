# NEUROGRID Transfer Directive

## Source
```
/home/lhgos/.local/share/opencode/worktree/ddda7e50c0e55ef441406935ec4f2ebae34279de/nimble-river/mcp-hub/neurogrid-city/
```

## Transfer Command

Run this from your terminal to copy everything to your home folder:

```bash
cp -r /home/lhgos/.local/share/opencode/worktree/ddda7e50c0e55ef441406935ec4f2ebae34279de/nimble-river/mcp-hub/neurogrid-city /home/lhgos/NEUROGRID
```

Or to your Desktop:

```bash
cp -r /home/lhgos/.local/share/opencode/worktree/ddda7e50c0e55ef441406935ec4f2ebae34279de/nimble-river/mcp-hub/neurogrid-city /home/lhgos/Desktop/NEUROGRID
```

## After Transfer — Start It

```bash
cd ~/NEUROGRID

# Terminal 1: Web server
python3 -m http.server 8080 --directory .

# Terminal 2: Brain bridge
node brain/bridge.js
```

Then open **http://localhost:8080** in your browser.

## What's Included

All 19 files — city, vault, brain bridge, agent system, peer discovery, and brain registry data:

```
neurogrid-city/
├── index.html          # CITY tab
├── vault.html          # VAULT tab
├── style.css
├── main.js
├── brain/
│   ├── bridge.js       # API server (port 8081)
│   ├── agents.js       # 7 AI agent definitions
│   ├── council-engine.js
│   └── suggestions.js
├── systems/
│   ├── agents.js       # 3D agent renderer
│   └── mesh-districts.js
├── peers/
│   └── discovery.js    # Tailscale mesh
├── agents/
│   ├── configs/        # Drop agent JSONs here
│   ├── traits/
│   └── tools/
├── core/
├── shaders/
└── ui/
```

## Ports Used
- **8080** — NEUROGRID city web UI
- **8081** — Brain bridge API

## Brain Data
The SQLite registry (brain data with all tools, decisions, knowledge) lives at:
```
/home/lhgos/.local/share/opencode/worktree/ddda7e50c0e55ef441406935ec4f2ebae34279de/nimble-river/mcp-hub/data/brain/
```

To also transfer the brain data:
```bash
cp -r /home/lhgos/.local/share/opencode/worktree/ddda7e50c0e55ef441406935ec4f2ebae34279de/nimble-river/mcp-hub/data /home/lhgos/NEUROGRID-brain-data
```

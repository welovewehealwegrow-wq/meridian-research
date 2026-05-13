# MCP-HUB Next-Level Roadmap Bible

Version 1.0 · Brain App Roadmap · 2026-05-13

## Reader And Outcome

This document is for future implementers of MCP-HUB: you, another agent, or an open-source contributor landing cold.

After reading it, they should be able to implement the next-level MCP-HUB product in the right order: a blank-canvas, cross-platform desktop brain that creates a user-owned vault folder, stores reusable MCP tools in SQLite and JSON, visualizes memory through Vaultmap, and exposes useful callable functions to any LLM.

## Product Thesis

Every coding session with an agent starts from zero. The user has already solved problems, built tools, made decisions, debugged packaging, and created workflows, but the next agent usually cannot access that history.

MCP-HUB fixes that by becoming a local-first executable brain:

- The user chooses where the brain lives.
- The app creates a clean vault structure.
- Every useful artifact can be saved once and called again.
- The LLM connects through MCP and retrieves prior work before rebuilding.
- Vaultmap shows the living structure of memory instead of a static dashboard.

The app must ship as a blank canvas. It must not assume the creator's personal vault, old project paths, or private naming conventions. Personal data belongs only in the user's chosen brain folder after install.

## Current State

MCP-HUB currently has a strong Phase 1 core:

- Electron desktop app.
- Single-file Vaultmap UI.
- SQLite registry.
- MCP stdio server.
- Packaged `--mcp` mode for LLM clients.
- Three core tools: `get_catalogue`, `find_toolset`, `execute_tool`.
- Portable database path in source and packaged builds.
- Basic Vaultmap regions: `CORE`, `NOW`, `INBOX`, `DEVLOG`, `PROJECTS`, `KNOWLEDGE`, `DECISIONS`, `PROTOCOLS`.

The important limitation: those eight Vaultmap regions are mostly visual right now. They are not yet fully integrated as first-class storage domains, folder structures, JSON exports, workflows, or MCP-callable memory surfaces.

## Are The Eight Domains Fully Integrated?

No. They are partially integrated.

| Domain | Current Integration | Missing Integration |
|---|---|---|
| `CORE` | Static Vaultmap region and default visual anchor. | Needs app constitution, user settings, brain identity, install manifest, and system health. |
| `NOW` | Static visual node for current focus. | Needs current task state, active project link, active protocol, and MCP-readable session focus. |
| `INBOX` | Visual capture simulation and consolidation animation. | Needs real capture records, triage workflow, folder sync, JSON queue, and MCP capture tool. |
| `DEVLOG` | Static historical nodes. | Needs dated logs, automatic session summaries, changelog entries, and searchable timeline. |
| `PROJECTS` | Visual region and mapped registry categories. | Needs project records, project folders, linked tools, status, artifacts, and per-project memory. |
| `KNOWLEDGE` | Visual region and mapped data/API categories. | Needs durable notes, research imports, semantic search, references, and concept graph. |
| `DECISIONS` | Static hardened nodes. | Needs ADR-style decision records, supersession, confidence, rollback, and MCP retrieval. |
| `PROTOCOLS` | Visual region and mapped MCP/script categories. | Needs reusable operating procedures, checklists, evals, and callable playbooks. |

The roadmap below makes those domains real.

## Non-Negotiable Product Principles

1. Blank canvas on first launch.
2. User chooses the brain folder.
3. Everything important is local-first and exportable.
4. SQLite is the query engine; JSON is the portable mirror.
5. MCP tools are designed for model task completion, not raw database access.
6. Vaultmap must be useful, not just beautiful.
7. No personal vault assumptions in the shipped app.
8. The app must work without internet for core behavior.
9. Saved memory must have trust metadata.
10. Every milestone must include verification and migration behavior.

## Target Architecture

MCP-HUB has five layers:

1. Desktop shell: Electron app and Vaultmap UI.
2. Brain storage: SQLite database plus JSON mirror files.
3. Vault folder: user-selected folder containing domain folders and saved artifacts.
4. MCP server: callable functions for LLM clients.
5. Intelligence UX: search, graph, triage, verification, and memory quality tools.

The app launches in two modes:

- UI mode: opens Vaultmap and brain management views.
- MCP mode: runs as a stdio MCP server for an LLM.

Both modes must use the same brain folder.

## Brain Folder Contract

On first launch, MCP-HUB must ask the user to choose or create a brain folder.

The app then creates this structure:

```text
MCP-HUB-Brain/
  CORE/
    brain.json
    settings.json
    health.json
  NOW/
    current.json
  INBOX/
    captures.json
    items/
  DEVLOG/
    index.json
    entries/
  PROJECTS/
    index.json
    items/
  KNOWLEDGE/
    index.json
    notes/
  DECISIONS/
    index.json
    records/
  PROTOCOLS/
    index.json
    playbooks/
  TOOLS/
    tools.json
    items/
  EXPORTS/
  .mcp-hub/
    registry.db
    manifest.json
    migrations.json
```

The folder names should be configurable later, but the default shipped product should create exactly these domains.

## JSON Mirror Contract

SQLite is the operational database. JSON is the portable, inspectable mirror.

Every saved MCP tool must be written to:

```text
TOOLS/tools.json
TOOLS/items/{tool-name}.json
```

`TOOLS/tools.json` is an index optimized for browsing and import/export.

Each file in `TOOLS/items/` is the full canonical tool record.

The JSON tool shape:

```json
{
  "schema_version": 1,
  "id": "tool_...",
  "name": "kebab-case-name",
  "description": "What this does and when to use it.",
  "domain": "PROTOCOLS",
  "category": "mcp",
  "type": "script",
  "tags": ["mcp", "packaging"],
  "content": "...",
  "params": {},
  "quality": {
    "status": "draft",
    "score": 0,
    "verified_at": null,
    "verified_on": null,
    "verification_command": null,
    "expected_output": null
  },
  "usage": {
    "use_count": 0,
    "last_used_at": null
  },
  "provenance": {
    "created_at": "ISO-8601",
    "updated_at": "ISO-8601",
    "source_project": null,
    "created_by": "user-or-agent"
  },
  "links": {
    "projects": [],
    "decisions": [],
    "protocols": [],
    "knowledge": []
  }
}
```

The app must treat JSON export failure as a real error. A tool is not fully saved unless both SQLite and JSON mirror writes succeed, or the app records a pending sync repair task.

## Database Evolution

The current registry table should evolve into a small brain schema.

Core tables:

- `brain_settings`: selected brain folder, schema versions, app identity.
- `domains`: the eight memory domains and their folder mappings.
- `tools`: saved callable artifacts.
- `tool_versions`: immutable revisions of tools.
- `captures`: raw inbox items.
- `projects`: user projects.
- `knowledge_notes`: durable notes and references.
- `decisions`: decision records.
- `protocols`: reusable procedures and playbooks.
- `devlog_entries`: dated work logs.
- `links`: graph edges between any records.
- `verification_runs`: evidence that a tool or protocol still works.
- `sync_events`: JSON mirror/import/export status.

Do not jump to a giant schema in one edit. Add these through migrations.

## MCP Tool Roadmap

The current three-tool contract is good for Phase 1. The next-level brain needs a slightly richer but still model-friendly surface.

Keep tools few, high-level, and task-oriented.

### Phase 1 MCP Tools

Existing:

- `get_catalogue`
- `find_toolset`
- `execute_tool`

### Phase 2 MCP Tools

Add only after storage domains exist:

- `get_brain_status`: returns brain folder, health, counts, sync status, and current focus.
- `capture_memory`: saves raw notes, commands, snippets, links, or ideas to `INBOX`.
- `get_current_focus`: returns `NOW/current.json` and linked project/protocol.
- `save_devlog_entry`: writes a session summary to `DEVLOG`.
- `find_memory`: searches across tools, projects, knowledge, decisions, and protocols.

### Phase 3 MCP Tools

Add after quality metadata and workflows exist:

- `get_tool_details`: retrieves full content by id/name after search.
- `verify_tool`: runs or records a verification result.
- `start_protocol`: returns a playbook with steps and required tools.
- `link_memory`: links records across domains.
- `promote_inbox_item`: moves an inbox capture into the correct domain.

Avoid exposing raw CRUD for every table. The model needs actions, not database knobs.

## Vaultmap Roadmap

Vaultmap should become the user's memory cockpit.

### Required UI Capabilities

- First-run onboarding with brain folder picker.
- Brain health panel.
- Domain navigator.
- Search and command palette.
- Tool library with quality badges.
- Inbox triage.
- Current focus panel.
- Project detail view.
- Knowledge graph view.
- Decision timeline.
- Protocol/playbook runner.
- Devlog timeline.
- Import/export panel.
- MCP connection panel.

### Visual Behavior

Vaultmap should encode meaning visually:

- Brighter nodes: recently used or active.
- Thicker borders: verified memory.
- Dim nodes: stale or deprecated.
- Pulsing nodes: unsynced or needs triage.
- Hard edges: decisions and protocols.
- Soft clusters: knowledge and devlog.
- Lines: real links from the `links` table, not only static demo connections.

### Interaction Behavior

Clicking a node must show useful detail:

- record type
- summary
- linked tools
- linked projects
- quality status
- last verified
- JSON path
- actions: open, copy, use, verify, link, archive

Hover can be beautiful. Click must be operational.

## Install And First-Run Flow

First run must not load the creator's old vault.

Flow:

1. Welcome screen explains MCP-HUB in one sentence.
2. User selects or creates a brain folder.
3. App creates the folder contract.
4. App initializes SQLite in the folder.
5. App writes blank JSON indexes.
6. App runs health checks.
7. App shows Vaultmap with empty domain nodes.
8. App offers to copy MCP config for the detected LLM client.

The blank brain should feel alive but empty. It should not pretend there are old projects or personal tools.

## Data Sync Rules

SQLite and JSON must stay consistent.

Rules:

- All app writes go through one brain service.
- The brain service writes SQLite first inside a transaction.
- The brain service writes JSON mirror second.
- If JSON fails, record a `sync_events` failure.
- On startup, run a sync health check.
- Provide a repair action that rebuilds JSON from SQLite.
- Provide an import action that rebuilds SQLite from JSON.

The user must be able to back up the brain folder without knowing SQLite internals.

## Quality And Trust Roadmap

A brain app becomes useful when the LLM can answer: "Should I trust this memory?"

Every saved tool, protocol, and decision should eventually track:

- status: draft, verified, deprecated, broken
- quality score
- verification command
- expected output
- last verified date
- OS/runtime/app version
- source project
- failure notes
- replacement record

Search should rank verified, recent, frequently used memory higher than stale memory.

## Blank Canvas Migration Plan

Current demo/static Vaultmap content should be separated from product defaults.

Required changes:

1. Move demo nodes into a demo fixture.
2. Add a blank default brain fixture.
3. Add an optional "load demo brain" command for screenshots/testing.
4. Make first-run brain creation use blank defaults only.
5. Ensure packaged builds contain no private data.

Acceptance check:

- Fresh install creates empty domains.
- No old vault paths appear.
- No creator project names appear.
- `get_catalogue` returns zero tools.
- Vaultmap shows empty but usable domain clusters.

## Milestone Plan

### M1: Brain Folder Foundation

Goal: Make the app install as a blank, user-owned brain.

Build:

- first-run folder picker
- folder contract creation
- app setting for selected brain folder
- brain manifest
- blank JSON index files
- SQLite path inside selected brain folder
- health check for missing/unwritable folders

Acceptance:

- User can choose a folder.
- App creates all eight domains.
- App restarts and remembers the selected folder.
- MCP mode uses the same folder.
- Fresh brain has zero tools.

### M2: JSON Tool Mirror

Goal: Every saved MCP tool exists in SQLite and JSON.

Build:

- `TOOLS/tools.json`
- `TOOLS/items/{tool-name}.json`
- mirror writes on save/update/delete
- sync status
- rebuild JSON from SQLite
- import SQLite from JSON

Acceptance:

- Saving a tool writes SQLite and JSON.
- Deleting a tool updates SQLite and JSON.
- Manual JSON deletion is detected on health check.
- Repair restores JSON mirror.

### M3: Domain Records

Goal: Make `CORE`, `NOW`, `INBOX`, `DEVLOG`, `PROJECTS`, `KNOWLEDGE`, `DECISIONS`, and `PROTOCOLS` real data domains.

Build:

- domain tables
- domain JSON files
- domain IPC methods
- domain MCP read/search support
- basic domain views in Vaultmap

Acceptance:

- Each domain has records in SQLite.
- Each domain has JSON mirror files.
- Vaultmap displays real domain counts.
- MCP can retrieve current focus and search memory.

### M4: Vaultmap Operational UI

Goal: Turn Vaultmap into a useful memory cockpit.

Build:

- domain detail panels
- node click actions
- tool quality badges
- graph links from real data
- inbox triage UI
- current focus panel
- health panel

Acceptance:

- User can inspect and act on real records from the graph.
- No important action requires editing JSON manually.
- Empty brain state is clear and useful.

### M5: Quality, Verification, And Versioning

Goal: Make saved memory trustworthy.

Build:

- tool versions
- verification runs
- status and quality scoring
- deprecation/replacement
- search ranking by trust
- verify action in UI and MCP

Acceptance:

- A tool can be marked verified with evidence.
- Updating a tool preserves previous versions.
- Search prefers verified tools.
- Broken/deprecated tools are visible but demoted.

### M6: Workflows And Protocols

Goal: Let the brain recall how to do complete tasks, not only snippets.

Build:

- protocol/playbook model
- ordered steps
- linked tools
- required inputs
- expected outputs
- protocol runner UI
- MCP `start_protocol`

Acceptance:

- User can save a repeatable workflow.
- LLM can retrieve and follow a protocol.
- Protocol use can write a devlog entry.

### M7: Import, Export, And Brain Packs

Goal: Make brains portable and shareable.

Build:

- full brain export
- selective export
- `.mcpbrain` bundle format
- import preview
- conflict handling
- anonymization option

Acceptance:

- User can export a brain pack.
- Another install can import it.
- Private paths can be stripped.
- Conflicts do not overwrite without confirmation.

### M8: Cross-OS Shipping

Goal: Ship the app for Windows, macOS, and Linux.

Build:

- CI builds per OS
- signed/notarized macOS path if needed
- Windows portable and installer target
- Linux AppImage/zip target
- native dependency rebuild checks
- packaged `--mcp` verification

Acceptance:

- Each OS launches UI.
- Each OS launches MCP mode.
- Each OS creates brain folder.
- Each OS can save and retrieve a tool.

## Implementation Order

Do not start with semantic search or fancy graph behavior.

Build in this order:

1. Brain folder selection.
2. Blank folder contract.
3. SQLite path from selected folder.
4. JSON mirror for tools.
5. Startup health check.
6. Real domain records.
7. Vaultmap real data binding.
8. Quality metadata.
9. Versioning.
10. Protocols.
11. Import/export.
12. Semantic/hybrid search.

## Testing Strategy

Every milestone needs these checks:

- fresh install
- existing brain reopen
- MCP mode
- UI mode
- JSON mirror integrity
- SQLite integrity
- no private/demo content leakage
- cross-platform path handling

Core test scenarios:

1. Create blank brain.
2. Save first tool.
3. Search first tool through MCP.
4. Open Vaultmap and inspect tool node.
5. Delete tool and verify JSON mirror updates.
6. Corrupt JSON index and run repair.
7. Move brain folder and reconnect.
8. Launch packaged app in MCP mode.

## Definition Of Next-Level

MCP-HUB reaches the next level when:

- A new user installs it and gets a blank, useful brain.
- The user can choose where the brain lives.
- The app creates the eight-domain folder structure.
- Every saved MCP tool is queryable through MCP and mirrored to JSON.
- Vaultmap shows real memory, not static demo memory.
- The LLM checks the brain before rebuilding work.
- Verified memory is ranked above untrusted memory.
- The brain can be moved, backed up, imported, and exported.

When those are true, MCP-HUB is no longer just a registry. It is a working memory layer for agentic development.

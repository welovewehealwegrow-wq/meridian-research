# Architectural Decisions

- 2026-05-13 M001: LLM is append-only, never delete — MCP server exposes zero delete/update tools. Only the Electron UI can destroy records. Prevents catastrophic LLM-triggered data loss.
- 2026-05-13 M001: SQLite + JSON dual-write contract — every write to SQLite is mirrored to readable JSON in the brain folder. Backup = copy the folder. JSON survives DB corruption.
- 2026-05-13 M001: Blank canvas on first launch — fresh install shows zero demo data. No creator project names, no hardcoded nodes. User populates their own brain.
- 2026-05-13 M001: Domain tables over generic records — each of the eight domains has a typed SQLite table (not a single "records" table with a discriminator). Enables proper queries, filtering, and future ranking.
- 2026-05-13 M001: Task-oriented MCP tools, not CRUD — MCP tools are high-level actions (find, save, capture, focus), not raw table endpoints. Keeps LLM context clean and prevents the 81% invisibility failure.

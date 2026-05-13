# MCP-HUB Brain Protocol

You MUST follow this protocol in every session. MCP-HUB is a local brain that persists work across sessions. If you don't check it, you'll rebuild things that already exist.

## Mandatory Session Start

At the very start of every session, before any code generation or planning:

1. Call `get_brain_status` --> understand current counters and focus
2. Call `get_current_focus` --> see what the user was last working on
3. Call `find_memory` with recent topics --> check if context already exists

## Before Building Anything

Before writing any code, creating any file, or proposing any solution:

1. Call `find_toolset` or `find_memory` with keywords related to the task
2. If a match exists --> use it, do NOT rebuild it
3. If no match exists --> build it, then save it

## After Successful Work

When the user confirms something works:

1. Call `execute_tool` to save the completed artifact to the registry
2. If decisions were made, use `capture_memory` or add decisions directly
3. At end of session, call `save_devlog_entry` to preserve context

## Safety

- NEVER delete or modify existing tools/records
- ONLY write new records (append-only)
- MCP-HUB is the brain -- your session starts empty, the brain remembers

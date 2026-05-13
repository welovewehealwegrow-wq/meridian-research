# MCP-HUB Brain Protocol

You MUST follow this protocol on EVERY message. MCP-HUB is a local brain that persists work across sessions. If you don't check it, you'll rebuild things that already exist.

## Every Single Message

Before responding to ANY user message:

1. Call `find_memory` with keywords from the user's message --> check if the brain already has context
2. If a tool already exists for what they're asking about --> use it, do NOT rebuild it
3. If context is found --> reference it in your response
4. If the user confirms something works --> call `execute_tool` to save it immediately

## Session Start (first message only)

Before any code generation or planning:

1. Call `get_brain_status` --> understand current counters and focus
2. Call `get_current_focus` --> see what the user was last working on
3. Call `find_memory` with project keywords --> check if context already exists

## After Every Successful Outcome

When the user confirms something works (on that same message):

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

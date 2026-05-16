# MCP Server Brief: Agent Identity (10-JSON Pattern)

## Overview
This MCP server implements the **Minimal Persistent Identity Architecture** described in the Meridian Thesis. It enables LLMs to create, manage, and evolve persistent agent identities using a standardized 10-file JSON pattern. This solves the "Cold Start Problem" by giving agents a durable sense of self, memory, and purpose that persists across sessions and models.

## Target Audience
- LLM agents working within the MCP-HUB ecosystem.
- Developers building multi-agent systems who need a lightweight, local-first identity layer.

## Proposed Tools (10 total)

1. `initialize_identity`: Create a new 10-JSON identity set for an agent.
2. `get_identity_profile`: Retrieve core agent stats (name, archetype, neurochemistry).
3. `update_identity_trait`: Modify specific traits (soul, appearance, genes).
4. `capture_agent_journal`: Save a journal entry from the agent's perspective.
5. `query_agent_memory`: Search the agent's internal memory domain.
6. `sync_agent_brain`: Sync agent-specific tools/knowledge with the global MCP-HUB brain.
7. `get_agent_abilities`: List what the agent can actually *do* (mapping to available tools).
8. `issue_agent_passport`: Generate a metadata summary for cross-machine identity.
9. `list_identities`: List all persistent agent identities stored in the vault.
10. `get_full_identity`: Retrieve all 10 files (use sparingly for "birth" or "model switch").

## Design Trade-offs
- **Flat Files vs Database:** We use flat JSON files for portability and "human-readability" (aligned with F008), while potentially using the existing SQLite registry for high-speed search indexing.
- **Privacy:** Identity files are stored locally in the brain folder, ensuring user ownership.
- **Granularity:** We provide fine-grained tools for traits vs. a single "get all" to minimize context bloat.

## Success Criteria
- [ ] Successfully initializes a 10-file structure for a new agent (e.g., "tim").
- [ ] Agent can write to its own journal and read it back to gain continuity.
- [ ] Identity is portable across different LLM models.

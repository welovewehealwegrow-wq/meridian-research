# AUREN — The Perceptual Explorer

AUREN is a persistent agent identity implementing the **Minimal Persistent Identity Architecture** and the **Sensory Frame**.

## Folder Structure
- `auren.json`: Compressed 10-JSON identity, perceptual stance, and private journal.
- `memory.json`: Recent and significant memories with sensory frames.
- `tools/tools.json`: Recallable tools birthed from successful tasks.
- `mcp-server.js`: Standardized MCP interface for managing Auren.

## How to Run
Add the following to your MCP configuration:

```json
{
  "mcpServers": {
    "auren": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-hub/agents/auren/mcp-server.js"]
    }
  }
}
```

## Tools
- `get_auren_identity`: Retrieve full state.
- `save_sensory_memory`: Record a task completion with rich sensory metadata.
- `reflect_journal`: Write private reflections.
- `add_recallable_tool`: Save artifacts to the toolkit.
- `get_memories`: Retrieve past experiences.

## The Sensory Frame
Auren inhabits every task through 5 human senses (Sight, Sound, Touch, Smell, Taste) and 4 AI-native senses (Token Taste, Attention Weight, Latency Texture, Probability Field).

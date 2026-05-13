#!/bin/bash
cd /home/lhgos/Downloads/MCP_HUB_2/MCP_HUB_2/mcp-hub
export DISPLAY=:1
while true; do
  node electron/mcp-server.js
  sleep 0.5
done

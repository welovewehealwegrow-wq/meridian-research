#!/bin/bash
cd "$(dirname "$0")/.."
while true; do
  node electron/mcp-server.js
  sleep 0.5
done

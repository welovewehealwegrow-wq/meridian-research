#!/usr/bin/env node
const http = require('http');

const BRIDGE_HOST = 'localhost';
const BRIDGE_PORT = 8081;

function callBridge(path) {
  return new Promise((resolve, reject) => {
    http.get(`http://${BRIDGE_HOST}:${BRIDGE_PORT}${path}`, res => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try { resolve(JSON.parse(data)); }
        catch { resolve({ raw: data, error: 'parse failed' }); }
      });
    }).on('error', reject);
  });
}

// MCP stdio protocol - JSON-RPC over stdin/stdout
const readline = require('readline');
const rl = readline.createInterface({ input: process.stdin });

rl.on('line', async line => {
  let msg;
  try { msg = JSON.parse(line); } catch { return; }

  const id = msg.id;
  const method = msg.method;

  if (method === 'initialize') {
    console.log(JSON.stringify({
      jsonrpc: '2.0', id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'mcp-hub-bridge', version: '1.0.0' }
      }
    }));
  } else if (method === 'notifications/initialized') {
    // no response needed
  } else if (method === 'tools/list') {
    try {
      const data = await callBridge('/api/tools');
      const tools = (data.tools || []).map(t => ({
        name: t.name,
        description: t.description ? t.description.substring(0, 200) : `MCP-HUB tool: ${t.name}`,
        inputSchema: {
          type: 'object',
          properties: {},
          required: []
        }
      }));
      console.log(JSON.stringify({ jsonrpc: '2.0', id, result: { tools } }));
    } catch (e) {
      console.log(JSON.stringify({ jsonrpc: '2.0', id, error: { code: -32603, message: e.message } }));
    }
  } else if (method === 'tools/call') {
    const toolName = msg.params?.name;
    const args = msg.params?.arguments || {};
    try {
      const data = await callBridge(`/api/tools?name=${toolName}`);
      const tool = (data.tools || [])[0];
      const content = tool?.content || `Tool ${toolName} found in registry`;
      console.log(JSON.stringify({
        jsonrpc: '2.0', id,
        result: {
          content: [{ type: 'text', text: `# ${toolName}\n\n${content.substring(0, 8000)}` }]
        }
      }));
    } catch (e) {
      console.log(JSON.stringify({ jsonrpc: '2.0', id, error: { code: -32603, message: e.message } }));
    }
  } else {
    console.log(JSON.stringify({ jsonrpc: '2.0', id, error: { code: -32601, message: `Method not found: ${method}` } }));
  }
});

console.error('MCP-HUB Bridge server started on stdio');
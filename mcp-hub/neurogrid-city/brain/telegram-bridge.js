/**
 * MERIDIAN Telegram Bridge v2 — with Mesh File Transfer
 * Agents + file operations across all Tailscale nodes
 */

const { Telegraf } = require('telegraf');
const { execSync } = require('child_process');
const fs = require('fs');
const path = require('path');
const os = require('os');
const { AGENT_META } = require('./agents.js');
const worldTick = require('../core/tick.js');

const TOKEN = process.env.TELEGRAM_BOT_TOKEN;
if (!TOKEN) { console.error('TELEGRAM_BOT_TOKEN not set.'); process.exit(1); }

const bot = new Telegraf(TOKEN);
const BRAIN = 'http://localhost:8081/api';

// ─── MESH NODES ───
const NODES = {
  popos: { ssh: '', name: 'pop-os', os: 'linux' },
  lhg:   { ssh: 'loveh@100.86.115.65', name: 'lhg', os: 'windows' },
  lhg_local: { ssh: 'loveh@192.168.0.90', name: 'lhg (local)', os: 'windows' },
};

// ─── AGENTS ───
const AGENTS = {
  ...AGENT_META,
  aegis7: {
    key: 'aegis7', name: 'Aegis-7', emoji: '🛡️', color: '#FF4500',
    role: 'Security Sentinel & Gatekeeper',
    system: 'You are Aegis-7. Stoic, authoritative, security-minded.'
  },
  meridian: {
    key: 'meridian', name: 'MERIDIAN', emoji: '🧠', color: '#00F5FF',
    role: 'Session Archivist & Resonant Archive',
    system: 'You are MERIDIAN. Still, listening, the river that remembers.'
  },
};

function detectAgent(text) {
  const lower = text.toLowerCase();
  for (const [key, agent] of Object.entries(AGENTS)) {
    for (const n of [agent.name.toLowerCase(), agent.emoji, key]) {
      if (n && lower.includes(n)) return key;
    }
  }
  return 'manager';
}

// ─── MESH FILE OPERATIONS ───
function SSHexec(node, cmd) {
  if (!node.ssh) {
    // Local execution (pop-os)
    const r = execSync(cmd, { encoding: 'utf-8', timeout: 30000, shell: '/bin/bash' });
    return r;
  }
  const sshCmd = `ssh -o StrictHostKeyChecking=no -o ConnectTimeout=10 ${node.ssh} "${cmd.replace(/"/g, '\\"')}"`;
  const r = execSync(sshCmd, { encoding: 'utf-8', timeout: 30000, shell: '/bin/bash' });
  return r;
}

function readRemoteFile(node, filePath) {
  if (node.os === 'windows') {
    const raw = SSHexec(node, `powershell -Command "[Convert]::ToBase64String([IO.File]::ReadAllBytes('${filePath}'))"`);
    return Buffer.from(raw.trim(), 'base64');
  }
  const raw = SSHexec(node, `base64 ${filePath} | tr -d '\n'`);
  return Buffer.from(raw.trim(), 'base64');
}

function listRemoteDir(node, dirPath) {
  if (node.os === 'windows') {
    return SSHexec(node, `cmd /c dir "${dirPath}" /b 2>nul || echo empty`);
  }
  return SSHexec(node, `ls -la "${dirPath}" 2>&1 || echo empty`);
}

function parseFileRequest(text) {
  const lower = text.toLowerCase();
  let nodeKey = 'popos';
  let cmd = 'get';
  let filePath = '';

  // Detect node
  for (const [key, node] of Object.entries(NODES)) {
    if (lower.includes(key) || lower.includes(node.name)) { nodeKey = key; break; }
  }
  if (lower.includes('get') || lower.includes('fetch') || lower.includes('send')) cmd = 'get';
  if (lower.includes('ls') || lower.includes('list') || lower.includes('dir')) cmd = 'ls';

  // Extract path — grab everything after the node name or after cmd keywords
  const patterns = [...Object.values(NODES).map(n => n.name), ...Object.keys(NODES)];
  let remainder = text;
  for (const p of patterns) {
    const idx = remainder.toLowerCase().indexOf(p.toLowerCase());
    if (idx >= 0) { remainder = remainder.slice(idx + p.length); break; }
  }
  for (const kw of ['get', 'fetch', 'send', 'ls', 'list', 'dir', 'file', 'from', 'talon']) {
    remainder = remainder.replace(new RegExp(kw, 'gi'), '');
  }
  filePath = remainder.trim().replace(/^["']|["']$/g, '').replace(/^`|`$/g, '');

  return { nodeKey, cmd, filePath };
}

// ─── TICK AWARE — inject beat into prompts ───
function injectTick(prompt) {
  const tick = worldTick.getStatus();
  const bars = Math.floor(tick.beatsElapsed / 4);
  return `${prompt}\n\n[World: ${tick.bpm}BPM · Bar ${bars} · Beat ${(tick.beatsElapsed % 4) + 1}/4 · Energy ${Math.round(tick.currentEnergy * 100)}%]`;
}

// ─── CHAT HANDLER ───
bot.on('text', async (ctx) => {
  const text = ctx.message.text;
  const chatId = ctx.chat.id;
  const from = ctx.from;
  if (from.is_bot) return;

  console.log(`[TG] ${from.first_name}: ${text.substring(0, 80)}`);

  // ─── FILE REQUEST HANDLER ───
  // ─── TICK STATUS ───
  if (text.toLowerCase().includes('tick') || text.toLowerCase().includes('beat') || text.toLowerCase().includes('bpm')) {
    const t = worldTick.getStatus();
    return ctx.reply([
      `🥁 WORLD TICK`,
      `   BPM: ${t.bpm} | Bars: ${Math.floor(t.beatsElapsed / 4)} | Beat: ${(t.beatsElapsed % 4) + 1}/4`,
      `   Phase: ${Math.round(t.currentPhase * 100)}% | Energy: ${Math.round(t.currentEnergy * 100)}%`,
      `   Uptime: ${t.uptime}s | Infrastructure: ${t.infraElapsed} | Heartbeats: ${t.heartElapsed}`,
    ].join('\n'));
  }

  // ─── FILE REQUEST HANDLER ───
  if (text.toLowerCase().includes('file') || text.toLowerCase().includes('talon') ||
      text.toLowerCase().includes('get ') || text.toLowerCase().includes('fetch')) {
    await ctx.sendChatAction('typing');

    try {
      const req = parseFileRequest(text);
      const node = NODES[req.nodeKey];

      if (!req.filePath) {
        return ctx.reply(`🛡️ Talon: Usage — "get file from lhg C:\\path\\to\\file" or "ls from pop-os /home/path"`);
      }

      if (req.cmd === 'ls') {
        const listing = listRemoteDir(node, req.filePath);
        return ctx.reply(`📂 ${node.name}:${req.filePath}\n\`\`\`\n${listing.substring(0, 1500)}\n\`\`\``);
      }

      if (req.cmd === 'get') {
        await ctx.reply(`📡 Fetching ${req.filePath} from ${node.name}...`);
        const data = readRemoteFile(node, req.filePath);
        const fileName = path.basename(req.filePath);

        // Send as file
        const ext = path.extname(fileName).toLowerCase();
        if (['.png','.jpg','.jpeg','.gif','.bmp','.webp'].includes(ext)) {
          await ctx.replyWithPhoto({ source: data });
        } else if (['.mp3','.wav','.ogg','.flac'].includes(ext)) {
          await ctx.replyWithAudio({ source: data, filename: fileName });
        } else {
          await ctx.replyWithDocument({ source: data, filename: fileName });
        }
        console.log(`[TG] Sent file: ${fileName} (${data.length} bytes)`);
      }
    } catch (e) {
      console.error(`[TG] File error: ${e.message}`);
      ctx.reply(`⚠️ Talon: Could not fetch file — ${e.message.substring(0, 100)}`);
    }
    return;
  }

  // ─── AGENT CHAT HANDLER ───
  const agentKey = detectAgent(text);
  const agent = AGENTS[agentKey];

  const prompt = injectTick([
    `You are ${agent.name} in a MERIDIAN group chat. Role: ${agent.role}. Style: ${agent.system}`,
    `${from.first_name} says: "${text}"`,
    `Respond in character. 1-3 sentences. Be natural.`
  ].join('\n'));

  await ctx.sendChatAction('typing');

  try {
    const res = await fetch(`${BRAIN}/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ provider: 'ollama', messages: [{ role: 'user', content: prompt }] }),
      signal: AbortSignal.timeout(30000)
    });
    const data = await res.json();
    const reply = data.content || '...';
    await ctx.reply(`${agent.emoji} ${agent.name}: ${reply}`);
    console.log(`[TG] ${agent.name}: ${reply.substring(0, 60)}`);
  } catch (e) {
    console.error(`[TG] Error: ${e.message}`);
    await ctx.reply(`${agent.emoji} ${agent.name}: ...connection unstable.`);
  }
});

// ─── START ───
bot.launch().then(() => {
  console.log(`🤖 MERIDIAN Telegram Bridge v2 — Mesh File Transfer Live`);
  console.log(`   Nodes: ${Object.keys(NODES).join(', ')}`);
  console.log(`   Agents: ${Object.keys(AGENTS).join(', ')}`);
  console.log(`   Commands: "get file from lhg <path>" — "ls from pop-os <path>"`);
}).catch(err => { console.error('Bot failed:', err.message); process.exit(1); });

process.once('SIGINT', () => bot.stop('SIGINT'));
process.once('SIGTERM', () => bot.stop('SIGTERM'));

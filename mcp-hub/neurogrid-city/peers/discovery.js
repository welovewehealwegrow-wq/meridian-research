const { execSync } = require('child_process');
const http = require('http');
const path = require('path');
const fs = require('fs');

const NEUROGRID_PORT = process.env.NEUROGRID_PORT || '8081';
const POLL_INTERVAL = parseInt(process.env.PEER_POLL_INTERVAL || '30000', 10);
const STATUS_TIMEOUT = 5000;

const DISCOVERED_PEERS = new Map();

// ─── PARSE TAILSCALE STATUS ───
function parseTailscaleStatus() {
  try {
    const raw = execSync('tailscale status --json', {
      encoding: 'utf-8',
      timeout: 5000,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const data = JSON.parse(raw);
    const peers = {};

    // Parse Peer map (keyed by node ID)
    if (data.Peer) {
      for (const [, peer] of Object.entries(data.Peer)) {
        const hostname = (peer.DNSName || peer.HostName || '').replace(/\.tail.*$/, '').replace(/\.$/, '').toLowerCase();
        const ip = peer.TailscaleIPs?.[0] || '';
        if (!hostname || !ip) continue;
        peers[hostname] = {
          hostname,
          ip,
          user: String(peer.UserID || ''),
          os: (peer.OS || 'unknown').toLowerCase(),
          online: peer.Online === true,
        };
      }
    }

    return { peers, self: data.Self || null };
  } catch (e) {
    // Fallback: text parsing
    try {
      const text = execSync('tailscale status', {
        encoding: 'utf-8',
        timeout: 5000,
        stdio: ['pipe', 'pipe', 'pipe'],
      });
      return parseTailscaleText(text);
    } catch {
      return { peers: {}, self: null };
    }
  }
}

function parseTailscaleText(text) {
  const lines = text.trim().split('\n');
  const peers = {};
  for (const line of lines) {
    const parts = line.trim().split(/\s+/);
    if (parts.length < 4) continue;
    const ip = parts[0];
    const hostname = parts[1].toLowerCase();
    const user = parts[2] || '';
    const os = (parts[3] || 'unknown').toLowerCase();
    const statusParts = parts.slice(4).join(' ');
    const isOnline = !statusParts.includes('offline');
    peers[hostname] = { ip, hostname, user, os, online: isOnline };
  }
  return { peers, self: null };
}

function getSelfHostname() {
  try {
    const raw = execSync('tailscale status --json', {
      encoding: 'utf-8',
      timeout: 5000,
      stdio: ['pipe', 'pipe', 'pipe'],
    });
    const parsed = JSON.parse(raw);
    return (parsed.Self?.DNSName || '').replace(/\.tail.*$/, '').replace(/\.$/, '') || parsed.Self?.HostName || require('os').hostname();
  } catch {
    return require('os').hostname();
  }
}

// ─── PING PEER FOR NEUROGRID STATUS ───
function pingPeer(hostname, ip) {
  return new Promise((resolve) => {
    const url = `http://${ip}:${NEUROGRID_PORT}/neurogrid-status`;
    const req = http.get(url, { timeout: STATUS_TIMEOUT }, (res) => {
      let body = '';
      res.on('data', (c) => body += c);
      res.on('end', () => {
        try {
          const data = JSON.parse(body);
          resolve({ online: true, status: data });
        } catch {
          resolve({ online: true, status: { hostname, mode: 'neurogrid' } });
        }
      });
    });
    req.on('error', () => resolve({ online: false, status: null }));
    req.on('timeout', () => { req.destroy(); resolve({ online: false, status: null }); });
  });
}

// ─── DISCOVERY LOOP ───
async function discoverPeers() {
  const data = parseTailscaleStatus();
  const rawPeers = data.peers || {};
  const knownHostnames = new Set();

  for (const [hostname, peer] of Object.entries(rawPeers)) {
    if (!peer.ip) continue;
    knownHostnames.add(hostname);

    const existing = DISCOVERED_PEERS.get(hostname);
    const wasOnline = existing?.online || false;

    // Ping for detailed neurogrid status
    const result = await pingPeer(hostname, peer.ip);
    const isOnline = peer.online && result.online;

    DISCOVERED_PEERS.set(hostname, {
      hostname,
      ip: peer.ip,
      online: isOnline,
      os: peer.os || 'unknown',
      user: peer.user || '',
      lastSeen: Date.now(),
      status: result.status,
      justCameOnline: isOnline && !wasOnline,
      justWentOffline: !isOnline && wasOnline,
    });

    if (isOnline && !wasOnline) console.log(`[PEERS] ${hostname} came online @ ${peer.ip}`);
    if (!isOnline && wasOnline) console.log(`[PEERS] ${hostname} went offline`);
  }

  // Mark disappeared peers as offline
  for (const [hostname] of DISCOVERED_PEERS) {
    if (!knownHostnames.has(hostname)) {
      const peer = DISCOVERED_PEERS.get(hostname);
      if (peer.online) {
        peer.online = false;
        peer.justWentOffline = true;
        console.log(`[PEERS] ${hostname} disappeared from tailnet`);
      }
    }
  }

  return getPeers();
}

// ─── GET PEERS ───
function getPeers() {
  const now = Date.now();
  const peers = [];
  for (const [, peer] of DISCOVERED_PEERS) {
    const age = now - peer.lastSeen;
    peers.push({
      hostname: peer.hostname,
      ip: peer.ip,
      online: peer.online,
      os: peer.os,
      lastSeenAgo: age < 60000 ? 'just now' : `${Math.floor(age / 60000)}m ago`,
      status: peer.status,
      isNeurogrid: !!peer.status,
    });
  }
  return peers;
}

// ─── SELF STATUS ───
function getSelfStatus() {
  const hostname = getSelfHostname();
  const { getBrainContext } = require('../brain/agents.js');
  const ctx = getBrainContext();

  return {
    hostname,
    version: '1.0.0',
    uptime: process.uptime(),
    toolCount: ctx.toolCount,
    agents: ctx.tools?.length || 0,
    domains: ctx.domains,
    mode: 'neurogrid',
  };
}

// ─── START DISCOVERY ───
let intervalId = null;

function startDiscovery() {
  console.log(`[PEERS] Starting mesh discovery (poll every ${POLL_INTERVAL / 1000}s)`);
  discoverPeers().catch(() => {});
  intervalId = setInterval(() => {
    discoverPeers().catch(() => {});
  }, POLL_INTERVAL);
}

function stopDiscovery() {
  if (intervalId) {
    clearInterval(intervalId);
    intervalId = null;
  }
}

module.exports = {
  startDiscovery,
  stopDiscovery,
  discoverPeers,
  getPeers,
  getSelfStatus,
};

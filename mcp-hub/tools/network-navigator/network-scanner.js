const http = require('http');
const { execSync } = require('child_process');

const PORT = 8181;
const KNOWN_SERVICES = {
    11434: { name: 'Ollama', icon: '🤖', type: 'llm' },
    1234: { name: 'LM Studio', icon: '🧠', type: 'llm' },
    8081: { name: 'Brain Bridge', icon: '🧠', type: 'brain' },
    8080: { name: 'HTTP Server', icon: '🌐', type: 'web' },
    22: { name: 'SSH', icon: '🔐', type: 'remote' },
    3000: { name: 'Node Server', icon: '📦', type: 'web' },
    631: { name: 'CUPS', icon: '🖨️', type: 'system' },
    7070: { name: 'Service', icon: '🔧', type: 'system' }
};

function quickPortCheck(port) {
    return new Promise((resolve) => {
        const req = http.get(`http://localhost:${port}`, { timeout: 1500 }, (res) => {
            resolve({ port, status: 'open', code: res.statusCode });
        });
        req.on('error', () => resolve(null));
        req.setTimeout(1500, () => { req.destroy(); resolve(null); });
    });
}

async function scanLocalPorts() {
    const ports = Object.keys(KNOWN_SERVICES).map(Number);
    const results = await Promise.all(ports.map(p => quickPortCheck(p)));
    return results.filter(r => r).map(r => ({
        ...r,
        ...KNOWN_SERVICES[r.port]
    }));
}

function getTailscalePeers() {
    try {
        const output = execSync('tailscale status --json', { timeout: 3000, encoding: 'utf8' });
        const data = JSON.parse(output);
        const peers = data.Peer || {};
        return Object.entries(peers).map(([key, peer]) => ({
            id: key.slice(-8),
            hostname: peer.HostName || peer.DNSName || 'Unknown',
            ip: peer.TailscaleIP || '?',
            online: peer.Online === true,
            os: peer.OS || '?'
        }));
    } catch (e) {
        return [];
    }
}

const server = require('http').createServer(async (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    const url = new URL(req.url, `http://localhost:${PORT}`);
    
    if (url.pathname === '/api/scan') {
        const [ports, peers] = await Promise.all([
            scanLocalPorts(),
            Promise.resolve(getTailscalePeers())
        ]);
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ports, peers, timestamp: new Date().toISOString() }));
    } else {
        res.writeHead(404);
        res.end('Not Found');
    }
});

server.listen(PORT, () => {
    console.log(`🛣️ Network Navigator running on port ${PORT}`);
});
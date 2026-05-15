const BRAIN_API = 'http://localhost:8081/api';

export async function fetchBrainAgents() {
  try {
    const res = await fetch(`${BRAIN_API}/agents`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return data.agents || [];
  } catch (e) {
    console.warn('Brain bridge unreachable:', e.message);
    return [];
  }
}

export async function fetchBrainStatus() {
  try {
    const res = await fetch(`${BRAIN_API}/brain-status`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchAgentMeta() {
  try {
    const res = await fetch(`${BRAIN_API}/agent-meta`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchSuggestions(agent = 'all', count = 3) {
  try {
    const res = await fetch(`${BRAIN_API}/suggestions?agent=${agent}&count=${count}`);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return null;
  }
}

export async function fetchCouncil(topic) {
  try {
    const res = await fetch(`${BRAIN_API}/council`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ topic }),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return null;
  }
}

const ROLE_COLORS = {
  manager:   '#00D4FF',
  creative:  '#9D4EDD',
  marketing: '#FF3CAC',
  ar:        '#FFB800',
  business:  '#FF5555',
  pr:        '#AA77FF',
  analytics: '#00FFB3',
};

const ROLE_EMOJI = {
  manager:   '🎯',
  creative:  '🎨',
  marketing: '📣',
  ar:        '🎛️',
  business:  '⚖️',
  pr:        '📰',
  analytics: '📊',
};

export function createAgentMesh(agent, index) {
  const group = new THREE.Group();

  const roleKey = agent.role ? agent.role.toLowerCase() : null;
  const roleColor = ROLE_COLORS[roleKey] || agent.color || `hsl(${(index * 47) % 360}, 100%, 60%)`;
  const color = new THREE.Color(roleColor);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: color,
    emissive: color,
    emissiveIntensity: 0.2,
    roughness: 0.3,
    metalness: 0.5,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.4, 0.18), bodyMat);
  torso.position.y = 0.42;
  group.add(torso);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.7 })
  );
  head.position.y = 0.68;
  group.add(head);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.03, 0.02),
    new THREE.MeshBasicMaterial({ color: color })
  );
  visor.position.set(0, 0.66, 0.11);
  group.add(visor);

  const glow = new THREE.PointLight(color, 0.15, 1.5);
  glow.position.y = 0.4;
  group.add(glow);

  // Role icon above head
  const iconLabel = createLabel(ROLE_EMOJI[roleKey] ? `${ROLE_EMOJI[roleKey]} ${agent.name.toUpperCase()}` : agent.name.toUpperCase());
  iconLabel.position.y = 1.0;
  group.add(iconLabel);

  // Activity indicator ring at feet
  const ringGeo = new THREE.RingGeometry(0.15, 0.2, 16);
  const ringMat = new THREE.MeshBasicMaterial({
    color: color,
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  const ring = new THREE.Mesh(ringGeo, ringMat);
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.01;
  group.add(ring);

  const angle = Math.random() * Math.PI * 2;
  const dist = 3 + Math.random() * 20;

  return {
    group,
    agent,
    state: 'walking',
    target: new THREE.Vector3(),
    speed: 0.2 + Math.random() * 0.3,
    stateTimer: 0,
    pos: new THREE.Vector3(Math.cos(angle) * dist, 0, Math.sin(angle) * dist),
    color,
    role: roleKey,
    ring,
    ringMat,
    suggestionCount: 0,
    glow,
  };
}

function createLabel(text) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.font = '20px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  ctx.fillStyle = '#00f5ff';
  ctx.shadowColor = '#00f5ff';
  ctx.shadowBlur = 8;
  ctx.fillText(text, 128, 24);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity: 0.8,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Sprite(mat);
}

export function categoryColor(category) {
  const map = {
    web: 0xff00ff, scripts: 0x39ff14, apis: 0x00f5ff, audio: 0xff6600,
    electron: 0xaa00ff, mcp: 0x00ffaa, data: 0xffaa00, general: 0x00f5ff,
  };
  return map[category] || 0x00f5ff;
}

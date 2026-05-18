const BRAIN_API = 'http://localhost:8081/api';
const NETWORK_API = 'http://localhost:8181/api';

export async function fetchPeers() {
  // Try brain bridge first
  try {
    const res = await fetch(`${BRAIN_API}/peers`);
    if (res.ok) {
      const data = await res.json();
      if (data.peers && data.peers.length > 0) {
        console.log('🛣️ Mesh districts: Using brain bridge peers');
        return data.peers;
      }
    }
  } catch (e) {
    console.warn('Brain bridge peers unreachable:', e.message);
  }

  // Fallback to network navigator scanner
  try {
    const res = await fetch(`${NETWORK_API}/scan`);
    if (res.ok) {
      const data = await res.json();
      if (data.peers && data.peers.length > 0) {
        console.log('🛣️ Mesh districts: Using network scanner peers');
        return data.peers.map(p => ({
          hostname: p.hostname,
          ip: p.ip,
          online: p.online,
          os: p.os,
        }));
      }
    }
  } catch (e) {
    console.warn('Network scanner unreachable:', e.message);
  }

  return [];
}

export function createRemoteDistrict(peer, index) {
  const group = new THREE.Group();

  // Peer district color derived from hostname hash
  const hue = hashString(peer.hostname) % 360;
  const color = new THREE.Color(`hsl(${hue}, 100%, 60%)`);

  // District platform
  const platform = new THREE.Mesh(
    new THREE.CylinderGeometry(0.8, 1.0, 0.1, 8),
    new THREE.MeshStandardMaterial({
      color: 0x0a0a12,
      roughness: 0.3,
      metalness: 0.8,
      emissive: color,
      emissiveIntensity: 0.05,
    })
  );
  platform.position.y = 0.05;
  group.add(platform);

  // Mini buildings (3-5 per district)
  const bCount = 3 + Math.floor(hashString(peer.hostname + 'b') % 3);
  for (let i = 0; i < bCount; i++) {
    const angle = (i / bCount) * Math.PI * 2 + 0.3;
    const dist = 0.3 + Math.random() * 0.3;
    const bw = 0.08 + Math.random() * 0.12;
    const bh = 0.15 + Math.random() * 0.3;
    const bd = 0.08 + Math.random() * 0.12;
    const building = new THREE.Mesh(
      new THREE.BoxGeometry(bw, bh, bd),
      new THREE.MeshStandardMaterial({
        color: 0x1a1a2e,
        roughness: 0.5,
        metalness: 0.3,
        emissive: color,
        emissiveIntensity: 0.08,
      })
    );
    building.position.set(Math.cos(angle) * dist, bh / 2, Math.sin(angle) * dist);
    group.add(building);
  }

  // Neon ring at base
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.6, 0.65, 24),
    new THREE.MeshBasicMaterial({
      color: color,
      transparent: true,
      opacity: peer.online ? 0.4 : 0.1,
      side: THREE.DoubleSide,
    })
  );
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = 0.02;
  group.add(ring);

  // Core glow
  const glow = new THREE.Mesh(
    new THREE.SphereGeometry(0.08, 8, 8),
    new THREE.MeshBasicMaterial({
      color: peer.online ? color : 0x444444,
      transparent: true,
      opacity: peer.online ? 0.8 : 0.3,
    })
  );
  glow.position.y = 0.1;
  group.add(glow);

  // Status label
  const label = createDistrictLabel(peer.hostname, peer.online, hue);
  label.position.y = 0.6;
  group.add(label);

  // Position in a ring around the city
  const angle = (index / 8) * Math.PI * 2 + (hashString(peer.hostname) % 360) * 0.01;
  const radius = 26 + Math.sin(hashString(peer.hostname) * 0.1) * 2;
  group.position.set(Math.cos(angle) * radius, 0, Math.sin(angle) * radius);
  group.lookAt(0, 0, 0);

  // Floating ping data
  const dataLabel = createDataLabel(peer);
  dataLabel.position.set(0, 1.0, 0);
  group.add(dataLabel);

  // Connection beam (point light toward center)
  const beam = new THREE.PointLight(color, peer.online ? 0.3 : 0, 4);
  group.add(beam);

  return {
    group,
    peer,
    color,
    ring,
    glow,
    label,
    dataLabel,
    beam,
    ringMat: ring.material,
    glowMat: glow.material,
    angle,
    radius,
    pulse: 0,
    online: peer.online,
  };
}

function createDistrictLabel(name, online, hue) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 48;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.font = '18px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const color = online ? `hsl(${hue}, 100%, 60%)` : '#555';
  ctx.shadowColor = online ? `hsl(${hue}, 100%, 60%)` : 'transparent';
  ctx.shadowBlur = 12;
  ctx.fillStyle = color;
  ctx.fillText(name.toUpperCase(), 256, 18);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity: 0.9,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Sprite(mat);
}

function createDataLabel(peer) {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = 'rgba(0,0,0,0)';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  ctx.font = '12px monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';

  const status = peer.online ? 'ONLINE' : 'OFFLINE';
  const tools = peer.status?.toolCount !== undefined ? `${peer.status.toolCount}t` : '?t';
  ctx.fillStyle = peer.online ? 'rgba(0,245,255,0.5)' : 'rgba(100,100,100,0.3)';
  ctx.fillText(`${status} · ${tools}`, 128, 14);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;

  const mat = new THREE.SpriteMaterial({
    map: tex,
    transparent: true,
    opacity: 0.6,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  return new THREE.Sprite(mat);
}

function hashString(str) {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { fetchBrainAgents, fetchBrainStatus, fetchAgentMeta, fetchSuggestions, createAgentMesh } from './systems/agents.js';
import { fetchPeers, createRemoteDistrict } from './systems/mesh-districts.js';
import { audio } from './core/audio.js';

const CLOCK = new THREE.Clock();
let worldBars = 0;
let worldPhase = 0;
let worldEnergy = 0.5;
let worldTickCache = null;

async function fetchWorldTick() {
  try {
    const res = await fetch('http://localhost:8081/api/tick');
    if (res.ok) {
      const d = await res.json();
      worldBars = d.barsElapsed || 0;
      worldPhase = d.currentPhase || 0;
      worldEnergy = d.currentEnergy || 0.5;
      worldTickCache = d;
    }
  } catch {}
}

setInterval(fetchWorldTick, 5000);
fetchWorldTick();

// ─── TIME / WEATHER ───
const HOUR = new Date().getHours();
function getTimeState(h) {
  if (h >= 6 && h < 10) return 'morning';
  if (h >= 10 && h < 17) return 'day';
  if (h >= 17 && h < 20) return 'sunset';
  return 'night';
}
const TIME_STATE = getTimeState(HOUR);
const IS_NIGHT = TIME_STATE === 'night';
const IS_SUNSET = TIME_STATE === 'sunset';

const WEATHER_TYPES = ['clear', 'fog', 'rain', 'storm'];
let WEATHER = 'rain';
if (!IS_NIGHT) WEATHER = 'clear';

// Live weather sync — Milton Keynes, UK
async function fetchLiveWeather() {
  try {
    const res = await fetch('https://wttr.in/Milton+Keynes?format=%C+%t&m', { signal: AbortSignal.timeout(5000) });
    if (res.ok) {
      const text = await res.text();
      const lower = text.toLowerCase();
      if (lower.includes('rain') || lower.includes('drizzle') || lower.includes('shower')) WEATHER = 'rain';
      else if (lower.includes('storm') || lower.includes('thunder')) WEATHER = 'storm';
      else if (lower.includes('fog') || lower.includes('mist') || lower.includes('haze')) WEATHER = 'fog';
      else if (lower.includes('clear') || lower.includes('sunny')) WEATHER = 'clear';
      else if (lower.includes('cloud')) WEATHER = 'rain'; // overcast = moody rain
      console.log(`[WEATHER] Milton Keynes: ${text.trim()} → ${WEATHER}`);
    }
  } catch {}
}
fetchLiveWeather();
setInterval(fetchLiveWeather, 600000); // every 10 minutes

const TIME_COLORS = {
  morning: { sky: 0x4a6fa5, fog: 0x3a5a8a, ambient: 0x6a8fbf, neon: 0.3 },
  day: { sky: 0x87CEEB, fog: 0x6a9ec0, ambient: 0xbfd8f0, neon: 0.1 },
  sunset: { sky: 0xc84b31, fog: 0x8a2a2a, ambient: 0xd4734a, neon: 0.6 },
  night: { sky: 0x0a0a1a, fog: 0x050510, ambient: 0x111133, neon: 1.0 }
};
const TC = TIME_COLORS[TIME_STATE];

// ─── SETUP ───
const scene = new THREE.Scene();
scene.background = new THREE.Color(TC.sky);
scene.fog = new THREE.FogExp2(TC.fog, 0.0035);

const camera = new THREE.PerspectiveCamera(55, window.innerWidth / window.innerHeight, 0.1, 200);
camera.position.set(28, 22, 38);
camera.lookAt(0, 0, 0);

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.2;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.prepend(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.04;
controls.maxPolarAngle = Math.PI / 2.1;
controls.minDistance = 8;
controls.maxDistance = 80;
controls.target.set(0, 2, 0);
controls.autoRotate = true;
controls.autoRotateSpeed = 0.15;

// ─── COMPOSER ───
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.5, 0.2, 0.1);
composer.addPass(bloom);
composer.addPass(new OutputPass());

// ─── LIGHTS ───
const ambient = new THREE.AmbientLight(TC.ambient, 0.4);
scene.add(ambient);

const hemi = new THREE.HemisphereLight(TC.sky, 0x222244, 0.5);
scene.add(hemi);

const dirLight = new THREE.DirectionalLight(IS_NIGHT ? 0x4466aa : 0xffeedd, IS_NIGHT ? 0.2 : 1.2);
dirLight.position.set(20, 30, 10);
dirLight.castShadow = true;
dirLight.shadow.mapSize.set(1024, 1024);
dirLight.shadow.camera.near = 1;
dirLight.shadow.camera.far = 60;
dirLight.shadow.camera.left = -30;
dirLight.shadow.camera.right = 30;
dirLight.shadow.camera.top = 30;
dirLight.shadow.camera.bottom = -30;
scene.add(dirLight);

// ─── GROUND ───
const groundGeo = new THREE.PlaneGeometry(100, 100);
const groundMat = new THREE.MeshStandardMaterial({
  color: 0x0a0a12,
  roughness: 0.3,
  metalness: 0.8,
});
const ground = new THREE.Mesh(groundGeo, groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// ─── BUILDINGS ───
const buildingColors = [0x1a1a2e, 0x16213e, 0x0f3460, 0x1a1a2e, 0x0a0a1a];
const neonColors = [0xff00ff, 0x00f5ff, 0x39ff14, 0xff6600, 0xaa00ff];

function createBuilding(x, z, w, h, d) {
  const geo = new THREE.BoxGeometry(w, h, d);
  const mat = new THREE.MeshStandardMaterial({
    color: buildingColors[Math.floor(Math.random() * buildingColors.length)],
    roughness: 0.5,
    metalness: 0.3,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, h / 2, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  scene.add(mesh);
  return mesh;
}

function createNeonStrip(x, z, yOffset, color, width) {
  const geo = new THREE.BoxGeometry(width || 3, 0.08, 0.15);
  const mat = new THREE.MeshBasicMaterial({ color });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, yOffset, z);
  scene.add(mesh);

  const light = new THREE.PointLight(color, 0.4, 4);
  light.position.set(x, yOffset, z);
  scene.add(light);
  return mesh;
}

function createWindowLight(x, z, y, color) {
  const geo = new THREE.PlaneGeometry(0.6, 0.8);
  const mat = new THREE.MeshBasicMaterial({
    color: color || 0xffaa33,
    transparent: true,
    opacity: 0.6 + Math.random() * 0.4,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.lookAt(camera.position);
  scene.add(mesh);
  return mesh;
}

function createLEDPanel(x, z, y, color) {
  const geo = new THREE.PlaneGeometry(2.5, 0.8);
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 32;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#000';
  ctx.fillRect(0, 0, 128, 32);
  ctx.fillStyle = '#' + new THREE.Color(color).getHexString();
  ctx.font = '18px monospace';
  ctx.fillText('NEUROGRID', 12, 22);
  const tex = new THREE.CanvasTexture(canvas);
  const mat = new THREE.MeshStandardMaterial({ map: tex, emissive: color, emissiveIntensity: 1 });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  scene.add(mesh);
  return mesh;
}

// City layout
const BUILDINGS = [];
const CITY_RADIUS = 32;
const NUM_BUILDINGS = 100;

for (let i = 0; i < NUM_BUILDINGS; i++) {
  const angle = Math.random() * Math.PI * 2;
  const radius = 2.5 + Math.random() * (CITY_RADIUS - 2.5);
  const x = Math.cos(angle) * radius;
  const z = Math.sin(angle) * radius;

  if (radius < 4) continue;

  const w = 1.0 + Math.random() * 2.2;
  const h = 2.0 + Math.random() * 8;
  const d = 1.0 + Math.random() * 2.2;
  const building = createBuilding(x, z, w, h, d);

  const neonOn = Math.random() < 0.3;
  if (neonOn) {
    const nc = neonColors[Math.floor(Math.random() * neonColors.length)];
    createNeonStrip(x, z + d / 2 + 0.05, 0.5 + Math.random() * h * 0.6, nc, w * 0.6);
  }

  if (Math.random() < 0.5) {
    const ledColor = neonColors[Math.floor(Math.random() * neonColors.length)];
    createLEDPanel(x, z + d / 2 + 0.05, 0.3 + Math.random() * h * 0.5, ledColor);
  }

  for (let wy = 0.6; wy < h; wy += 1.0) {
    createWindowLight(x + (Math.random() - 0.5) * w * 0.5, z + d / 2 + 0.02, wy, Math.random() < 0.7 ? 0xffdd66 : 0x44ddff);
  }
  BUILDINGS.push({ mesh: building, w, h, d, x, z });
}

// ─── CENTRAL CORE PLAZA ───
for (let i = 0; i < 16; i++) {
  const a = (i / 16) * Math.PI * 2;
  const r = 3.5 + Math.random() * 1.5;
  const px = Math.cos(a) * r;
  const pz = Math.sin(a) * r;
  const pillar = new THREE.Mesh(
    new THREE.CylinderGeometry(0.15, 0.2, 0.5, 6),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff })
  );
  pillar.position.set(px, 0.25, pz);
  scene.add(pillar);
  const pl = new THREE.PointLight(0x00f5ff, 0.3, 2);
  pl.position.set(px, 0.5, pz);
  scene.add(pl);
}

// ─── NEURAL CORE ───
const coreGroup = new THREE.Group();
coreGroup.position.set(0, 5, 0);
scene.add(coreGroup);

const coreMat = new THREE.MeshPhysicalMaterial({
  color: 0x00f5ff,
  emissive: 0x00f5ff,
  emissiveIntensity: 0.4,
  metalness: 0.9,
  roughness: 0.1,
  transparent: true,
  opacity: 0.85,
});

const coreSphere = new THREE.Mesh(new THREE.IcosahedronGeometry(1.8, 2), coreMat);
coreSphere.castShadow = true;
coreGroup.add(coreSphere);

const innerCore = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.2, 1),
  new THREE.MeshBasicMaterial({
    color: 0x39ff14,
    transparent: true,
    opacity: 0.3,
    wireframe: true,
  })
);
coreGroup.add(innerCore);

// Orbit rings
function createOrbitRing(radius, color, tiltX, tiltZ) {
  const curve = new THREE.EllipseCurve(0, 0, radius, radius, 0, Math.PI * 2, false, 0);
  const points = curve.getPoints(48);
  const geo = new THREE.BufferGeometry().setFromPoints(points.map(p => new THREE.Vector3(p.x, 0, p.y)));
  const mat = new THREE.LineBasicMaterial({ color, transparent: true, opacity: 0.6 });
  const line = new THREE.Line(geo, mat);
  line.rotation.x = tiltX || 0;
  line.rotation.z = tiltZ || 0;
  return line;
}

const ring1 = createOrbitRing(2.8, 0x00f5ff, Math.PI * 0.3, 0);
const ring2 = createOrbitRing(3.2, 0xff00ff, Math.PI * 0.7, Math.PI * 0.2);
const ring3 = createOrbitRing(2.4, 0x39ff14, Math.PI * 0.1, Math.PI * 0.8);
coreGroup.add(ring1, ring2, ring3);

// Neural particles
const NEURAL_PARTICLE_COUNT = 300;
const npGeo = new THREE.BufferGeometry();
const npPos = new Float32Array(NEURAL_PARTICLE_COUNT * 3);
const npSizes = new Float32Array(NEURAL_PARTICLE_COUNT);
for (let i = 0; i < NEURAL_PARTICLE_COUNT; i++) {
  const theta = Math.random() * Math.PI * 2;
  const phi = Math.acos(2 * Math.random() - 1);
  const r = 1.5 + Math.random() * 2.5;
  npPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
  npPos[i * 3 + 1] = r * Math.cos(phi);
  npPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
  npSizes[i] = 0.02 + Math.random() * 0.06;
}
npGeo.setAttribute('position', new THREE.BufferAttribute(npPos, 3));
npGeo.setAttribute('size', new THREE.BufferAttribute(npSizes, 1));

const npMat = new THREE.PointsMaterial({
  color: 0x39ff14,
  size: 0.06,
  transparent: true,
  opacity: 0.8,
  blending: THREE.AdditiveBlending,
});
const neuralParticles = new THREE.Points(npGeo, npMat);
coreGroup.add(neuralParticles);

// ─── AGENTS ───
const AGENTS = [];
const AGENT_COUNT = 42;

function createAgent() {
  const group = new THREE.Group();

  const bodyMat = new THREE.MeshStandardMaterial({
    color: neonColors[Math.floor(Math.random() * neonColors.length)],
    emissive: 0x222244,
    emissiveIntensity: 0.1,
    roughness: 0.3,
    metalness: 0.5,
  });

  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.35, 0.15), bodyMat);
  torso.position.y = 0.4;
  group.add(torso);

  const head = new THREE.Mesh(
    new THREE.SphereGeometry(0.1, 6, 6),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.7 })
  );
  head.position.y = 0.65;
  group.add(head);

  const visor = new THREE.Mesh(
    new THREE.BoxGeometry(0.12, 0.03, 0.02),
    new THREE.MeshBasicMaterial({ color: 0x39ff14 })
  );
  visor.position.set(0, 0.63, 0.1);
  group.add(visor);

  const glow = new THREE.PointLight(0x00f5ff, 0.15, 1.5);
  glow.position.y = 0.4;
  group.add(glow);

  const angle = Math.random() * Math.PI * 2;
  const dist = 3 + Math.random() * (CITY_RADIUS - 3);

  return {
    group,
    state: 'walking',
    target: new THREE.Vector3(),
    speed: 0.3 + Math.random() * 0.3,
    stateTimer: 0,
    pos: new THREE.Vector3(Math.cos(angle) * dist, 0, Math.sin(angle) * dist),
  };
}

function initAgent(a) {
  a.group.position.copy(a.pos);
  pickNewTarget(a);
  scene.add(a.group);
}

function pickNewTarget(agent) {
  const angle = Math.random() * Math.PI * 2;
  const dist = 2 + Math.random() * (CITY_RADIUS - 2);
  agent.target.set(Math.cos(angle) * dist, 0, Math.sin(angle) * dist);
  agent.state = 'walking';
  agent.stateTimer = 2 + Math.random() * 5;
}

for (let i = 0; i < AGENT_COUNT; i++) {
  const a = createAgent();
  initAgent(a);
  AGENTS.push(a);
}

// ─── BRAIN SYNC ───
const BRAIN_AGENTS = [];
let brainToolCount = 0;
let focusText = '';
let brainOnline = false;

async function syncBrain() {
  const status = await fetchBrainStatus();
  if (status) {
    brainOnline = true;
    brainToolCount = status.stats?.total || 0;
    focusText = status.current_focus?.focus || '';
  } else {
    brainOnline = false;
  }

  const agents = await fetchBrainAgents();
  const currentIds = new Set(BRAIN_AGENTS.map(a => a.agent.id));
  const newIds = new Set(agents.map(a => a.id));

  for (const agent of agents) {
    if (!currentIds.has(agent.id)) {
      const mesh = createAgentMesh(agent, BRAIN_AGENTS.length);
      const brainAgent = {
        group: mesh.group,
        agent: mesh.agent,
        state: 'walking',
        target: new THREE.Vector3(),
        speed: mesh.speed || (0.2 + Math.random() * 0.3),
        stateTimer: 0,
        pos: new THREE.Vector3(
          (Math.random() - 0.5) * 30,
          0,
          (Math.random() - 0.5) * 30
        ),
        isBrain: true,
      };
      brainAgent.group.position.copy(brainAgent.pos);
      pickNewTarget(brainAgent);
      scene.add(brainAgent.group);
      BRAIN_AGENTS.push(brainAgent);
      AGENTS.push(brainAgent);
    }
  }

  for (let i = BRAIN_AGENTS.length - 1; i >= 0; i--) {
    const ba = BRAIN_AGENTS[i];
    if (!newIds.has(ba.agent.id)) {
      scene.remove(ba.group);
      const idx = AGENTS.indexOf(ba);
      if (idx >= 0) AGENTS.splice(idx, 1);
      BRAIN_AGENTS.splice(i, 1);
    }
  }
}

syncBrain();
setInterval(syncBrain, 15000);

// ─── SUGGESTION POLLING ───
async function pollSuggestions() {
  const data = await fetchSuggestions('all', 2);
  if (!data) return;
  for (const [agentKey, sgs] of Object.entries(data)) {
    const count = sgs ? sgs.length : 0;
    for (const ba of BRAIN_AGENTS) {
      if (ba.agent.role && ba.agent.role.toLowerCase() === agentKey.toLowerCase()) {
        ba.suggestionCount = count;
      }
    }
  }
}
pollSuggestions();
setInterval(pollSuggestions, 20000);

// ─── PEER DISTRICTS ───
const PEER_DISTRICTS = [];

async function syncPeers() {
  const peers = await fetchPeers();
  const currentIds = new Set(PEER_DISTRICTS.map(d => d.peer.hostname));
  const newIds = new Set(peers.map(p => p.hostname));

  for (const peer of peers) {
    if (!currentIds.has(peer.hostname)) {
      const district = createRemoteDistrict(peer, PEER_DISTRICTS.length);
      let yPos = 0;
      // Try to find ground height
      scene.add(district.group);
      PEER_DISTRICTS.push(district);
    }
  }

  for (let i = PEER_DISTRICTS.length - 1; i >= 0; i--) {
    if (!newIds.has(PEER_DISTRICTS[i].peer.hostname)) {
      scene.remove(PEER_DISTRICTS[i].group);
      PEER_DISTRICTS.splice(i, 1);
    }
  }
}

syncPeers();
setInterval(syncPeers, 30000);

// ─── RAIN ───
const RAIN_COUNT = 2000;
const rainGeo = new THREE.BufferGeometry();
const rainPos = new Float32Array(RAIN_COUNT * 3);
const rainVel = new Float32Array(RAIN_COUNT);
for (let i = 0; i < RAIN_COUNT; i++) {
  rainPos[i * 3] = (Math.random() - 0.5) * 80;
  rainPos[i * 3 + 1] = Math.random() * 25;
  rainPos[i * 3 + 2] = (Math.random() - 0.5) * 80;
  rainVel[i] = 0.2 + Math.random() * 0.3;
}
rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
const rainMat = new THREE.PointsMaterial({
  color: 0x88bbff,
  size: 0.08,
  transparent: true,
  opacity: IS_NIGHT ? 0.6 : 0.3,
  blending: THREE.AdditiveBlending,
  depthWrite: false,
});
const rainSystem = new THREE.Points(rainGeo, rainMat);
scene.add(rainSystem);

// ─── FLOATING HOLOGRAMS ───
const HOLOGRAMS = [];
function createHologram(x, z, y) {
  const geo = new THREE.PlaneGeometry(1.2, 1.0);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xff00ff,
    transparent: true,
    opacity: 0.15,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.position.set(x, y, z);
  mesh.userData = { rotSpeed: 0.3 + Math.random() * 0.5, floatPhase: Math.random() * Math.PI * 2, baseY: y };
  scene.add(mesh);
  return mesh;
}

for (let i = 0; i < 12; i++) {
  const a = Math.random() * Math.PI * 2;
  const r = 4 + Math.random() * 15;
  HOLOGRAMS.push(createHologram(Math.cos(a) * r, Math.sin(a) * r, 4 + Math.random() * 5));
}

// ─── TRAFFIC DRONES ───
const DRONES = [];
for (let i = 0; i < 8; i++) {
  const dg = new THREE.Group();
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(0.6, 0.1, 0.4),
    new THREE.MeshBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.6 })
  );
  dg.add(body);
  const light = new THREE.PointLight(0x00f5ff, 0.15, 3);
  dg.add(light);
  const a = Math.random() * Math.PI * 2;
  const r = 6 + Math.random() * 12;
  dg.position.set(Math.cos(a) * r, 6 + Math.random() * 4, Math.sin(a) * r);
  dg.userData = {
    angle: a,
    radius: r,
    height: dg.position.y,
    speed: 0.1 + Math.random() * 0.15,
  };
  scene.add(dg);
  DRONES.push(dg);
}

// ─── SKY BRIDGES ───
function createSkyBridge(angle, r1, r2, y) {
  const points = [];
  const segments = 12;
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const a = angle + t * 0.15;
    const r = r1 + (r2 - r1) * t;
    points.push(new THREE.Vector3(Math.cos(a) * r, y + Math.sin(t * Math.PI) * 0.5, Math.sin(a) * r));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({ color: 0x00f5ff, transparent: true, opacity: 0.2 });
  return new THREE.Line(geo, mat);
}

for (let i = 0; i < 6; i++) {
  const a = (i / 6) * Math.PI * 2;
  scene.add(createSkyBridge(a, 3, 8 + Math.random() * 4, 5 + Math.random() * 3));
}

// ─── HUD ───
const hudTime = document.getElementById('local-time');
const hudWeather = document.getElementById('weather-state');
const hudCore = document.getElementById('core-activity');
const hudPop = document.getElementById('pop-count');
const hudStatus = document.getElementById('sys-status');
const bootScreen = document.getElementById('boot-screen');

function updateHUD() {
  const now = new Date();
  hudTime.textContent = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  hudWeather.textContent = WEATHER.toUpperCase();
  const coreActivity = 40 + Math.sin(CLOCK.getElapsedTime() * 0.5) * 30 + Math.sin(CLOCK.getElapsedTime() * 1.3) * 15;
  hudCore.textContent = Math.abs(coreActivity).toFixed(0) + '%';
  const brainStatus = brainOnline ? `BRAIN ${brainToolCount}t` : 'BRAIN OFFLINE';
  const meshStatus = PEER_DISTRICTS.length > 0 ? `MESH ${PEER_DISTRICTS.filter(d => d.online).length}/${PEER_DISTRICTS.length}` : '';
  const tickStatus = worldBars > 0 ? ` | ${worldBars}bars` : '';
  hudStatus.textContent = `${TIME_STATE.toUpperCase()} | ${brainStatus}${meshStatus ? ' | ' + meshStatus : ''}${tickStatus}`;
}

// ─── BOOT SCREEN ───
setTimeout(() => {
  bootScreen.classList.add('hidden');
}, 3200);

// ─── AUDIO ───
let audioActive = false;

window.initAudio = async function(mode) {
  await audio.init();
  if (mode === 'generate') {
    audio.startAmbientDnB();
    audioActive = true;
  } else {
    await audio.startMicInput();
    audioActive = true;
  }
  document.getElementById('audio-btn')?.classList.add('active');
  document.getElementById('audio-btn')?.textContent = '🔊 BASS LIVE';
};

// ─── RESIZE ───
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
});

// ─── NEON PULSE NETWORK ───
const pulseLines = [];
function createPulseLine(angle) {
  const points = [];
  for (let r = 1; r < 20; r += 0.5) {
    points.push(new THREE.Vector3(Math.cos(angle) * r, 0.02, Math.sin(angle) * r));
  }
  const geo = new THREE.BufferGeometry().setFromPoints(points);
  const mat = new THREE.LineBasicMaterial({
    color: 0x39ff14,
    transparent: true,
    opacity: 0,
  });
  const line = new THREE.Line(geo, mat);
  scene.add(line);
  return { line, angle, phase: Math.random() * Math.PI * 2 };
}

for (let i = 0; i < 24; i++) {
  pulseLines.push(createPulseLine((i / 24) * Math.PI * 2));
}

// ─── ANIMATION ───
let elapsed = 0;

function animate() {
  requestAnimationFrame(animate);
  const dt = CLOCK.getDelta();
  elapsed += dt;

  // Neural core
  coreSphere.rotation.y += dt * 0.3;
  coreSphere.rotation.x = Math.sin(elapsed * 0.2) * 0.1;
  innerCore.rotation.y += dt * -0.5;
  innerCore.rotation.x += dt * 0.2;
  ring1.rotation.y += dt * 0.15;
  ring1.rotation.x = Math.PI * 0.3 + Math.sin(elapsed * 0.1) * 0.05;
  ring2.rotation.y += dt * -0.1;
  ring3.rotation.z += dt * 0.12;

  // Audio analysis
  if (audioActive) {
    audio.analyze();
  }
  const bassBoost = audioActive ? audio.getBass() * 2 : 0;
  const energyBoost = audioActive ? audio.getEnergy() * 1.5 : 0;
  const highBoost = audioActive ? audio.getHigh() * 1.5 : 0;
  const hasBeat = audioActive && audio.hasBeat();

  const tickPulse = Math.sin(worldPhase * Math.PI * 2) * 0.2 + 0.3;
  const corePulse = 0.3 + Math.sin(elapsed * 0.8) * 0.15 + Math.sin(elapsed * 2.1) * 0.05 + bassBoost * 0.8 + tickPulse * 0.3;
  coreMat.emissiveIntensity = (corePulse + (hasBeat ? 0.5 : 0)) * (IS_NIGHT ? 1.5 : 0.6);
  neuralParticles.rotation.y += dt * (0.05 + highBoost * 0.05);

  // Bloom reacts to energy
  const baseBloom = IS_NIGHT ? 0.8 : (IS_SUNSET ? 0.6 : 0.35);
  bloom.strength = Math.min(1.2, baseBloom + energyBoost * 0.3 + (hasBeat ? 0.2 : 0));

  // Rain
  if (WEATHER === 'rain' || WEATHER === 'storm') {
    const rp = rainSystem.geometry.attributes.position.array;
    const intensity = WEATHER === 'storm' ? 1.2 : 0.7;
    for (let i = 0; i < RAIN_COUNT; i++) {
      rp[i * 3 + 1] -= rainVel[i] * intensity;
      rp[i * 3] += Math.sin(elapsed + i) * 0.002;
      if (rp[i * 3 + 1] < -1) {
        rp[i * 3 + 1] = 20 + Math.random() * 5;
        rp[i * 3] = (Math.random() - 0.5) * 80;
        rp[i * 3 + 2] = (Math.random() - 0.5) * 80;
      }
    }
    rainSystem.geometry.attributes.position.needsUpdate = true;
    rainMat.opacity = 0.5 * intensity;
  } else {
    rainMat.opacity = 0;
  }

  // Agents
  for (const a of AGENTS) {
    a.stateTimer -= dt;
    if (a.stateTimer <= 0) {
      const states = ['walking', 'scanning', 'observing'];
      a.state = states[Math.floor(Math.random() * states.length)];
      a.stateTimer = 1 + Math.random() * 4;
      if (a.state === 'walking') pickNewTarget(a);
    }

    if (a.state === 'walking') {
      const dir = new THREE.Vector3().copy(a.target).sub(a.pos);
      const dist = dir.length();
      if (dist > 0.3) {
        dir.normalize();
        const speedMod = audioActive ? 1 + highBoost * 0.5 + (hasBeat ? 0.3 : 0) : 1;
        a.pos.x += dir.x * a.speed * dt * speedMod;
        a.pos.z += dir.z * a.speed * dt * speedMod;
        a.group.position.copy(a.pos);
        a.group.lookAt(a.pos.x + dir.x, 0, a.pos.z + dir.z);
      } else {
        pickNewTarget(a);
      }
    }

    // Suggestion activity pulse for brain agents
    if (a.isBrain && a.suggestionCount > 0) {
      const pulse = Math.sin(elapsed * 2.5 + (a.agent.id ? a.agent.id.length : 0)) * 0.5 + 0.5;
      if (a.ringMat) {
        a.ringMat.opacity = pulse * 0.8;
        a.ringMat.color.set(a.color || 0x00f5ff);
      }
      if (a.glow) {
        a.glow.intensity = 0.1 + pulse * 0.4;
      }
    } else if (a.ringMat) {
      a.ringMat.opacity = 0;
    }
  }

  // Holograms
  for (const h of HOLOGRAMS) {
    h.rotation.y += dt * h.userData.rotSpeed;
    h.position.y = h.userData.baseY + Math.sin(elapsed * 0.5 + h.userData.floatPhase) * 0.3;
    const audioFlash = hasBeat ? 0.4 : 0;
    h.material.opacity = 0.1 + Math.sin(elapsed * 0.7 + h.userData.floatPhase) * 0.05 + audioFlash;
    h.scale.setScalar(1 + (hasBeat ? 0.1 : 0) + bassBoost * 0.08);
  }

  // Drones
  for (const d of DRONES) {
    const ud = d.userData;
    ud.angle += ud.speed * dt;
    d.position.x = Math.cos(ud.angle) * ud.radius;
    d.position.z = Math.sin(ud.angle) * ud.radius;
    d.position.y = ud.height + Math.sin(elapsed * 0.3 + ud.angle) * 0.4;
    d.rotation.z = Math.sin(elapsed * 0.5 + ud.angle) * 0.1;
  }

  // Peer districts
  for (const d of PEER_DISTRICTS) {
    const pulse = Math.sin(elapsed * 0.8 + d.angle) * 0.5 + 0.5;
    if (d.online !== d.peer.online) {
      d.online = d.peer.online;
      d.ringMat.opacity = d.online ? 0.4 : 0.1;
      d.glowMat.color.set(d.online ? d.color : 0x444444);
      d.glowMat.opacity = d.online ? 0.8 : 0.3;
    }
    if (d.online) {
      d.ringMat.opacity = 0.2 + pulse * 0.4;
      d.beam.intensity = 0.1 + pulse * 0.3;
      d.glow.scale.setScalar(1 + Math.sin(elapsed * 1.5 + d.angle) * 0.3);
    }
    d.group.position.y = Math.sin(elapsed * 0.15 + d.angle) * 0.3;
  }

  // Pulse network
  for (const pl of pulseLines) {
    const phase = (elapsed * 0.4 + pl.phase) % (Math.PI * 2);
    const opacity = Math.max(0, Math.sin(phase));
    pl.line.material.opacity = opacity * 0.4;
  }

  // HUD
  updateHUD();
  controls.update();
  composer.render();
}



animate();

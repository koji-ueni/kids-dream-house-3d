import * as THREE from 'three';
import { buildHouseScene, createCharacter, INTERIOR_STYLES } from './houseBuilder.js';

// =========================================================================
// 1. EXTERNAL AI PROMPT & SAMPLE JSON DATA
// =========================================================================
const EXTERNAL_AI_PROMPT = `あなたは子どもの描いた絵から3Dの家データを設計する建築アシスタントです。
添付された「子どもが描いた家の絵」をよく観察し、その特徴（形・階数・屋根の形・外壁の質感・色・窓やドアの数と位置・煙突・庭の要素など）を以下のJSONフォーマットに変換して出力してください。

【出力ルール】
- 必ず有効なJSONのみを \`\`\`json ... \`\`\` のコードブロックで出力してください。
- 絵に描かれていない項目は、絵の雰囲気に合う楽しい値を選んで補完してください。
- 色はすべて "#RRGGBB" 形式の16進数カラーコードにしてください。

【JSONスキーマ】
{
  "title": "家の名前（子どもが喜ぶ日本語タイトル）",
  "description": "絵から読み取った特徴のひとこと説明",
  "structure": {
    "width": 10,              // 横幅: 6〜16 の数値
    "depth": 8,               // 奥行き: 6〜14 の数値
    "floors": 2,              // 階数: 1〜3 の整数
    "roofType": "gable",      // "gable"(三角屋根) | "pyramid"(とんがり屋根) | "flat"(平屋根) | "castle"(お城風)
    "wallMaterial": "plaster",// "plaster"(塗り壁) | "brick"(レンガ) | "wood"(木目)
    "chimney": true,          // 煙突の有無: true | false
    "balcony": true           // バルコニーの有無: true | false
  },
  "openings": {
    "doorPosition": "center", // "center" | "left" | "right"
    "doorStyle": "arch",      // "normal" | "arch" | "double"
    "windows": [
      { "side": "front", "floor": 1, "count": 2, "shape": "square" },
      { "side": "front", "floor": 2, "count": 3, "shape": "round" },
      { "side": "left",  "floor": 1, "count": 2, "shape": "square" },
      { "side": "right", "floor": 1, "count": 2, "shape": "square" },
      { "side": "back",  "floor": 1, "count": 2, "shape": "square" }
    ]
  },
  "colors": {
    "wall": "#FFF3D6",
    "roof": "#E85D5D",
    "door": "#8B5A2B",
    "windowFrame": "#FFFFFF"
  },
  "interior": {
    "style": "natural", // "natural"(木目) | "pop"(カラフル) | "princess"(ゆめかわ) | "modern"(モダン)
    "rooms": ["living", "kitchen", "bedroom", "playroom"]
  },
  "garden": {
    "style": "flower",  // "flower"(お花畑) | "forest"(森) | "pool"(プール) | "park"(公園) | "none"(なし)
    "extras": ["trees", "flowers", "fence", "pathway"]
  }
}`;

const SAMPLE_HOUSES = [
  {
    label: '🌈 さんかくおうち',
    data: {
      title: 'にじいろのさんかくおうち',
      description: 'あかい三角屋根と煙突、お花がいっぱいの元気なおうち',
      structure: { width: 10, depth: 8, floors: 2, roofType: 'gable', wallMaterial: 'plaster', chimney: true, balcony: true },
      openings: {
        doorPosition: 'center',
        doorStyle: 'arch',
        windows: [
          { side: 'front', floor: 1, count: 2, shape: 'square' },
          { side: 'front', floor: 2, count: 3, shape: 'round' },
          { side: 'left', floor: 1, count: 2, shape: 'square' },
          { side: 'right', floor: 1, count: 2, shape: 'square' },
          { side: 'back', floor: 1, count: 2, shape: 'square' }
        ]
      },
      colors: { wall: '#FFF4D9', roof: '#E85A4F', door: '#8D5524', windowFrame: '#FFFFFF' },
      interior: { style: 'natural', rooms: ['living', 'kitchen', 'bedroom', 'playroom'] },
      garden: { style: 'flower', extras: ['trees', 'flowers', 'fence', 'pathway'] }
    }
  },
  {
    label: '👑 おひめさまのお城',
    data: {
      title: 'ピンクのゆめかわお城',
      description: '4つの塔とキラキラのゆめかわ内装があるお城のおうち',
      structure: { width: 12, depth: 10, floors: 2, roofType: 'castle', wallMaterial: 'brick', chimney: false, balcony: true },
      openings: {
        doorPosition: 'center',
        doorStyle: 'double',
        windows: [
          { side: 'front', floor: 1, count: 2, shape: 'arch' },
          { side: 'front', floor: 2, count: 3, shape: 'arch' },
          { side: 'left', floor: 1, count: 2, shape: 'arch' },
          { side: 'right', floor: 1, count: 2, shape: 'arch' },
          { side: 'back', floor: 1, count: 2, shape: 'arch' }
        ]
      },
      colors: { wall: '#FFE6F0', roof: '#C77DFF', door: '#FF85B3', windowFrame: '#FFF0F6' },
      interior: { style: 'princess', rooms: ['living', 'bedroom', 'playroom'] },
      garden: { style: 'flower', extras: ['flowers', 'pathway', 'fence'] }
    }
  },
  {
    label: '🏊 プールつきモダン',
    data: {
      title: 'プールつきひみつきち',
      description: 'ひろい屋上と青いプールがある2階だてのおうち',
      structure: { width: 12, depth: 9, floors: 2, roofType: 'flat', wallMaterial: 'plaster', chimney: false, balcony: true },
      openings: {
        doorPosition: 'left',
        doorStyle: 'normal',
        windows: [
          { side: 'front', floor: 1, count: 2, shape: 'square' },
          { side: 'front', floor: 2, count: 3, shape: 'square' },
          { side: 'left', floor: 1, count: 2, shape: 'square' },
          { side: 'right', floor: 1, count: 2, shape: 'square' }
        ]
      },
      colors: { wall: '#F0F7FF', roof: '#3A86FF', door: '#FFBE0B', windowFrame: '#2B2D42' },
      interior: { style: 'modern', rooms: ['living', 'kitchen', 'bedroom'] },
      garden: { style: 'pool', extras: ['trees', 'pathway'] }
    }
  },
  {
    label: '🌲 もりのとんがり家',
    data: {
      title: 'もりのとんがりハウス',
      description: '大きな木にかこまれた3階だての木のおうち',
      structure: { width: 9, depth: 9, floors: 3, roofType: 'pyramid', wallMaterial: 'wood', chimney: true, balcony: false },
      openings: {
        doorPosition: 'center',
        doorStyle: 'arch',
        windows: [
          { side: 'front', floor: 1, count: 2, shape: 'round' },
          { side: 'front', floor: 2, count: 2, shape: 'round' },
          { side: 'front', floor: 3, count: 1, shape: 'round' },
          { side: 'left', floor: 1, count: 2, shape: 'square' },
          { side: 'right', floor: 1, count: 2, shape: 'square' }
        ]
      },
      colors: { wall: '#EED6B7', roof: '#2D6A4F', door: '#6F4E37', windowFrame: '#D4A373' },
      interior: { style: 'pop', rooms: ['living', 'playroom', 'bedroom'] },
      garden: { style: 'forest', extras: ['trees', 'pathway'] }
    }
  }
];

const COLOR_PRESETS = [
  { name: 'いちごミルク', wall: '#FFF0F3', roof: '#FF5C8A', door: '#C9184A', windowFrame: '#FFFFFF' },
  { name: 'ナチュラル木目', wall: '#FFF6E5', roof: '#D96B43', door: '#7F4F24', windowFrame: '#FFFFFF' },
  { name: 'そらいろマリン', wall: '#F0F8FF', roof: '#219EBC', door: '#023047', windowFrame: '#FFFFFF' },
  { name: 'もりのこびと', wall: '#F4F1DE', roof: '#3D8361', door: '#6F4E37', windowFrame: '#E9C46A' }
];

const GARDEN_STYLES = [
  { id: 'flower', name: '🌷 お花畑' },
  { id: 'forest', name: '🌲 もりと木' },
  { id: 'pool', name: '🏊 プール付き' },
  { id: 'park', name: '🎠 公園ふう' },
  { id: 'none', name: '🌿 しばふのみ' }
];

const TIME_PRESETS = {
  day: {
    sky: '#8ecae6',
    fog: '#b8e0f5',
    sunColor: '#fff9eb',
    sunIntensity: 2.2,
    sunPos: [18, 28, 16],
    hemiSky: '#a8d8ff',
    hemiGround: '#5a8f49',
    hemiIntensity: 0.9,
    indoorIntensity: 0.35,
    bulbEmissive: 0.15
  },
  sunset: {
    sky: '#f4a261',
    fog: '#f6bd86',
    sunColor: '#ff8c42',
    sunIntensity: 1.9,
    sunPos: [-26, 10, 14],
    hemiSky: '#ffb5a7',
    hemiGround: '#4a4e69',
    hemiIntensity: 0.65,
    indoorIntensity: 2.2,
    bulbEmissive: 1.2
  },
  night: {
    sky: '#0f172a',
    fog: '#1e293b',
    sunColor: '#93c5fd',
    sunIntensity: 0.45,
    sunPos: [-14, 22, -14],
    hemiSky: '#334155',
    hemiGround: '#0f172a',
    hemiIntensity: 0.35,
    indoorIntensity: 4.5,
    bulbEmissive: 2.0
  }
};

// =========================================================================
// 2. APPLICATION STATE & THREE.JS SETUP
// =========================================================================
let houseData = structuredClone(SAMPLE_HOUSES[0].data);
let viewMode = 'orbit'; // 'orbit' | 'tps' | 'fps'
let timeOfDay = 'day';  // 'day' | 'sunset' | 'night'
let cutaway = false;
let currentFloor = 1;

const orbit = { yaw: 0.55, pitch: 0.42, dist: 23, targetY: 2.8 };
const player = { x: 0, y: 0, z: 9.8, yaw: Math.PI, speed: 5.5, walkPhase: 0, moving: false };
const keys = {};

const canvas = document.getElementById('gl-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(52, 1, 0.15, 180);

// Lights
const hemiLight = new THREE.HemisphereLight('#a8d8ff', '#5a8f49', 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff9eb', 2.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 80;
const d = 24;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Character
const character = createCharacter();
scene.add(character.group);

// Smoke particles
const smokePuffs = [];
const smokeGeo = new THREE.SphereGeometry(0.28, 8, 8);
const smokeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, roughness: 1 });
for (let i = 0; i < 6; i++) {
  const puff = new THREE.Mesh(smokeGeo, smokeMat);
  puff.visible = false;
  scene.add(puff);
  smokePuffs.push({ mesh: puff, phase: i / 6 });
}

let houseGroup = null;
let indoorLights = [];
let lampBulbs = [];
let colliders = [];
let animatedDoors = [];
let stairZones = [];
let smokeAnchor = { enabled: false, x: 0, y: 0, z: 0 };
let baseH = 0.35;
let floorH = 3.2;

const pmremGenerator = new THREE.PMREMGenerator(renderer);
pmremGenerator.compileEquirectangularShader();
const envCache = {};

function getSkyAndEnv(mode) {
  if (envCache[mode]) return envCache[mode];
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  if (mode === 'sunset') {
    g.addColorStop(0.0, '#1d3557');
    g.addColorStop(0.35, '#e76f51');
    g.addColorStop(0.52, '#f4a261');
    g.addColorStop(0.62, '#e9c46a');
    g.addColorStop(1.0, '#3d405b');
  } else if (mode === 'night') {
    g.addColorStop(0.0, '#020617');
    g.addColorStop(0.45, '#0f172a');
    g.addColorStop(0.58, '#1e293b');
    g.addColorStop(1.0, '#0f172a');
  } else {
    g.addColorStop(0.0, '#219ebc');
    g.addColorStop(0.42, '#8ecae6');
    g.addColorStop(0.54, '#e0f2fe');
    g.addColorStop(0.62, '#b7e4c7');
    g.addColorStop(1.0, '#52b788');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);

  if (mode === 'night') {
    // Stars + Moon
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      const sx = (i * 79) % 512;
      const sy = (i * 37) % 110;
      const r = (i % 3 === 0) ? 1.4 : 0.8;
      ctx.fillRect(sx, sy, r, r);
    }
    ctx.beginPath();
    ctx.arc(370, 62, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#fef9c3';
    ctx.fill();
  } else {
    // Soft sun glow + fluffy clouds
    const sunX = mode === 'sunset' ? 120 : 380;
    const sunY = mode === 'sunset' ? 112 : 58;
    const rg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 38);
    rg.addColorStop(0, 'rgba(255,252,230,0.95)');
    rg.addColorStop(1, 'rgba(255,252,230,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(sunX - 40, sunY - 40, 80, 80);

    ctx.fillStyle = mode === 'sunset' ? 'rgba(255, 220, 190, 0.32)' : 'rgba(255, 255, 255, 0.55)';
    for (let i = 0; i < 12; i++) {
      const cx = (i * 53 + 20) % 512;
      const cy = 55 + (i % 4) * 16;
      ctx.beginPath();
      ctx.ellipse(cx, cy, 26, 7, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const bgTex = new THREE.CanvasTexture(c);
  bgTex.mapping = THREE.EquirectangularReflectionMapping;
  bgTex.colorSpace = THREE.SRGBColorSpace;
  const envTex = pmremGenerator.fromEquirectangular(bgTex).texture;
  envCache[mode] = { bgTex, envTex };
  return envCache[mode];
}

function applyTimeOfDay(mode) {
  timeOfDay = mode;
  const p = TIME_PRESETS[mode] || TIME_PRESETS.day;
  const { bgTex, envTex } = getSkyAndEnv(mode);
  scene.background = bgTex;
  scene.environment = envTex;
  scene.fog = new THREE.Fog(p.fog, 36, 105);
  sunLight.color.set(p.sunColor);
  sunLight.intensity = p.sunIntensity;
  sunLight.position.set(...p.sunPos);
  hemiLight.color.set(p.hemiSky);
  hemiLight.groundColor.set(p.hemiGround);
  hemiLight.intensity = p.hemiIntensity;

  for (const l of indoorLights) l.intensity = p.indoorIntensity;
  for (const b of lampBulbs) b.emissiveIntensity = p.bulbEmissive;

  ['day', 'sunset', 'night'].forEach(t => {
    const btn = document.getElementById(`time-${t}`);
    if (!btn) return;
    const active = t === mode;
    btn.className = active
      ? 'px-2 py-1 text-xs font-medium rounded-md border border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)] transition'
      : 'px-2 py-1 text-xs font-medium rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--secondary)] transition';
  });
}

function rebuildHouse() {
  if (houseGroup) {
    scene.remove(houseGroup);
  }
  const built = buildHouseScene(houseData, cutaway);
  houseGroup = built.root;
  indoorLights = built.indoorLights;
  lampBulbs = built.lampBulbs;
  colliders = built.colliders || [];
  animatedDoors = built.animatedDoors || [];
  stairZones = built.stairZones || [];
  smokeAnchor = built.smokeAnchor;
  baseH = built.baseH;
  floorH = built.floorH || 3.2;
  scene.add(houseGroup);
  applyTimeOfDay(timeOfDay);
}

// =========================================================================
// 3. RENDER LOOP & CONTROLS
// =========================================================================
let lastTime = performance.now();

function resizeRenderer() {
  const w = canvas.clientWidth;
  const h = canvas.clientHeight;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (canvas.width !== Math.floor(w * dpr) || canvas.height !== Math.floor(h * dpr)) {
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    camera.aspect = w / Math.max(1, h);
    camera.updateProjectionMatrix();
  }
}

function hitsCollider(nx, nz, floorIdx) {
  const r = 0.34;
  for (const c of colliders) {
    if (c.floor !== -1 && c.floor !== floorIdx) continue;
    if (nx + r > c.minX && nx - r < c.maxX && nz + r > c.minZ && nz - r < c.maxZ) {
      return true;
    }
  }
  return false;
}

function updateDoors(dt) {
  for (const d of animatedDoors) {
    const sameFloor = viewMode !== 'orbit' && (currentFloor - 1 === d.floor);
    const dist = Math.hypot(player.x - d.hingeX, player.z - d.hingeZ);
    const shouldOpen = sameFloor && dist < 2.6;
    const target = shouldOpen ? d.openAngle : d.closedAngle;
    d.currentAngle += (target - d.currentAngle) * Math.min(1, dt * 7);
    d.pivot.rotation.y = d.currentAngle;
  }
}

function updatePlayer(dt) {
  player.moving = false;
  const activeFloorIdx = currentFloor - 1;

  if (viewMode !== 'orbit') {
    const rotSpeed = 2.1;
    if (keys['q'] || keys['arrowleft']) player.yaw += rotSpeed * dt;
    if (keys['e'] || keys['arrowright']) player.yaw -= rotSpeed * dt;

    let forward = 0, strafe = 0;
    if (keys['w'] || keys['arrowup']) forward += 1;
    if (keys['s'] || keys['arrowdown']) forward -= 1;
    if (keys['a']) strafe += 1;
    if (keys['d']) strafe -= 1;

    if (forward !== 0 || strafe !== 0) {
      const sinY = Math.sin(player.yaw);
      const cosY = Math.cos(player.yaw);
      const dx = (sinY * forward + cosY * strafe) * player.speed * dt;
      const dz = (cosY * forward - sinY * strafe) * player.speed * dt;

      const tryX = Math.max(-32, Math.min(32, player.x + dx));
      if (!hitsCollider(tryX, player.z, activeFloorIdx)) {
        player.x = tryX;
      }
      const tryZ = Math.max(-32, Math.min(32, player.z + dz));
      if (!hitsCollider(player.x, tryZ, activeFloorIdx)) {
        player.z = tryZ;
      }

      player.walkPhase += dt * 10;
      player.moving = true;
    }
  }

  // Check walkable stairs for automatic floor climbing
  let onStairs = false;
  for (const sz of stairZones) {
    if (
      player.x >= sz.minX && player.x <= sz.maxX &&
      player.z <= sz.zStart + 0.35 && player.z >= sz.zEnd - 0.35 &&
      (activeFloorIdx === sz.fromFloor || activeFloorIdx === sz.toFloor)
    ) {
      const t = Math.max(0, Math.min(1, (sz.zStart - player.z) / (sz.zStart - sz.zEnd)));
      player.y = sz.yStart + t * (sz.yEnd - sz.yStart);
      onStairs = true;
      const nextFloor = t > 0.55 ? sz.toFloor + 1 : sz.fromFloor + 1;
      if (nextFloor !== currentFloor) {
        currentFloor = nextFloor;
        syncUI();
      }
      break;
    }
  }

  if (!onStairs) {
    const W = Number(houseData.structure?.width) || 10;
    const D = Number(houseData.structure?.depth) || 8;
    const inside = Math.abs(player.x) < W / 2 + 0.3 && Math.abs(player.z) < D / 2 + 0.3;
    const targetY = (currentFloor > 1 || inside ? baseH : 0) + (currentFloor - 1) * floorH;
    player.y += (targetY - player.y) * Math.min(1, dt * 12);
  }

  character.group.position.set(player.x, player.y, player.z);
  character.group.rotation.y = player.yaw;
  character.group.visible = viewMode !== 'fps';

  const swing = player.moving ? Math.sin(player.walkPhase) * 0.5 : 0;
  character.leftLeg.rotation.x = swing;
  character.rightLeg.rotation.x = -swing;
  character.leftArm.rotation.x = -swing * 0.8;
  character.rightArm.rotation.x = swing * 0.8;
}

function updateSmoke(dt) {
  for (const p of smokePuffs) {
    if (!smokeAnchor.enabled) {
      p.mesh.visible = false;
      continue;
    }
    p.mesh.visible = true;
    p.phase = (p.phase + dt * 0.28) % 1;
    p.mesh.position.set(
      smokeAnchor.x + Math.sin(p.phase * 5) * 0.25,
      smokeAnchor.y + p.phase * 3.2,
      smokeAnchor.z + Math.cos(p.phase * 4) * 0.2
    );
    const s = 0.6 + p.phase * 1.4;
    p.mesh.scale.set(s, s, s);
  }
}

function animate(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  resizeRenderer();
  updatePlayer(dt);
  updateDoors(dt);
  updateSmoke(dt);

  if (viewMode === 'orbit') {
    const ex = Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
    const ey = Math.sin(orbit.pitch) * orbit.dist + orbit.targetY;
    const ez = Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
    camera.position.set(ex, Math.max(0.8, ey), ez);
    camera.lookAt(0, orbit.targetY, 0);
  } else if (viewMode === 'tps') {
    const backDist = 5.4;
    const ex = player.x - Math.sin(player.yaw) * backDist;
    const ez = player.z - Math.cos(player.yaw) * backDist;
    camera.position.set(ex, player.y + 3.1, ez);
    camera.lookAt(player.x, player.y + 1.4, player.z);
  } else {
    const ex = player.x;
    const ey = player.y + 1.65;
    const ez = player.z;
    camera.position.set(ex, ey, ez);
    camera.lookAt(ex + Math.sin(player.yaw) * 3, ey - 0.06, ez + Math.cos(player.yaw) * 3);
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

// Pointer drag & wheel
let dragging = false, lastX = 0, lastY = 0;
canvas.addEventListener('pointerdown', e => {
  dragging = true; lastX = e.clientX; lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove', e => {
  if (!dragging) return;
  const dx = e.clientX - lastX, dy = e.clientY - lastY;
  lastX = e.clientX; lastY = e.clientY;
  if (viewMode === 'orbit') {
    orbit.yaw -= dx * 0.008;
    orbit.pitch = Math.max(0.08, Math.min(1.42, orbit.pitch + dy * 0.007));
  } else {
    player.yaw -= dx * 0.007;
  }
});
canvas.addEventListener('pointerup', () => { dragging = false; });
canvas.addEventListener('wheel', e => {
  if (viewMode === 'orbit') {
    e.preventDefault();
    orbit.dist = Math.max(8, Math.min(48, orbit.dist + e.deltaY * 0.02));
  }
}, { passive: false });

window.addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
  keys[e.key.toLowerCase()] = true;
});
window.addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
});

document.querySelectorAll('.dpad-btn').forEach(btn => {
  const k = btn.dataset.key;
  const on = () => { keys[k] = true; };
  const off = () => { keys[k] = false; };
  btn.addEventListener('pointerdown', on);
  btn.addEventListener('pointerup', off);
  btn.addEventListener('pointerleave', off);
  btn.addEventListener('pointercancel', off);
});

// =========================================================================
// 4. UI WIRING
// =========================================================================
function syncUI() {
  document.getElementById('overlay-title').textContent = houseData.title || 'こどもドリームハウス';
  document.getElementById('house-subtitle').textContent = houseData.description || 'JSONから建てた3Dのおうち';

  document.getElementById('color-wall').value = houseData.colors.wall || '#FFF4D9';
  document.getElementById('color-roof').value = houseData.colors.roof || '#E85A4F';
  document.getElementById('color-door').value = houseData.colors.door || '#8D5524';
  document.getElementById('color-window').value = houseData.colors.windowFrame || '#FFFFFF';

  document.getElementById('select-roof').value = houseData.structure.roofType || 'gable';
  document.getElementById('select-wall-mat').value = houseData.structure.wallMaterial || 'plaster';
  document.getElementById('select-floors').value = String(houseData.structure.floors || 1);
  document.getElementById('chk-chimney').checked = Boolean(houseData.structure.chimney);
  document.getElementById('chk-balcony').checked = Boolean(houseData.structure.balcony);

  document.querySelectorAll('[data-interior]').forEach(b => {
    b.classList.toggle('active', b.dataset.interior === houseData.interior.style);
  });
  document.querySelectorAll('[data-garden]').forEach(b => {
    b.classList.toggle('active', b.dataset.garden === houseData.garden.style);
  });

  const floors = Math.max(1, Math.min(3, Number(houseData.structure.floors) || 1));
  if (currentFloor > floors) currentFloor = 1;
  const floorWrap = document.getElementById('floor-controls');
  const floorBtns = document.getElementById('floor-buttons');
  floorWrap.classList.toggle('hidden', viewMode === 'orbit' || floors <= 1);
  floorBtns.innerHTML = '';
  for (let f = 1; f <= floors; f++) {
    const b = document.createElement('button');
    b.textContent = `${f}F`;
    b.className = `px-2 py-0.5 text-xs rounded font-semibold ${currentFloor === f ? 'bg-[var(--primary)] text-[var(--primary-foreground)]' : 'bg-[var(--secondary)] text-[var(--secondary-foreground)]'}`;
    b.onclick = () => { currentFloor = f; syncUI(); };
    floorBtns.appendChild(b);
  }

  document.getElementById('json-textarea').value = JSON.stringify(houseData, null, 2);
}

function setViewMode(mode) {
  viewMode = mode;
  ['orbit', 'tps', 'fps'].forEach(m => {
    const btn = document.getElementById(`mode-${m}`);
    const active = m === mode;
    btn.className = active
      ? 'px-2.5 py-1.5 text-xs font-medium rounded-md border border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)] transition'
      : 'px-2.5 py-1.5 text-xs font-medium rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--secondary)] transition';
  });
  document.getElementById('walk-pad').classList.toggle('hidden', mode === 'orbit');
  document.getElementById('door-badge').classList.toggle('hidden', mode === 'orbit');
  document.getElementById('overlay-hint').textContent =
    mode === 'orbit'
      ? 'ドラッグで回転 / ホイールで拡大縮小'
      : 'WASD・矢印キー・右下パッドで移動 / 玄関から中に入れます';
  syncUI();
}

document.getElementById('mode-orbit').onclick = () => setViewMode('orbit');
document.getElementById('mode-tps').onclick = () => setViewMode('tps');
document.getElementById('mode-fps').onclick = () => setViewMode('fps');
document.getElementById('time-day').onclick = () => applyTimeOfDay('day');
document.getElementById('time-sunset').onclick = () => applyTimeOfDay('sunset');
document.getElementById('time-night').onclick = () => applyTimeOfDay('night');
document.getElementById('btn-cutaway').onclick = () => {
  cutaway = !cutaway;
  document.getElementById('btn-cutaway').textContent = cutaway ? '🏠 屋根をもどす' : '✂️ 屋根をとる';
  rebuildHouse();
};

document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    const target = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    ['customize', 'json', 'prompt'].forEach(t => {
      document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== target);
    });
  };
});

// Color presets
const cpWrap = document.getElementById('color-presets');
COLOR_PRESETS.forEach(p => {
  const b = document.createElement('button');
  b.className = 'swatch-btn flex items-center gap-2 p-2 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)] text-left text-xs transition';
  b.innerHTML = `<span class="flex -space-x-1 shrink-0"><span class="w-4 h-4 rounded-full border border-black/15" style="background:${p.wall}"></span><span class="w-4 h-4 rounded-full border border-black/15" style="background:${p.roof}"></span></span><span class="truncate font-medium">${p.name}</span>`;
  b.onclick = () => {
    houseData.colors = { wall: p.wall, roof: p.roof, door: p.door, windowFrame: p.windowFrame };
    rebuildHouse(); syncUI();
  };
  cpWrap.appendChild(b);
});

['wall', 'roof', 'door', 'window'].forEach(key => {
  document.getElementById(`color-${key}`).addEventListener('input', e => {
    const field = key === 'window' ? 'windowFrame' : key;
    houseData.colors[field] = e.target.value;
    rebuildHouse();
    document.getElementById('json-textarea').value = JSON.stringify(houseData, null, 2);
  });
});

// Interior & garden patterns
const intWrap = document.getElementById('interior-patterns');
Object.entries(INTERIOR_STYLES).forEach(([id, st]) => {
  const b = document.createElement('button');
  b.dataset.interior = id;
  b.className = 'pattern-btn flex items-center gap-2 p-2 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)] text-xs font-medium transition';
  b.innerHTML = `<span class="w-3.5 h-3.5 rounded-sm shrink-0 border border-black/15" style="background:${st.sofa}"></span><span class="truncate">${st.name}</span>`;
  b.onclick = () => { houseData.interior.style = id; rebuildHouse(); syncUI(); };
  intWrap.appendChild(b);
});

const garWrap = document.getElementById('garden-patterns');
GARDEN_STYLES.forEach(g => {
  const b = document.createElement('button');
  b.dataset.garden = g.id;
  b.className = 'pattern-btn p-2 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)] text-xs font-medium text-left transition';
  b.textContent = g.name;
  b.onclick = () => { houseData.garden.style = g.id; rebuildHouse(); syncUI(); };
  garWrap.appendChild(b);
});

document.getElementById('select-roof').onchange = e => { houseData.structure.roofType = e.target.value; rebuildHouse(); syncUI(); };
document.getElementById('select-wall-mat').onchange = e => { houseData.structure.wallMaterial = e.target.value; rebuildHouse(); syncUI(); };
document.getElementById('select-floors').onchange = e => { houseData.structure.floors = Number(e.target.value); rebuildHouse(); syncUI(); };
document.getElementById('chk-chimney').onchange = e => { houseData.structure.chimney = e.target.checked; rebuildHouse(); syncUI(); };
document.getElementById('chk-balcony').onchange = e => { houseData.structure.balcony = e.target.checked; rebuildHouse(); syncUI(); };

// Sample presets
const spWrap = document.getElementById('sample-presets');
SAMPLE_HOUSES.forEach(s => {
  const b = document.createElement('button');
  b.className = 'p-2 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)] text-xs font-medium text-left transition truncate';
  b.textContent = s.label;
  b.onclick = () => {
    houseData = structuredClone(s.data);
    currentFloor = 1;
    rebuildHouse(); syncUI();
    setJsonStatus('✅ サンプルを読み込みました', 'text-[var(--success)]');
  };
  spWrap.appendChild(b);
});

function setJsonStatus(msg, cls) {
  const el = document.getElementById('json-status');
  el.className = `text-xs min-h-[16px] ${cls}`;
  el.textContent = msg;
}

function applyJsonString(raw) {
  try {
    const cleaned = raw.trim().replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '');
    const parsed = JSON.parse(cleaned);
    if (!parsed.structure || !parsed.colors) {
      throw new Error('structure と colors フィールドが必要です');
    }
    houseData = {
      title: parsed.title || 'こどもドリームハウス',
      description: parsed.description || '',
      structure: { width: 10, depth: 8, floors: 1, roofType: 'gable', wallMaterial: 'plaster', chimney: false, balcony: false, ...parsed.structure },
      openings: { doorPosition: 'center', doorStyle: 'normal', windows: [], ...parsed.openings },
      colors: { wall: '#FFF4D9', roof: '#E85A4F', door: '#8D5524', windowFrame: '#FFFFFF', ...parsed.colors },
      interior: { style: 'natural', rooms: ['living'], ...parsed.interior },
      garden: { style: 'flower', extras: [], ...parsed.garden }
    };
    currentFloor = 1;
    rebuildHouse(); syncUI();
    setJsonStatus('✅ JSONから3Dの家を建てました！', 'text-[var(--success)]');
  } catch (err) {
    setJsonStatus(`❌ JSONエラー: ${err.message}`, 'text-[var(--error)]');
  }
}

document.getElementById('btn-apply-json').onclick = () => {
  applyJsonString(document.getElementById('json-textarea').value);
};

document.getElementById('json-file-input').onchange = e => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    document.getElementById('json-textarea').value = reader.result;
    applyJsonString(reader.result);
  };
  reader.readAsText(file);
};

document.getElementById('btn-download-json').onclick = () => {
  const blob = new Blob([JSON.stringify(houseData, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'dream-house.json';
  a.click();
  URL.revokeObjectURL(url);
};

document.getElementById('ai-prompt-box').value = EXTERNAL_AI_PROMPT;
document.getElementById('btn-copy-prompt').onclick = async () => {
  const btn = document.getElementById('btn-copy-prompt');
  try {
    await navigator.clipboard.writeText(EXTERNAL_AI_PROMPT);
    btn.textContent = '✅ コピーしました！';
    setTimeout(() => { btn.textContent = '📋 プロンプトをコピー'; }, 2000);
  } catch {
    document.getElementById('ai-prompt-box').select();
    document.execCommand('copy');
    btn.textContent = '✅ コピーしました！';
    setTimeout(() => { btn.textContent = '📋 プロンプトをコピー'; }, 2000);
  }
};

// Init
rebuildHouse();
syncUI();
requestAnimationFrame(animate);

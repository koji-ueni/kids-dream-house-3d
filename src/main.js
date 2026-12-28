import * as THREE from 'three';
import { buildHouseScene, createCharacter, INTERIOR_STYLES, sharedGrassTex } from './houseBuilder.js';
import { FURNITURE_CATALOG } from './furniture.js';
import { EnemySystem } from './enemySystem.js';

// =========================================================================
// 1. EXTERNAL AI PROMPT & SAMPLE JSON DATA
// =========================================================================
const EXTERNAL_AI_PROMPT = `あなたは子どもの描いた絵から3Dの家データを設計する建築アシスタントです。
添付された「子どもが描いた家の絵」をよく観察し、外観だけでなく、断面図や室内に描かれた部屋・階段・家具・色まで限りなく拾い上げて、家として破綻しない以下のJSONフォーマットに変換して出力してください。

【重要ルール】
- 必ず有効なJSONのみを \`\`\`json ... \`\`\` のコードブロックで出力してください。
- 以下のスキーマ内の型・選択肢は「書式」であり固定値ではありません。階数・屋根・間取り(layout)・部屋数・家具は**必ず添付された絵を見て毎回ゼロから判断**してください。
- 色はすべて "#RRGGBB" 形式の16進数カラーコードにしてください。

【JSONスキーマ】
{
  "title": "<文字列: 絵に合う家の名前>",
  "description": "<文字列: 絵から読み取った特徴のひとこと説明>",
  "structure": {
    "width": "<数値: 6〜16>",
    "depth": "<数値: 6〜14>",
    "floors": "<整数: 1〜3（1階建てなら1、2階建てなら2、3階建てなら3）>",
    "layout": "<'open'(壁なし広々) | 'split_lr'(左右2部屋) | 'split_fb'(前後2部屋) | 'three_rooms'(3部屋)>",
    "roofType": "<'gable'(三角) | 'pyramid'(とんがり) | 'flat'(平屋根) | 'castle'(お城) | 'asymmetric'(左斜め瓦+右平屋根)>",
    "wallMaterial": "<'plaster'(塗り壁) | 'brick'(レンガ) | 'wood'(木目)>",
    "chimney": "<true | false>",
    "balcony": "<true | false>",
    "stairs": {
      "type": "<'straight'(直階段) | 'switchback'(折り返し)>",
      "railing": "<'normal' | 'vertical_slats'(縦格子手すり)>",
      "underStairsRoom": "<'none' | 'bathroom'(階段下のお風呂)>"
    }
  },
  "openings": {
    "doorPosition": "<'center' | 'left' | 'right'>",
    "doorStyle": "<'normal' | 'arch' | 'double'>",
    "windows": [
      { "side": "<'front'|'back'|'left'|'right'>", "floor": "<1〜3>", "count": "<1〜4>", "shape": "<'square'|'round'|'arch'>" }
    ]
  },
  "colors": {
    "wall": "<#RRGGBB>",
    "roof": "<#RRGGBB>",
    "door": "<#RRGGBB>",
    "windowFrame": "<#RRGGBB>"
  },
  "interior": {
    "style": "<'natural' | 'pop' | 'princess' | 'modern'>"
  },
  "rooms": [
    {
      "floor": "<整数: 1〜floors>",
      "zone": "<'left' | 'center' | 'center-right' | 'right' | 'under_stairs'>",
      "furniture": [
        { "type": "<下の家具一覧から選択>", "color": "<任意 #RRGGBB>", "count": "<1〜4>", "placement": "<'center' | 'back' | 'left' | 'right'>" }
      ]
    }
  ],
  "floorGrids": [
    "<任意: 階ごとの自由なマス目間取り（1F, 2F...の配列）。例: ['...#...', '...D...', '...#...'] ('#'=室内壁, 'D'=室内ドア, '.'=部屋・通路)。複雑な間取りにしたい時だけ指定>"
  ],
  "customShapes": [
    {
      "shape": "<'box' | 'cylinder' | 'cone' | 'sphere'>",
      "x": "<数値: 中心0, 左右>", "y": "<数値: 地面0, 高さ>", "z": "<数値: 中心0, 前後>",
      "w": "<幅/直径>", "h": "<高さ>", "d": "<奥行/底径>",
      "rotX": 0, "rotY": 0, "rotZ": 0,
      "color": "<#RRGGBB>",
      "material": "<'matte' | 'wood' | 'metal' | 'glass' | 'glow'>"
    }
  ],
  "garden": {
    "style": "<'flower' | 'forest' | 'pool' | 'park' | 'none'>",
    "extras": ["<任意: 'trees', 'flowers', 'fence', 'pathway'>"]
  }
}

【使える家具 type 一覧】
"sofa", "table", "tv_unit", "bed", "study_desk", "chair", "kitchen", "bathtub", "bookshelf", "plant", "lamp", "blocks"
※ 家具一覧にない子ども特有の造形（滑り台・塔・星・看板・池・秘密基地など）は customShapes[] で自由に組み立ててください。`;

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
      garden: { style: 'flower', extras: ['trees', 'flowers', 'fence', 'pathway'] },
      customFurniture: []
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
      garden: { style: 'flower', extras: ['flowers', 'pathway', 'fence'] },
      customFurniture: []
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
      garden: { style: 'pool', extras: ['trees', 'pathway'] },
      customFurniture: []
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
      garden: { style: 'forest', extras: ['trees', 'pathway'] },
      customFurniture: []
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
    fog: '#b8e0f5',
    sunColor: '#fff9eb', sunIntensity: 2.2, sunPos: [20, 32, 18],
    hemiSky: '#a8d8ff', hemiGround: '#5a8f49', hemiIntensity: 0.9,
    indoorIntensity: 0.35, bulbEmissive: 0.12
  },
  sunset: {
    fog: '#f6bd86',
    sunColor: '#ff8c42', sunIntensity: 1.9, sunPos: [-26, 12, 16],
    hemiSky: '#ffb5a7', hemiGround: '#4a4e69', hemiIntensity: 0.65,
    indoorIntensity: 2.2, bulbEmissive: 1.1
  },
  night: {
    fog: '#1e293b',
    sunColor: '#93c5fd', sunIntensity: 0.45, sunPos: [-14, 24, -14],
    hemiSky: '#334155', hemiGround: '#0f172a', hemiIntensity: 0.35,
    indoorIntensity: 4.5, bulbEmissive: 1.8
  }
};

// =========================================================================
// 2. APPLICATION STATE & THREE.JS SETUP
// =========================================================================
const HOUSE_SPACING = 26;
const houses = [structuredClone(SAMPLE_HOUSES[0].data)];
let activeHouseIndex = 0;
let selectedFurnitureType = 'sofa';

let viewMode = 'orbit'; // 'orbit' | 'fps' | 'tps'
let timeOfDay = 'day';
let cutaway = false;
let currentFloor = 1;

const orbit = { yaw: 0.55, pitch: 0.42, dist: 23, targetX: 0, targetY: 2.8 };
const player = { x: 0, y: 0, z: 9.8, yaw: Math.PI, pitch: 0, speed: 6.0, walkPhase: 0, moving: false };
const keys = {};
const joy = { active: false, dx: 0, dy: 0 };

function getActiveHouse() {
  return houses[activeHouseIndex];
}

const canvas = document.getElementById('gl-canvas');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.05;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(56, 1, 0.15, 220);

// Wide continuous grass ground for multiple houses side by side
sharedGrassTex.repeat.set(45, 30);
const groundMat = new THREE.MeshStandardMaterial({ map: sharedGrassTex, roughness: 0.96 });
const ground = new THREE.Mesh(new THREE.PlaneGeometry(360, 220), groundMat);
ground.rotation.x = -Math.PI / 2;
ground.receiveShadow = true;
scene.add(ground);

// Lights
const hemiLight = new THREE.HemisphereLight('#a8d8ff', '#5a8f49', 0.9);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight('#fff9eb', 2.2);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 2;
sunLight.shadow.camera.far = 110;
const d = 38;
sunLight.shadow.camera.left = -d;
sunLight.shadow.camera.right = d;
sunLight.shadow.camera.top = d;
sunLight.shadow.camera.bottom = -d;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

// Character
const character = createCharacter();
scene.add(character.group);

// Enemy System
const enemySystem = new EnemySystem(scene, stats => {
  const hud = document.getElementById('enemy-hud');
  hud.classList.toggle('hidden', !stats.active);
  document.getElementById('hp-bar').style.width = `${(stats.hp / stats.maxHp) * 100}%`;
  document.getElementById('hp-text').textContent = String(stats.hp);
  document.getElementById('enemy-score').textContent = String(stats.score);
  document.getElementById('final-score').textContent = String(stats.score);
  document.getElementById('gameover-overlay').classList.toggle('hidden', !stats.gameOver);
  updateActionButtonsVisibility();
});

// Smoke particles (for active houses with chimneys)
const smokePuffs = [];
const smokeGeo = new THREE.SphereGeometry(0.28, 8, 8);
const smokeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, roughness: 1 });
for (let i = 0; i < 6; i++) {
  const puff = new THREE.Mesh(smokeGeo, smokeMat);
  puff.visible = false;
  scene.add(puff);
  smokePuffs.push({ mesh: puff, phase: i / 6 });
}

let townGroup = new THREE.Group();
scene.add(townGroup);
let indoorLights = [];
let lampBulbs = [];
let colliders = [];
let animatedDoors = [];
let stairZones = [];
let swayTrees = [];
let builtMeta = [];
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
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 90; i++) {
      ctx.fillRect((i * 79) % 512, (i * 37) % 110, i % 3 === 0 ? 1.4 : 0.8, i % 3 === 0 ? 1.4 : 0.8);
    }
    ctx.beginPath();
    ctx.arc(370, 62, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#fef9c3';
    ctx.fill();
  } else {
    const sunX = mode === 'sunset' ? 120 : 380;
    const sunY = mode === 'sunset' ? 112 : 58;
    const rg = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 38);
    rg.addColorStop(0, 'rgba(255,252,230,0.95)');
    rg.addColorStop(1, 'rgba(255,252,230,0)');
    ctx.fillStyle = rg;
    ctx.fillRect(sunX - 40, sunY - 40, 80, 80);
    ctx.fillStyle = mode === 'sunset' ? 'rgba(255,220,190,0.32)' : 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 12; i++) {
      ctx.beginPath();
      ctx.ellipse((i * 53 + 20) % 512, 55 + (i % 4) * 16, 26, 7, 0, 0, Math.PI * 2);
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
  scene.fog = new THREE.Fog(p.fog, 42, 130);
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
    btn.className = t === mode
      ? 'px-1.5 py-1 text-xs rounded-md border border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)]'
      : 'px-1.5 py-1 text-xs rounded-md border border-[var(--border)] bg-[var(--card)]';
  });
}

function rebuildTown() {
  scene.remove(townGroup);
  townGroup = new THREE.Group();
  indoorLights = [];
  lampBulbs = [];
  colliders = [];
  animatedDoors = [];
  stairZones = [];
  swayTrees = [];
  builtMeta = [];
  smokeAnchor = { enabled: false, x: 0, y: 0, z: 0 };

  houses.forEach((hData, idx) => {
    const offsetX = idx * HOUSE_SPACING;
    const built = buildHouseScene(hData, cutaway, offsetX);
    townGroup.add(built.root);
    indoorLights.push(...built.indoorLights);
    lampBulbs.push(...built.lampBulbs);
    colliders.push(...built.colliders);
    animatedDoors.push(...built.animatedDoors);
    stairZones.push(...built.stairZones);
    swayTrees.push(...(built.swayTrees || []));
    builtMeta.push({ offsetX, width: built.width, depth: built.depth, baseH: built.baseH });
    if (idx === activeHouseIndex && built.smokeAnchor.enabled) {
      smokeAnchor = built.smokeAnchor;
    }
    baseH = built.baseH;
    floorH = built.floorH || 3.2;
  });

  scene.add(townGroup);
  applyTimeOfDay(timeOfDay);
}

// =========================================================================
// 3. RENDER LOOP, FPS CONTROLS & MOBILE JOYSTICK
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

    // Add mobile joystick input
    if (joy.active) {
      forward += -joy.dy;
      strafe += -joy.dx;
    }

    const mag = Math.hypot(forward, strafe);
    if (mag > 0.05) {
      if (mag > 1) { forward /= mag; strafe /= mag; }
      const sinY = Math.sin(player.yaw);
      const cosY = Math.cos(player.yaw);
      const dx = (sinY * forward + cosY * strafe) * player.speed * dt;
      const dz = (cosY * forward - sinY * strafe) * player.speed * dt;

      const maxX = Math.max(40, houses.length * HOUSE_SPACING + 25);
      const tryX = Math.max(-35, Math.min(maxX, player.x + dx));
      if (!hitsCollider(tryX, player.z, activeFloorIdx)) player.x = tryX;
      const tryZ = Math.max(-35, Math.min(35, player.z + dz));
      if (!hitsCollider(player.x, tryZ, activeFloorIdx)) player.z = tryZ;

      player.walkPhase += dt * 10;
      player.moving = true;
    }
  }

  // Walkable stairs across all houses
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
    let insideAny = false;
    for (const m of builtMeta) {
      if (Math.abs(player.x - m.offsetX) < m.width / 2 + 0.3 && Math.abs(player.z) < m.depth / 2 + 0.3) {
        insideAny = true;
        break;
      }
    }
    const targetY = (currentFloor > 1 || insideAny ? baseH : 0) + (currentFloor - 1) * floorH;
    player.y += (targetY - player.y) * Math.min(1, dt * 12);
  }

  character.group.position.set(player.x, player.y, player.z);
  character.group.rotation.y = player.yaw;
  character.group.visible = viewMode !== 'fps';

  const swing = player.moving ? Math.sin(player.walkPhase) * 0.65 : 0;
  character.leftLeg.rotation.x = swing;
  character.rightLeg.rotation.x = -swing;
  character.leftArm.rotation.x = -swing * 0.85;
  character.rightArm.rotation.x = swing * 0.85;
  if (character.bodyRoot) {
    const bounce = player.moving ? Math.abs(Math.sin(player.walkPhase)) * 0.06 : Math.sin(performance.now() * 0.003) * 0.015;
    character.bodyRoot.position.y = bounce;
  }
  if (character.backpack) {
    character.backpack.rotation.z = player.moving ? Math.sin(player.walkPhase) * 0.06 : 0;
  }
  if (character.headGroup) {
    character.headGroup.rotation.x = -player.pitch * 0.35;
  }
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

function getLookDirection() {
  const cosP = Math.cos(player.pitch);
  return new THREE.Vector3(
    Math.sin(player.yaw) * cosP,
    Math.sin(player.pitch),
    Math.cos(player.yaw) * cosP
  ).normalize();
}

function fireAttack() {
  if (!enemySystem.active || enemySystem.gameOver) return;
  const origin = new THREE.Vector3(player.x, player.y + 1.45, player.z);
  const dir = getLookDirection();
  enemySystem.fireProjectile(origin, dir);
}

function animate(now) {
  const dt = Math.min((now - lastTime) / 1000, 0.05);
  lastTime = now;
  resizeRenderer();
  updatePlayer(dt);
  updateDoors(dt);
  updateSmoke(dt);
  enemySystem.update(dt, player);

  // Gentle wind sway for trees
  const tSec = now * 0.0014;
  for (const st of swayTrees) {
    st.obj.rotation.z = Math.sin(tSec + st.phase) * 0.045;
    st.obj.rotation.x = Math.cos(tSec * 0.8 + st.phase) * 0.03;
  }

  if (viewMode === 'orbit') {
    const ex = orbit.targetX + Math.sin(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
    const ey = Math.sin(orbit.pitch) * orbit.dist + orbit.targetY;
    const ez = Math.cos(orbit.yaw) * Math.cos(orbit.pitch) * orbit.dist;
    camera.position.set(ex, Math.max(0.8, ey), ez);
    camera.lookAt(orbit.targetX, orbit.targetY, 0);
  } else if (viewMode === 'tps') {
    const backDist = 5.2;
    const cosP = Math.cos(player.pitch * 0.5);
    const ex = player.x - Math.sin(player.yaw) * backDist * cosP;
    const ez = player.z - Math.cos(player.yaw) * backDist * cosP;
    const ey = Math.max(player.y + 1.0, player.y + 2.8 - Math.sin(player.pitch) * 2.5);
    camera.position.set(ex, ey, ez);
    camera.lookAt(player.x, player.y + 1.4, player.z);
  } else {
    // True FPS camera (Yaw + Pitch)
    const ex = player.x;
    const ey = player.y + 1.62;
    const ez = player.z;
    const dir = getLookDirection();
    camera.position.set(ex, ey, ez);
    camera.lookAt(ex + dir.x * 5, ey + dir.y * 5, ez + dir.z * 5);
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}

// Canvas Look / Orbit Pointer Controls (FPS Yaw+Pitch on drag)
let lookPointerId = null;
let lastX = 0, lastY = 0;

canvas.addEventListener('pointerdown', e => {
  if (lookPointerId !== null) return;
  lookPointerId = e.pointerId;
  lastX = e.clientX;
  lastY = e.clientY;
  canvas.setPointerCapture(e.pointerId);
});

canvas.addEventListener('pointermove', e => {
  if (e.pointerId !== lookPointerId) return;
  const dx = e.clientX - lastX;
  const dy = e.clientY - lastY;
  lastX = e.clientX;
  lastY = e.clientY;
  if (viewMode === 'orbit') {
    orbit.yaw -= dx * 0.008;
    orbit.pitch = Math.max(0.08, Math.min(1.42, orbit.pitch + dy * 0.007));
  } else {
    // FPS-style look: horizontal = yaw, vertical = pitch
    player.yaw -= dx * 0.0065;
    player.pitch = Math.max(-1.05, Math.min(1.05, player.pitch - dy * 0.0055));
  }
});

const endLook = e => {
  if (e.pointerId === lookPointerId) lookPointerId = null;
};
canvas.addEventListener('pointerup', endLook);
canvas.addEventListener('pointercancel', endLook);

canvas.addEventListener('wheel', e => {
  if (viewMode === 'orbit') {
    e.preventDefault();
    orbit.dist = Math.max(8, Math.min(60, orbit.dist + e.deltaY * 0.02));
  }
}, { passive: false });

// Mobile Virtual Joystick (Bottom-Left)
const joyZone = document.getElementById('joystick-zone');
const joyKnob = document.getElementById('joystick-knob');
let joyPointerId = null;
let joyCenter = { x: 0, y: 0 };

function updateJoystick(clientX, clientY) {
  const maxR = 40;
  let vx = clientX - joyCenter.x;
  let vy = clientY - joyCenter.y;
  const dist = Math.hypot(vx, vy);
  if (dist > maxR) {
    vx = (vx / dist) * maxR;
    vy = (vy / dist) * maxR;
  }
  joy.dx = vx / maxR;
  joy.dy = vy / maxR;
  joyKnob.style.transform = `translate(${vx}px, ${vy}px)`;
}

joyZone.addEventListener('pointerdown', e => {
  e.stopPropagation();
  joyPointerId = e.pointerId;
  joyZone.setPointerCapture(e.pointerId);
  const rect = joyZone.getBoundingClientRect();
  joyCenter = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 };
  joy.active = true;
  updateJoystick(e.clientX, e.clientY);
});

joyZone.addEventListener('pointermove', e => {
  if (e.pointerId !== joyPointerId) return;
  e.stopPropagation();
  updateJoystick(e.clientX, e.clientY);
});

const endJoy = e => {
  if (e.pointerId !== joyPointerId) return;
  joyPointerId = null;
  joy.active = false;
  joy.dx = 0;
  joy.dy = 0;
  joyKnob.style.transform = 'translate(0px, 0px)';
};
joyZone.addEventListener('pointerup', endJoy);
joyZone.addEventListener('pointercancel', endJoy);

// Keyboard controls
window.addEventListener('keydown', e => {
  if (['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
  const k = e.key.toLowerCase();
  keys[k] = true;
  if (k === ' ') {
    e.preventDefault();
    fireAttack();
  }
});
window.addEventListener('keyup', e => {
  keys[e.key.toLowerCase()] = false;
});

// =========================================================================
// 4. FURNITURE PLACEMENT & MULTI-HOUSE MANAGEMENT
// =========================================================================
function placeSelectedFurniture() {
  const h = getActiveHouse();
  if (!Array.isArray(h.customFurniture)) h.customFurniture = [];
  const offsetX = activeHouseIndex * HOUSE_SPACING;

  let localX, localY, localZ, rotY;
  if (viewMode === 'orbit') {
    const count = h.customFurniture.length;
    localX = ((count % 3) - 1) * 1.6;
    localZ = Math.floor(count / 3) * 1.4 - 1.0;
    localY = baseH + 0.14;
    rotY = 0;
  } else {
    const dist = 2.0;
    localX = (player.x + Math.sin(player.yaw) * dist) - offsetX;
    localZ = player.z + Math.cos(player.yaw) * dist;
    localY = player.y + 0.14;
    rotY = player.yaw + Math.PI;
  }

  h.customFurniture.push({
    type: selectedFurnitureType,
    x: Number(localX.toFixed(2)),
    y: Number(localY.toFixed(2)),
    z: Number(localZ.toFixed(2)),
    rotY: Number(rotY.toFixed(2))
  });
  rebuildTown();
  syncUI();
}

function addNeighborHouse() {
  const nextSample = SAMPLE_HOUSES[houses.length % SAMPLE_HOUSES.length];
  const clone = structuredClone(nextSample.data);
  clone.title = `${clone.title} #${houses.length + 1}`;
  houses.push(clone);
  activeHouseIndex = houses.length - 1;
  orbit.targetX = activeHouseIndex * HOUSE_SPACING;
  rebuildTown();
  syncUI();
}

// =========================================================================
// 5. UI WIRING
// =========================================================================
function updateActionButtonsVisibility() {
  const walkActive = viewMode !== 'orbit';
  const showAttack = enemySystem.active && !enemySystem.gameOver;
  const showPlace = walkActive;
  document.getElementById('action-buttons').classList.toggle('hidden', !showAttack && !showPlace);
  document.getElementById('btn-attack').classList.toggle('hidden', !showAttack);
  document.getElementById('btn-place-quick').classList.toggle('hidden', !showPlace);
}

function syncUI() {
  const houseData = getActiveHouse();
  document.getElementById('overlay-title').textContent = houseData.title || 'こどもドリームハウス';
  const sub = document.getElementById('house-subtitle');
  if (sub) sub.textContent = houseData.description || 'JSONから建てた3Dのおうち';

  // House switcher chips
  const sw = document.getElementById('house-switcher');
  sw.innerHTML = '';
  houses.forEach((h, idx) => {
    const b = document.createElement('button');
    const active = idx === activeHouseIndex;
    b.textContent = `🏠 家${idx + 1}`;
    b.className = active
      ? 'px-2 py-1 text-xs font-bold rounded-full bg-[var(--foreground)] text-[var(--background)] shadow'
      : 'px-2 py-1 text-xs font-medium rounded-full bg-[var(--card)]/90 border border-[var(--border)] shadow-sm';
    b.onclick = () => {
      activeHouseIndex = idx;
      orbit.targetX = idx * HOUSE_SPACING;
      if (viewMode !== 'orbit') {
        player.x = idx * HOUSE_SPACING;
        player.z = 9.8;
        player.yaw = Math.PI;
        currentFloor = 1;
      }
      rebuildTown();
      syncUI();
    };
    sw.appendChild(b);
  });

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
  document.querySelectorAll('[data-furn]').forEach(b => {
    b.classList.toggle('active', b.dataset.furn === selectedFurnitureType);
  });

  const count = Array.isArray(houseData.customFurniture) ? houseData.customFurniture.length : 0;
  document.getElementById('furniture-count').textContent = `置いた家具（家${activeHouseIndex + 1}）: ${count}個`;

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
  ['orbit', 'fps', 'tps'].forEach(m => {
    const btn = document.getElementById(`mode-${m}`);
    const active = m === mode;
    btn.className = active
      ? 'px-2 py-1 text-xs font-semibold rounded-md border border-[var(--primary)] bg-[var(--primary)] text-[var(--primary-foreground)] transition'
      : 'px-2 py-1 text-xs font-semibold rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] transition';
  });
  document.getElementById('joystick-zone').classList.toggle('hidden', mode === 'orbit');
  document.getElementById('fps-crosshair').classList.toggle('hidden', mode !== 'fps');
  document.getElementById('overlay-hint').textContent =
    mode === 'orbit'
      ? 'ドラッグで回転 / ホイールでズーム'
      : '左スティック(WASD)で移動 / 画面ドラッグでFPS視点';
  updateActionButtonsVisibility();
  syncUI();
}

// Header & Mobile Drawer buttons
document.getElementById('mode-orbit').onclick = () => setViewMode('orbit');
document.getElementById('mode-fps').onclick = () => setViewMode('fps');
document.getElementById('mode-tps').onclick = () => setViewMode('tps');
document.getElementById('time-day').onclick = () => applyTimeOfDay('day');
document.getElementById('time-sunset').onclick = () => applyTimeOfDay('sunset');
document.getElementById('time-night').onclick = () => applyTimeOfDay('night');
document.getElementById('btn-add-house').onclick = addNeighborHouse;

document.getElementById('btn-enemy-mode').onclick = () => {
  const next = !enemySystem.active;
  enemySystem.setActive(next);
  const btn = document.getElementById('btn-enemy-mode');
  btn.className = next
    ? 'px-2 py-1 text-xs font-semibold rounded-md border border-rose-600 bg-rose-600 text-white transition'
    : 'px-2 py-1 text-xs font-semibold rounded-md border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] transition';
  if (next && viewMode === 'orbit') {
    setViewMode('fps');
  }
};

document.getElementById('btn-retry-enemy').onclick = () => enemySystem.reset();
document.getElementById('btn-attack').addEventListener('pointerdown', e => {
  e.stopPropagation();
  fireAttack();
});
document.getElementById('btn-place-quick').addEventListener('pointerdown', e => {
  e.stopPropagation();
  placeSelectedFurniture();
});

const sidePanel = document.getElementById('side-panel');
document.getElementById('btn-toggle-menu').onclick = () => {
  sidePanel.classList.toggle('translate-y-full');
};
document.getElementById('btn-close-menu').onclick = () => {
  sidePanel.classList.add('translate-y-full');
};

document.getElementById('btn-cutaway').onclick = () => {
  cutaway = !cutaway;
  document.getElementById('btn-cutaway').textContent = cutaway ? '🏠 戻す' : '✂️ 屋根';
  rebuildTown();
};

// Tabs
document.querySelectorAll('.tab-btn').forEach(btn => {
  btn.onclick = () => {
    const target = btn.dataset.tab;
    document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b === btn));
    ['customize', 'furniture', 'json', 'prompt'].forEach(t => {
      document.getElementById(`tab-${t}`).classList.toggle('hidden', t !== target);
    });
  };
});

// Furniture Catalog UI
const furnWrap = document.getElementById('furniture-catalog');
FURNITURE_CATALOG.forEach(item => {
  const b = document.createElement('button');
  b.dataset.furn = item.id;
  b.className = 'furn-btn p-2.5 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)] text-xs font-semibold text-left transition';
  b.textContent = item.label;
  b.onclick = () => {
    selectedFurnitureType = item.id;
    syncUI();
  };
  furnWrap.appendChild(b);
});

document.getElementById('btn-place-furniture').onclick = placeSelectedFurniture;
document.getElementById('btn-undo-furniture').onclick = () => {
  const h = getActiveHouse();
  if (Array.isArray(h.customFurniture) && h.customFurniture.length > 0) {
    h.customFurniture.pop();
    rebuildTown();
    syncUI();
  }
};
document.getElementById('btn-clear-furniture').onclick = () => {
  getActiveHouse().customFurniture = [];
  rebuildTown();
  syncUI();
};

// Color presets & pickers
const cpWrap = document.getElementById('color-presets');
COLOR_PRESETS.forEach(p => {
  const b = document.createElement('button');
  b.className = 'swatch-btn flex items-center gap-2 p-2 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)] text-left text-xs transition';
  b.innerHTML = `<span class="flex -space-x-1 shrink-0"><span class="w-4 h-4 rounded-full border border-black/15" style="background:${p.wall}"></span><span class="w-4 h-4 rounded-full border border-black/15" style="background:${p.roof}"></span></span><span class="truncate font-medium">${p.name}</span>`;
  b.onclick = () => {
    getActiveHouse().colors = { wall: p.wall, roof: p.roof, door: p.door, windowFrame: p.windowFrame };
    rebuildTown(); syncUI();
  };
  cpWrap.appendChild(b);
});

['wall', 'roof', 'door', 'window'].forEach(key => {
  document.getElementById(`color-${key}`).addEventListener('input', e => {
    const field = key === 'window' ? 'windowFrame' : key;
    getActiveHouse().colors[field] = e.target.value;
    rebuildTown();
    document.getElementById('json-textarea').value = JSON.stringify(getActiveHouse(), null, 2);
  });
});

// Interior & garden patterns
const intWrap = document.getElementById('interior-patterns');
Object.entries(INTERIOR_STYLES).forEach(([id, st]) => {
  const b = document.createElement('button');
  b.dataset.interior = id;
  b.className = 'pattern-btn flex items-center gap-2 p-2 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)] text-xs font-medium transition';
  b.innerHTML = `<span class="w-3.5 h-3.5 rounded-sm shrink-0 border border-black/15" style="background:${st.sofa}"></span><span class="truncate">${st.name}</span>`;
  b.onclick = () => { getActiveHouse().interior.style = id; rebuildTown(); syncUI(); };
  intWrap.appendChild(b);
});

const garWrap = document.getElementById('garden-patterns');
GARDEN_STYLES.forEach(g => {
  const b = document.createElement('button');
  b.dataset.garden = g.id;
  b.className = 'pattern-btn p-2 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)] text-xs font-medium text-left transition';
  b.textContent = g.name;
  b.onclick = () => { getActiveHouse().garden.style = g.id; rebuildTown(); syncUI(); };
  garWrap.appendChild(b);
});

document.getElementById('select-roof').onchange = e => { getActiveHouse().structure.roofType = e.target.value; rebuildTown(); syncUI(); };
document.getElementById('select-wall-mat').onchange = e => { getActiveHouse().structure.wallMaterial = e.target.value; rebuildTown(); syncUI(); };
document.getElementById('select-floors').onchange = e => { getActiveHouse().structure.floors = Number(e.target.value); rebuildTown(); syncUI(); };
document.getElementById('chk-chimney').onchange = e => { getActiveHouse().structure.chimney = e.target.checked; rebuildTown(); syncUI(); };
document.getElementById('chk-balcony').onchange = e => { getActiveHouse().structure.balcony = e.target.checked; rebuildTown(); syncUI(); };

// Sample presets
const spWrap = document.getElementById('sample-presets');
SAMPLE_HOUSES.forEach(s => {
  const b = document.createElement('button');
  b.className = 'p-2 rounded-lg border border-[var(--border)] bg-[var(--background)] hover:bg-[var(--secondary)] text-xs font-medium text-left transition truncate';
  b.textContent = s.label;
  b.onclick = () => {
    houses[activeHouseIndex] = structuredClone(s.data);
    currentFloor = 1;
    rebuildTown(); syncUI();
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
    houses[activeHouseIndex] = {
      title: parsed.title || 'こどもドリームハウス',
      description: parsed.description || '',
      structure: { width: 10, depth: 8, floors: 1, roofType: 'gable', wallMaterial: 'plaster', chimney: false, balcony: false, ...parsed.structure },
      openings: { doorPosition: 'center', doorStyle: 'normal', windows: [], ...parsed.openings },
      colors: { wall: '#FFF4D9', roof: '#E85A4F', door: '#8D5524', windowFrame: '#FFFFFF', ...parsed.colors },
      interior: { style: 'natural', rooms: ['living'], ...parsed.interior },
      rooms: Array.isArray(parsed.rooms) ? parsed.rooms : undefined,
      floorGrids: Array.isArray(parsed.floorGrids) ? parsed.floorGrids : undefined,
      customShapes: Array.isArray(parsed.customShapes) ? parsed.customShapes : undefined,
      garden: { style: 'flower', extras: [], ...parsed.garden },
      customFurniture: Array.isArray(parsed.customFurniture) ? parsed.customFurniture : []
    };
    currentFloor = 1;
    rebuildTown(); syncUI();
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
  const blob = new Blob([JSON.stringify(getActiveHouse(), null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `dream-house-${activeHouseIndex + 1}.json`;
  a.click();
  URL.revokeObjectURL(url);
};

document.getElementById('ai-prompt-box').value = EXTERNAL_AI_PROMPT;
document.getElementById('btn-copy-prompt').onclick = async () => {
  const btn = document.getElementById('btn-copy-prompt');
  try {
    await navigator.clipboard.writeText(EXTERNAL_AI_PROMPT);
    btn.textContent = '✅ コピー完了';
    setTimeout(() => { btn.textContent = '📋 コピー'; }, 2000);
  } catch {
    document.getElementById('ai-prompt-box').select();
    document.execCommand('copy');
    btn.textContent = '✅ コピー完了';
    setTimeout(() => { btn.textContent = '📋 コピー'; }, 2000);
  }
};

// Init
const APP_VERSION = 'v2.3.0';
const verEl = document.getElementById('app-version-badge');
if (verEl) verEl.textContent = APP_VERSION;

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

rebuildTown();
syncUI();
requestAnimationFrame(animate);

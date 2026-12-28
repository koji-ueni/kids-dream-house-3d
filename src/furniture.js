import * as THREE from 'three';

function box(parent, w, h, d, mat, x, y, z, cast = true, receive = true) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

export function createDetailedSofa(sofaColor, accentColor, woodColor) {
  const g = new THREE.Group();
  const fabric = new THREE.MeshStandardMaterial({ color: sofaColor, roughness: 0.88 });
  const cushionMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.85 });
  const wood = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.55 });

  // Wooden legs
  for (const lx of [-1.02, 1.02]) {
    for (const lz of [-0.36, 0.36]) {
      box(g, 0.08, 0.16, 0.08, wood, lx, 0.08, lz);
    }
  }
  // Base frame
  box(g, 2.25, 0.22, 0.92, fabric, 0, 0.25, 0);
  // 2 Seat cushions
  box(g, 0.92, 0.14, 0.78, fabric, -0.48, 0.42, 0.04);
  box(g, 0.92, 0.14, 0.78, fabric, 0.48, 0.42, 0.04);
  // Backrest & pillows
  box(g, 2.25, 0.56, 0.2, fabric, 0, 0.64, -0.36);
  box(g, 0.86, 0.42, 0.16, fabric, -0.48, 0.68, -0.22);
  box(g, 0.86, 0.42, 0.16, fabric, 0.48, 0.68, -0.22);
  // Armrests
  box(g, 0.2, 0.46, 0.92, fabric, -1.03, 0.5, 0);
  box(g, 0.2, 0.46, 0.92, fabric, 1.03, 0.5, 0);
  // Accent throw cushions
  const p1 = box(g, 0.34, 0.34, 0.12, cushionMat, -0.78, 0.62, -0.05);
  p1.rotation.set(-0.2, 0.35, 0.12);
  const p2 = box(g, 0.34, 0.34, 0.12, cushionMat, 0.78, 0.62, -0.05);
  p2.rotation.set(-0.2, -0.35, -0.12);

  return g;
}

export function createTVUnit(woodColor) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.5 });
  const screenMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.12, metalness: 0.35 });
  const frameMat = new THREE.MeshStandardMaterial({ color: '#1f2937', roughness: 0.4, metalness: 0.5 });

  // Console
  box(g, 1.7, 0.42, 0.44, wood, 0, 0.26, 0);
  for (const lx of [-0.75, 0.75]) {
    box(g, 0.06, 0.1, 0.36, frameMat, lx, 0.05, 0);
  }
  // TV Stand & Screen
  box(g, 0.36, 0.04, 0.22, frameMat, 0, 0.49, 0);
  box(g, 0.08, 0.18, 0.06, frameMat, 0, 0.58, -0.04);
  box(g, 1.32, 0.78, 0.06, frameMat, 0, 0.98, -0.04);
  box(g, 1.24, 0.7, 0.02, screenMat, 0, 0.98, 0.0);
  return g;
}

export function createPottedPlant() {
  const g = new THREE.Group();
  const potMat = new THREE.MeshStandardMaterial({ color: '#d97757', roughness: 0.85 });
  const soilMat = new THREE.MeshStandardMaterial({ color: '#4a3728', roughness: 0.98 });
  const leafMat = new THREE.MeshStandardMaterial({ color: '#2d6a4f', roughness: 0.65 });

  const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.36, 12), potMat);
  pot.position.y = 0.18;
  pot.castShadow = true;
  pot.receiveShadow = true;
  g.add(pot);

  const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.04, 12), soilMat);
  soil.position.y = 0.35;
  g.add(soil);

  // Leaves
  for (let i = 0; i < 6; i++) {
    const ang = (i / 6) * Math.PI * 2;
    const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.55, 6), leafMat);
    leaf.position.set(Math.cos(ang) * 0.12, 0.58 + (i % 2) * 0.1, Math.sin(ang) * 0.12);
    leaf.rotation.z = -Math.cos(ang) * 0.42;
    leaf.rotation.x = Math.sin(ang) * 0.42;
    leaf.castShadow = true;
    g.add(leaf);
  }
  return g;
}

export function createDetailedBookshelf(woodColor) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.6 });
  const bookColors = ['#ef476f', '#ffd166', '#06d6a0', '#118ab2', '#9b5de5', '#f77f00'];

  // Outer frame
  box(g, 0.42, 1.75, 0.06, wood, 0, 0.875, -0.7);
  box(g, 0.42, 1.75, 0.06, wood, 0, 0.875, 0.7);
  box(g, 0.04, 1.75, 1.42, wood, -0.19, 0.875, 0);
  // Shelves
  const shelfYs = [0.06, 0.5, 0.94, 1.38, 1.73];
  for (const sy of shelfYs) {
    box(g, 0.4, 0.05, 1.36, wood, 0, sy, 0);
  }
  // Books on middle shelves
  for (let s = 0; s < 3; s++) {
    const baseY = shelfYs[s] + 0.025;
    for (let b = 0; b < 8; b++) {
      const bh = 0.24 + ((s * 3 + b * 5) % 10) * 0.012;
      const mat = new THREE.MeshStandardMaterial({ color: bookColors[(s * 5 + b) % bookColors.length], roughness: 0.7 });
      box(g, 0.24, bh, 0.09, mat, 0.04, baseY + bh / 2, -0.52 + b * 0.145);
    }
  }
  return g;
}

export function createDetailedKitchen(woodColor, accentColor) {
  const g = new THREE.Group();
  const cabinetMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45 });
  const counterMat = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.4 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.2 });
  const burnerMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.3, metalness: 0.4 });
  const fridgeMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.28, metalness: 0.25 });

  // Main counter
  box(g, 2.25, 0.85, 0.78, cabinetMat, 0, 0.425, 0);
  box(g, 2.32, 0.07, 0.84, counterMat, 0, 0.88, 0);
  // Sink + Faucet
  box(g, 0.62, 0.04, 0.46, metalMat, -0.45, 0.92, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8), metalMat);
  neck.position.set(-0.45, 1.06, -0.22);
  g.add(neck);
  box(g, 0.05, 0.04, 0.16, metalMat, -0.45, 1.2, -0.15);
  // Stovetop
  box(g, 0.68, 0.03, 0.48, burnerMat, 0.48, 0.92, 0);
  // Upper wall cabinet
  box(g, 2.1, 0.6, 0.36, cabinetMat, 0, 2.15, -0.2);

  // Fridge with handles
  box(g, 0.82, 1.85, 0.82, fridgeMat, 1.56, 0.925, 0);
  box(g, 0.04, 0.5, 0.05, metalMat, 1.22, 1.35, 0.43);
  box(g, 0.04, 0.35, 0.05, metalMat, 1.22, 0.65, 0.43);

  return g;
}

export function createDetailedBed(bedColor, woodColor) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.55 });
  const mattressMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.9 });
  const duvetMat = new THREE.MeshStandardMaterial({ color: bedColor, roughness: 0.88 });
  const pillowMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.9 });

  // Bed frame + Headboard
  box(g, 2.08, 0.24, 1.52, wood, 0, 0.18, 0);
  box(g, 0.12, 1.05, 1.54, wood, -1.0, 0.525, 0);
  // Mattress
  box(g, 1.94, 0.22, 1.4, mattressMat, 0.02, 0.4, 0);
  // Duvet blanket
  box(g, 1.42, 0.25, 1.44, duvetMat, 0.3, 0.42, 0);
  // 2 Pillows
  box(g, 0.36, 0.14, 0.56, pillowMat, -0.68, 0.56, -0.34);
  box(g, 0.36, 0.14, 0.56, pillowMat, -0.68, 0.56, 0.34);

  return g;
}

export function createMailbox() {
  const g = new THREE.Group();
  const postMat = new THREE.MeshStandardMaterial({ color: '#6f4e37', roughness: 0.85 });
  const boxMat = new THREE.MeshStandardMaterial({ color: '#e63946', roughness: 0.35, metalness: 0.3 });
  const flagMat = new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.4 });

  box(g, 0.1, 1.15, 0.1, postMat, 0, 0.575, 0);
  box(g, 0.32, 0.28, 0.48, boxMat, 0, 1.24, 0);
  box(g, 0.04, 0.18, 0.06, flagMat, 0.18, 1.32, 0.08);
  return g;
}

export function createCoffeeTable(woodColor) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.5 });
  box(g, 1.25, 0.08, 0.68, wood, 0, 0.42, 0);
  for (const lx of [-0.52, 0.52]) {
    for (const lz of [-0.26, 0.26]) {
      box(g, 0.08, 0.4, 0.08, wood, lx, 0.2, lz);
    }
  }
  return g;
}

export function createFloorLamp(accentColor) {
  const g = new THREE.Group();
  const metal = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.7, roughness: 0.25 });
  const shade = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: '#ffcf70',
    emissiveIntensity: 0.45,
    roughness: 0.5
  });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.06, 12), metal);
  base.position.y = 0.03;
  g.add(base);
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.45, 8), metal);
  pole.position.y = 0.75;
  pole.castShadow = true;
  g.add(pole);
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.3, 0.32, 12, 1, true), shade);
  top.position.y = 1.48;
  g.add(top);
  return g;
}

export function createToyBlocks(accentColor, sofaColor) {
  const g = new THREE.Group();
  const m1 = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.6 });
  const m2 = new THREE.MeshStandardMaterial({ color: sofaColor, roughness: 0.6 });
  const m3 = new THREE.MeshStandardMaterial({ color: '#ffca3a', roughness: 0.6 });
  box(g, 0.42, 0.42, 0.42, m1, -0.24, 0.21, 0);
  box(g, 0.42, 0.42, 0.42, m2, 0.24, 0.21, 0.08);
  box(g, 0.36, 0.36, 0.36, m3, 0, 0.6, 0.04);
  return g;
}

export function createBathtub() {
  const g = new THREE.Group();
  const tubMat = new THREE.MeshStandardMaterial({ color: '#f8fafc', roughness: 0.2, metalness: 0.05 });
  const waterMat = new THREE.MeshPhysicalMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.72, roughness: 0.08 });
  const metalMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.85, roughness: 0.2 });

  // Outer tub walls
  box(g, 1.45, 0.52, 0.1, tubMat, 0, 0.26, -0.35);
  box(g, 1.45, 0.52, 0.1, tubMat, 0, 0.26, 0.35);
  box(g, 0.1, 0.52, 0.8, tubMat, -0.68, 0.26, 0);
  box(g, 0.1, 0.52, 0.8, tubMat, 0.68, 0.26, 0);
  box(g, 1.35, 0.12, 0.7, tubMat, 0, 0.06, 0);
  // Water surface
  box(g, 1.24, 0.04, 0.58, waterMat, 0, 0.4, 0, false, false);
  // Faucet & shower pipe
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.15, 8), metalMat);
  pipe.position.set(0.62, 0.85, -0.25);
  g.add(pipe);
  box(g, 0.22, 0.04, 0.05, metalMat, 0.52, 0.65, -0.25);
  box(g, 0.16, 0.05, 0.1, metalMat, 0.54, 1.42, -0.25);
  return g;
}

export function createStudyDeskWithChair(woodColor) {
  const g = new THREE.Group();
  const wood = new THREE.MeshStandardMaterial({ color: woodColor, roughness: 0.5 });
  const metal = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.6, roughness: 0.35 });
  const lampShade = new THREE.MeshStandardMaterial({ color: '#facc15', emissive: '#facc15', emissiveIntensity: 0.6 });

  // Desk
  box(g, 1.25, 0.07, 0.65, wood, 0, 0.74, 0);
  box(g, 0.07, 0.72, 0.6, wood, -0.56, 0.36, 0);
  box(g, 0.07, 0.72, 0.6, wood, 0.56, 0.36, 0);
  // Desk lamp
  box(g, 0.14, 0.03, 0.14, metal, 0.42, 0.79, -0.18);
  box(g, 0.03, 0.32, 0.03, metal, 0.42, 0.95, -0.18);
  const shade = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.14, 10), lampShade);
  shade.position.set(0.36, 1.12, -0.14);
  shade.rotation.z = 0.5;
  g.add(shade);

  // Swivel chair in front of desk
  const cx = 0, cz = 0.52;
  const seatMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.75 });
  box(g, 0.44, 0.06, 0.44, seatMat, cx, 0.44, cz);
  box(g, 0.42, 0.44, 0.06, seatMat, cx, 0.68, cz + 0.2);
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.36, 8), metal);
  stem.position.set(cx, 0.24, cz);
  g.add(stem);
  box(g, 0.42, 0.04, 0.05, metal, cx, 0.06, cz);
  box(g, 0.05, 0.04, 0.42, metal, cx, 0.06, cz);

  return g;
}

export function createChair(color = '#dc2626') {
  const g = new THREE.Group();
  const seatMat = new THREE.MeshStandardMaterial({ color, roughness: 0.75 });
  const legMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.4, roughness: 0.5 });

  box(g, 0.48, 0.07, 0.48, seatMat, 0, 0.44, 0);
  box(g, 0.48, 0.48, 0.07, seatMat, 0, 0.7, -0.21);
  for (const lx of [-0.2, 0.2]) {
    for (const lz of [-0.2, 0.2]) {
      box(g, 0.045, 0.42, 0.045, legMat, lx, 0.21, lz);
    }
  }
  return g;
}

export const FURNITURE_CATALOG = [
  { id: 'sofa', label: '🛋️ ソファ' },
  { id: 'table', label: '🪵 テーブル' },
  { id: 'tv', label: '📺 テレビ台' },
  { id: 'bed', label: '🛏️ ベッド' },
  { id: 'study_desk', label: '💻 勉強机' },
  { id: 'chair', label: '🪑 いす' },
  { id: 'kitchen', label: '🍳 キッチン' },
  { id: 'bathtub', label: '🛁 お風呂' },
  { id: 'bookshelf', label: '📚 本棚' },
  { id: 'plant', label: '🪴 観葉植物' },
  { id: 'lamp', label: '💡 ランプ' },
  { id: 'blocks', label: '🧸 おもちゃ' }
];

export function createFurnitureByType(type, style, overrideColor = null) {
  switch (type) {
    case 'sofa': return createDetailedSofa(overrideColor || style.sofa, style.accent, style.table);
    case 'table': return createCoffeeTable(overrideColor || style.table);
    case 'tv':
    case 'tv_unit': return createTVUnit(overrideColor || style.table);
    case 'bed': return createDetailedBed(overrideColor || style.bed, style.table);
    case 'study_desk':
    case 'study_desk_with_lamp': return createStudyDeskWithChair(overrideColor || style.table);
    case 'chair': return createChair(overrideColor || '#dc2626');
    case 'kitchen':
    case 'kitchen_sink_counter': return createDetailedKitchen(style.table, overrideColor || style.accent);
    case 'bathtub':
    case 'bathtub_with_shower': return createBathtub();
    case 'bookshelf': return createDetailedBookshelf(overrideColor || style.table);
    case 'plant': return createPottedPlant();
    case 'lamp': return createFloorLamp(overrideColor || style.accent);
    case 'blocks': return createToyBlocks(style.accent, style.sofa);
    default: return createPottedPlant();
  }
}


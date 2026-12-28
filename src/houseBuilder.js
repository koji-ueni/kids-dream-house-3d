import * as THREE from 'three';
import {
  createWallTextures,
  createRoofTextures,
  createWoodFloorTexture,
  createGrassTexture,
  createStonePathTexture
} from './textures.js';
import {
  createDetailedSofa,
  createTVUnit,
  createPottedPlant,
  createDetailedBookshelf,
  createDetailedKitchen,
  createDetailedBed,
  createMailbox,
  createFurnitureByType
} from './furniture.js';

export const INTERIOR_STYLES = {
  natural: {
    name: '🪵 ナチュラル',
    floor: '#c89b6e', innerWall: '#faf3e0', rug: '#a3b18a',
    sofa: '#6c8e75', table: '#8d5524', bed: '#588157', accent: '#e9c46a'
  },
  pop: {
    name: '🎨 カラフルポップ',
    floor: '#f5d29c', innerWall: '#fffdf5', rug: '#ffbe0b',
    sofa: '#ff595e', table: '#1982c4', bed: '#8ac926', accent: '#ff924c'
  },
  princess: {
    name: '🎀 ゆめかわ',
    floor: '#f7d6dc', innerWall: '#fff5f8', rug: '#cdb4db',
    sofa: '#ffafcc', table: '#ffffff', bed: '#ffc8dd', accent: '#bde0fe'
  },
  modern: {
    name: '✨ モダン',
    floor: '#cbd5e1', innerWall: '#f8fafc', rug: '#64748b',
    sofa: '#334155', table: '#1e293b', bed: '#3b82f6', accent: '#38bdf8'
  }
};

export const sharedGrassTex = createGrassTexture();
const sharedPathTex = createStonePathTexture();
const sharedFloorTex = createWoodFloorTexture();
const sharedRoofTex = createRoofTextures();

function addBox(parent, w, h, d, mat, x, y, z, cast = true, receive = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  mesh.position.set(x, y, z);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);
  return mesh;
}

function addCollider(colliders, cx, cz, w, d, floor, offsetX = 0) {
  colliders.push({
    minX: offsetX + cx - w / 2,
    maxX: offsetX + cx + w / 2,
    minZ: cz - d / 2,
    maxZ: cz + d / 2,
    floor
  });
}

function createWindowAssembly(ww, wh, wallT, frameMat, glassMat, curtainMat, rodMat, innerSign = -1) {
  const g = new THREE.Group();
  const bar = 0.085;
  const depth = wallT + 0.08;
  // Outer recessed frame (leaving center completely open!)
  addBox(g, ww + bar * 2, bar, depth, frameMat, 0, wh / 2 + bar / 2, 0);
  addBox(g, ww + bar * 2, bar, depth, frameMat, 0, -wh / 2 - bar / 2, 0);
  addBox(g, bar, wh, depth, frameMat, -ww / 2 - bar / 2, 0, 0);
  addBox(g, bar, wh, depth, frameMat, ww / 2 + bar / 2, 0, 0);
  // Outer window sill
  addBox(g, ww + bar * 3, 0.075, depth + 0.14, frameMat, 0, -wh / 2 - bar, -innerSign * 0.05);
  // Thin mullions (crossbars)
  addBox(g, 0.04, wh, 0.04, frameMat, 0, 0, 0, false, false);
  addBox(g, ww, 0.04, 0.04, frameMat, 0, 0, 0, false, false);
  // True transparent reflective glass pane (castShadow = false so sunlight shines through!)
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(ww, wh), glassMat);
  glass.castShadow = false;
  glass.receiveShadow = false;
  g.add(glass);

  // Subtle diagonal glass glint on outside face
  const glintMat = new THREE.MeshBasicMaterial({
    color: '#ffffff',
    transparent: true,
    opacity: 0.18,
    depthWrite: false
  });
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(ww * 0.14, wh * 0.8), glintMat);
  glint.position.set(-ww * 0.15, 0, -innerSign * 0.02);
  glint.rotation.z = -0.45;
  g.add(glint);

  // Interior curtains & rod
  const cz = innerSign * (wallT / 2 + 0.09);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, ww + 0.42, 8), rodMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, wh / 2 + 0.16, cz);
  g.add(rod);
  const curtH = wh + 0.28;
  addBox(g, 0.24, curtH, 0.06, curtainMat, -ww / 2 - 0.02, 0.02, cz, false, true);
  addBox(g, 0.24, curtH, 0.06, curtainMat, ww / 2 + 0.02, 0.02, cz, false, true);

  return g;
}

// Builds a wall along local X (-length/2 .. +length/2) with real rectangular cutouts for doors & windows
function buildWallWithOpenings(parent, length, floorH, wallT, wallMat, innerWallMat, trimMat, openings, innerSign = -1) {
  const wallGroup = new THREE.Group();
  const sorted = [...openings]
    .filter(o => o.w > 0.1 && o.h > 0.1)
    .sort((a, b) => (a.pos - a.w / 2) - (b.pos - b.w / 2));

  let cursor = -length / 2;
  const rightEdge = length / 2;

  const addSolidSegment = (x0, x1, y0, y1) => {
    const segW = x1 - x0;
    const segH = y1 - y0;
    if (segW < 0.04 || segH < 0.04) return;
    const cx = (x0 + x1) / 2;
    const cy = (y0 + y1) / 2;
    addBox(wallGroup, segW, segH, wallT, wallMat, cx, cy, 0, true, true);
    addBox(wallGroup, Math.max(0.02, segW - 0.01), segH, 0.03, innerWallMat, cx, cy, innerSign * (wallT / 2 + 0.01), false, true);
    // Baseboard trim along floor if segment touches y=0
    if (y0 < 0.05) {
      addBox(wallGroup, segW, 0.12, 0.03, trimMat, cx, 0.19, innerSign * (wallT / 2 + 0.028), false, true);
    }
  };

  for (const op of sorted) {
    const ox0 = Math.max(cursor, op.pos - op.w / 2);
    const ox1 = Math.min(rightEdge, op.pos + op.w / 2);
    if (ox1 <= ox0) continue;
    // Left solid wall before opening
    if (ox0 > cursor) addSolidSegment(cursor, ox0, 0, floorH);
    // Below opening (sill wall)
    if (op.yBottom > 0.05) addSolidSegment(ox0, ox1, 0, op.yBottom);
    // Above opening (lintel wall)
    const yTop = op.yBottom + op.h;
    if (yTop < floorH - 0.05) addSolidSegment(ox0, ox1, yTop, floorH);
    cursor = ox1;
  }

  // Remaining right solid wall
  if (cursor < rightEdge) addSolidSegment(cursor, rightEdge, 0, floorH);

  parent.add(wallGroup);
  return wallGroup;
}

function createGableRoofMesh(W, H, D, roofMat, wallMat) {
  const group = new THREE.Group();
  const overhang = 0.65;
  const rw = W + overhang * 2;
  const rd = D + overhang * 2;
  const halfW = rw / 2;
  const slopeLen = Math.hypot(halfW, H);
  const angle = Math.atan2(H, halfW);
  const thick = 0.16;

  const leftSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.15, thick, rd), roofMat);
  leftSlope.position.set(-halfW / 2, H / 2, 0);
  leftSlope.rotation.z = angle;
  leftSlope.castShadow = true;
  leftSlope.receiveShadow = true;
  group.add(leftSlope);

  const rightSlope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen + 0.15, thick, rd), roofMat);
  rightSlope.position.set(halfW / 2, H / 2, 0);
  rightSlope.rotation.z = -angle;
  rightSlope.castShadow = true;
  rightSlope.receiveShadow = true;
  group.add(rightSlope);

  const shape = new THREE.Shape();
  shape.moveTo(-W / 2, 0);
  shape.lineTo(W / 2, 0);
  shape.lineTo(0, H);
  shape.closePath();
  const extrude = new THREE.ExtrudeGeometry(shape, { depth: D, bevelEnabled: false });
  extrude.translate(0, 0, -D / 2);
  const gable = new THREE.Mesh(extrude, wallMat);
  gable.castShadow = true;
  gable.receiveShadow = true;
  group.add(gable);

  return group;
}

export function buildHouseScene(houseData, cutaway = false, offsetX = 0) {
  const root = new THREE.Group();
  root.position.x = offsetX;
  const indoorLights = [];
  const lampBulbs = [];
  const colliders = [];
  const animatedDoors = [];
  const stairZones = [];
  const smokeAnchor = { enabled: false, x: 0, y: 0, z: 0 };

  const st = houseData.structure || {};
  const W = Math.max(6, Math.min(16, Number(st.width) || 10));
  const D = Math.max(6, Math.min(14, Number(st.depth) || 8));
  const floors = Math.max(1, Math.min(3, Math.round(Number(st.floors) || 1)));
  const floorH = 3.2;
  const wallT = 0.28;
  const baseH = 0.35;
  const cols = houseData.colors || {};
  const wallStyle = st.wallMaterial || 'plaster';
  const intStyle = INTERIOR_STYLES[houseData.interior?.style] || INTERIOR_STYLES.natural;
  const gardenStyle = houseData.garden?.style || 'flower';
  const op = houseData.openings || {};

  // Materials
  const wallTex = createWallTextures(wallStyle);
  const wallMat = new THREE.MeshStandardMaterial({
    color: cols.wall || '#FFF4D9',
    map: wallTex.map,
    bumpMap: wallTex.bumpMap,
    bumpScale: wallTex.bumpScale,
    roughness: wallTex.roughness,
    metalness: 0.02
  });
  const innerWallMat = new THREE.MeshStandardMaterial({
    color: intStyle.innerWall,
    roughness: 0.92
  });
  const roofMat = new THREE.MeshStandardMaterial({
    color: cols.roof || '#E85A4F',
    map: sharedRoofTex.map,
    bumpMap: sharedRoofTex.bumpMap,
    bumpScale: sharedRoofTex.bumpScale,
    roughness: sharedRoofTex.roughness,
    metalness: 0.08
  });
  const doorMat = new THREE.MeshStandardMaterial({
    color: cols.door || '#8D5524',
    roughness: 0.65,
    metalness: 0.05
  });
  const innerDoorMat = new THREE.MeshStandardMaterial({
    color: intStyle.table,
    roughness: 0.6
  });
  const frameMat = new THREE.MeshStandardMaterial({
    color: cols.windowFrame || '#FFFFFF',
    roughness: 0.45,
    metalness: 0.15
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#d8f3ff',
    transparent: true,
    opacity: 0.26,
    roughness: 0.04,
    metalness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    reflectivity: 1.0,
    envMapIntensity: 2.0,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const curtainMat = new THREE.MeshStandardMaterial({
    color: intStyle.accent,
    roughness: 0.92
  });
  const trimMat = new THREE.MeshStandardMaterial({
    color: '#f1f5f9',
    roughness: 0.55
  });
  const gutterMat = new THREE.MeshStandardMaterial({
    color: '#64748b',
    metalness: 0.45,
    roughness: 0.4
  });
  const floorMat = new THREE.MeshStandardMaterial({
    color: intStyle.floor,
    map: sharedFloorTex,
    roughness: 0.62,
    metalness: 0.04
  });
  const concreteMat = new THREE.MeshStandardMaterial({
    color: '#b8bec5',
    roughness: 0.95
  });
  const knobMat = new THREE.MeshStandardMaterial({
    color: '#ffd166',
    metalness: 0.8,
    roughness: 0.25
  });

  // Foundation
  addBox(root, W + 0.3, baseH, D + 0.3, concreteMat, 0, baseH / 2, 0);

  // Pathway & Porch steps
  const doorX = op.doorPosition === 'left' ? -W * 0.25 : op.doorPosition === 'right' ? W * 0.25 : 0;
  const pathMat = new THREE.MeshStandardMaterial({ map: sharedPathTex, roughness: 0.88 });
  addBox(root, 2.3, 0.06, 10, pathMat, doorX, 0.03, D / 2 + 5.2, false, true);
  addBox(root, 2.8, baseH * 0.55, 1.3, concreteMat, doorX, baseH * 0.275, D / 2 + 0.65);

  // Porch Light
  const porchBulbMat = new THREE.MeshStandardMaterial({
    color: '#fff3c4',
    emissive: '#ffb703',
    emissiveIntensity: 0.0
  });
  addBox(root, 0.22, 0.3, 0.22, porchBulbMat, doorX + 1.35, baseH + 2.25, D / 2 + 0.28, false, false);
  lampBulbs.push(porchBulbMat);
  const porchLight = new THREE.PointLight('#ffcf70', 0, 10, 1.8);
  porchLight.position.set(doorX + 1.35, baseH + 2.1, D / 2 + 0.6);
  root.add(porchLight);
  indoorLights.push(porchLight);

  // Stairwell geometry constants (along right wall)
  const stairW = 1.25;
  const stairX = W / 2 - wallT / 2 - stairW / 2 - 0.1;
  const stairZStart = D * 0.22;   // bottom of stairs (+Z side)
  const stairZEnd = -D * 0.28;    // top of stairs (-Z side)

  // Floors
  const visibleFloors = cutaway ? 1 : floors;
  for (let f = 0; f < visibleFloors; f++) {
    const y0 = baseH + f * floorH;
    const yMid = y0 + floorH / 2;

    // Floor slab (cut stairwell opening on upper floors so player can walk up seamlessly)
    if (f === 0 || floors <= 1) {
      addBox(root, W - 0.1, 0.14, D - 0.1, floorMat, 0, y0 + 0.07, 0, false, true);
    } else {
      const holeMinX = stairX - stairW / 2 - 0.15;
      const leftSlabW = holeMinX - (-W / 2 + 0.05);
      if (leftSlabW > 0.2) {
        addBox(root, leftSlabW, 0.14, D - 0.1, floorMat, -W / 2 + 0.05 + leftSlabW / 2, y0 + 0.07, 0, false, true);
      }
      // Strip behind stairwell (-Z)
      const rightStripW = (W / 2 - 0.05) - holeMinX;
      const backLen = (stairZEnd - 0.1) - (-D / 2 + 0.05);
      if (backLen > 0.2) {
        addBox(root, rightStripW, 0.14, backLen, floorMat, holeMinX + rightStripW / 2, y0 + 0.07, -D / 2 + 0.05 + backLen / 2, false, true);
      }
      // Strip in front of stairwell (+Z)
      const frontLen = (D / 2 - 0.05) - (stairZStart + 0.1);
      if (frontLen > 0.2) {
        addBox(root, rightStripW, 0.14, frontLen, floorMat, holeMinX + rightStripW / 2, y0 + 0.07, stairZStart + 0.1 + frontLen / 2, false, true);
      }
      // Safety railing along stairwell opening
      addBox(root, 0.08, 0.9, Math.abs(stairZStart - stairZEnd), frameMat, holeMinX, y0 + 0.52, (stairZStart + stairZEnd) / 2);
    }

    // Collect window openings per side for this floor
    const sideOpenings = { front: [], back: [], left: [], right: [] };
    const winList = (op.windows || []).filter(w => (w.floor || 1) === f + 1);
    for (const w of winList) {
      if (!sideOpenings[w.side]) continue;
      const count = Math.max(1, Math.min(4, w.count || 2));
      const isFrontBack = w.side === 'front' || w.side === 'back';
      const span = (isFrontBack ? W : D) - 2.0;
      for (let i = 0; i < count; i++) {
        const t = count === 1 ? 0 : -0.5 + i / (count - 1);
        const offset = t * span * 0.72;
        if (f === 0 && w.side === 'front' && Math.abs(offset - doorX) < 1.85) continue;
        const ww = w.shape === 'round' ? 1.05 : 1.2;
        const wh = w.shape === 'arch' ? 1.35 : 1.08;
        const yBottom = 1.65 - wh / 2;
        sideOpenings[w.side].push({ pos: offset, w: ww, h: wh, yBottom, isWindow: true });
      }
    }

    // Front door opening on floor 1
    const doorW = op.doorStyle === 'double' ? 2.4 : 1.9;
    const doorH = 2.35;
    if (f === 0) {
      sideOpenings.front.push({ pos: doorX, w: doorW, h: doorH, yBottom: 0, isWindow: false });
    }

    // Build 4 Exterior Walls with REAL cutouts (windows & door) + Baseboards
    // 1. Back wall (-Z, rotated PI so local +Z faces -Z outside, innerSign = -1 faces +Z inside)
    const backWall = buildWallWithOpenings(root, W, floorH, wallT, wallMat, innerWallMat, trimMat, sideOpenings.back, -1);
    backWall.position.set(0, y0, -D / 2);
    backWall.rotation.y = Math.PI;
    addCollider(colliders, 0, -D / 2, W, wallT + 0.2, f);

    // 2. Left wall (-X, rotated -PI/2 so local +Z faces -X outside, innerSign = -1 faces +X inside)
    const leftWall = buildWallWithOpenings(root, D, floorH, wallT, wallMat, innerWallMat, trimMat, sideOpenings.left, -1);
    leftWall.position.set(-W / 2, y0, 0);
    leftWall.rotation.y = -Math.PI / 2;
    addCollider(colliders, -W / 2, 0, wallT + 0.2, D, f);

    // 3. Right wall (+X, rotated +PI/2 so local +Z faces +X outside, innerSign = -1 faces -X inside)
    const rightWall = buildWallWithOpenings(root, D, floorH, wallT, wallMat, innerWallMat, trimMat, sideOpenings.right, -1);
    rightWall.position.set(W / 2, y0, 0);
    rightWall.rotation.y = Math.PI / 2;
    addCollider(colliders, W / 2, 0, wallT + 0.2, D, f);

    // 4. Front wall (+Z, innerSign = -1 faces -Z inside)
    const frontWall = buildWallWithOpenings(root, W, floorH, wallT, wallMat, innerWallMat, trimMat, sideOpenings.front, -1);
    frontWall.position.set(0, y0, D / 2);

    if (f === 0) {
      const leftEnd = doorX - doorW / 2;
      const rightStart = doorX + doorW / 2;
      const leftW = leftEnd - (-W / 2);
      const rightW = (W / 2) - rightStart;
      if (leftW > 0.1) addCollider(colliders, -W / 2 + leftW / 2, D / 2, leftW, wallT + 0.2, f);
      if (rightW > 0.1) addCollider(colliders, rightStart + rightW / 2, D / 2, rightW, wallT + 0.2, f);

      // Door frame
      addBox(root, 0.14, doorH, wallT + 0.08, frameMat, leftEnd, y0 + doorH / 2, D / 2);
      addBox(root, 0.14, doorH, wallT + 0.08, frameMat, rightStart, y0 + doorH / 2, D / 2);
      addBox(root, doorW + 0.16, 0.14, wallT + 0.08, frameMat, doorX, y0 + doorH, D / 2);

      // Front Door Awning (ひさし)
      addBox(root, doorW + 0.9, 0.1, 1.05, roofMat, doorX, y0 + doorH + 0.26, D / 2 + 0.52);
      addBox(root, 0.08, 0.36, 0.8, frameMat, leftEnd - 0.2, y0 + doorH + 0.05, D / 2 + 0.38);
      addBox(root, 0.08, 0.36, 0.8, frameMat, rightStart + 0.2, y0 + doorH + 0.05, D / 2 + 0.38);

      // Animated Front Door (hinged on leftEnd)
      const doorPivot = new THREE.Group();
      doorPivot.position.set(leftEnd + 0.07, y0, D / 2);
      const leafW = doorW - 0.14;
      addBox(doorPivot, leafW, doorH - 0.08, 0.1, doorMat, leafW / 2, doorH / 2, 0);
      addBox(doorPivot, 0.12, 0.12, 0.18, knobMat, leafW - 0.22, 1.05, 0);
      root.add(doorPivot);
      animatedDoors.push({
        pivot: doorPivot,
        hingeX: doorX,
        hingeZ: D / 2,
        closedAngle: 0,
        openAngle: -Math.PI * 0.56,
        currentAngle: 0,
        floor: 0
      });
    } else {
      addCollider(colliders, 0, D / 2, W, wallT + 0.2, f);
    }

    // Place true transparent windows + curtains into each cutout
    const wallMap = { front: frontWall, back: backWall, left: leftWall, right: rightWall };
    for (const [side, list] of Object.entries(sideOpenings)) {
      const parentWall = wallMap[side];
      for (const o of list) {
        if (!o.isWindow) continue;
        const win = createWindowAssembly(o.w, o.h, wallT, frameMat, glassMat, curtainMat, frameMat, -1);
        win.position.set(o.pos, o.yBottom + o.h / 2, 0);
        parentWall.add(win);
      }
    }

    // Dynamic Interior Partition Walls: Priority 1 = floorGrids[f] (ASCII grid), Priority 2 = structure.layout
    const floorGrid = Array.isArray(houseData.floorGrids) ? houseData.floorGrids[f] : null;
    const floorRoomsForLayout = Array.isArray(houseData.rooms)
      ? houseData.rooms.filter(r => (r.floor || 1) === f + 1 && r.zone !== 'under_stairs')
      : [];
    let floorLayout = st.layout || (floorRoomsForLayout.length >= 3 ? 'three_rooms' : floorRoomsForLayout.length === 1 ? 'open' : 'split_lr');

    if (Array.isArray(floorGrid) && floorGrid.length > 0) {
      // Grid-based custom room layout! ('#' = interior wall, 'D' = animated door)
      const rows = floorGrid.length;
      const cols = Math.max(...floorGrid.map(r => String(r).length));
      if (cols > 0 && rows > 0) {
        const innerW = W - wallT * 2;
        const innerD = D - wallT * 2;
        const cellW = innerW / cols;
        const cellD = innerD / rows;
        const pDoorH = 2.25;
        for (let r = 0; r < rows; r++) {
          const rowStr = String(floorGrid[r]);
          for (let c = 0; c < rowStr.length; c++) {
            const ch = rowStr[c];
            const cx = -innerW / 2 + (c + 0.5) * cellW;
            const cz = -innerD / 2 + (r + 0.5) * cellD;
            if (ch === '#') {
              const bw = Math.min(cellW, 0.24);
              const bd = Math.min(cellD, 0.24);
              // Stretch along neighboring '#' cells for clean connected walls
              const hasH = (rowStr[c - 1] === '#' || rowStr[c + 1] === '#' || rowStr[c - 1] === 'D' || rowStr[c + 1] === 'D');
              const hasV = ((floorGrid[r - 1] && (floorGrid[r - 1][c] === '#' || floorGrid[r - 1][c] === 'D')) ||
                            (floorGrid[r + 1] && (floorGrid[r + 1][c] === '#' || floorGrid[r + 1][c] === 'D')));
              const wSeg = hasH ? cellW : bw;
              const dSeg = hasV ? cellD : bd;
              addBox(root, wSeg, floorH, dSeg, innerWallMat, cx, yMid, cz);
              addBox(root, wSeg + 0.03, 0.12, dSeg + 0.03, trimMat, cx, y0 + 0.19, cz, false, true);
              addCollider(colliders, cx, cz, wSeg + 0.1, dSeg + 0.1, f);
            } else if (ch === 'D') {
              const doorSpan = Math.min(cellW, cellD, 1.45);
              addBox(root, doorSpan, floorH - pDoorH, 0.18, innerWallMat, cx, y0 + pDoorH + (floorH - pDoorH) / 2, cz);
              const pPivot = new THREE.Group();
              pPivot.position.set(cx - doorSpan / 2, y0, cz);
              addBox(pPivot, doorSpan - 0.08, pDoorH - 0.06, 0.08, innerDoorMat, (doorSpan - 0.08) / 2, pDoorH / 2, 0);
              addBox(pPivot, 0.1, 0.1, 0.16, knobMat, doorSpan - 0.22, 1.0, 0);
              root.add(pPivot);
              animatedDoors.push({
                pivot: pPivot, hingeX: cx, hingeZ: cz,
                closedAngle: 0, openAngle: Math.PI * 0.52, currentAngle: 0, floor: f
              });
            }
          }
        }
      }
      floorLayout = 'grid_handled';
    }

    const buildVerticalPartition = (px, doorZ) => {
      const pDoorW = 1.45;
      const pDoorH = 2.25;
      const pT = 0.16;
      const bLen = (doorZ - pDoorW / 2) - (-D / 2 + wallT / 2);
      const fLen = (D / 2 - wallT / 2) - (doorZ + pDoorW / 2);
      if (bLen > 0.3) {
        const bz = -D / 2 + wallT / 2 + bLen / 2;
        addBox(root, pT, floorH, bLen, innerWallMat, px, yMid, bz);
        addBox(root, pT + 0.04, 0.12, bLen, trimMat, px, y0 + 0.19, bz, false, true);
        addCollider(colliders, px, bz, pT + 0.15, bLen, f);
      }
      if (fLen > 0.3) {
        const fz = doorZ + pDoorW / 2 + fLen / 2;
        addBox(root, pT, floorH, fLen, innerWallMat, px, yMid, fz);
        addBox(root, pT + 0.04, 0.12, fLen, trimMat, px, y0 + 0.19, fz, false, true);
        addCollider(colliders, px, fz, pT + 0.15, fLen, f);
      }
      addBox(root, pT, floorH - pDoorH, pDoorW, innerWallMat, px, y0 + pDoorH + (floorH - pDoorH) / 2, doorZ);
      addBox(root, pT + 0.06, pDoorH, 0.09, frameMat, px, y0 + pDoorH / 2, doorZ - pDoorW / 2);
      addBox(root, pT + 0.06, pDoorH, 0.09, frameMat, px, y0 + pDoorH / 2, doorZ + pDoorW / 2);
      addBox(root, pT + 0.06, 0.09, pDoorW + 0.1, frameMat, px, y0 + pDoorH, doorZ);

      const pPivot = new THREE.Group();
      pPivot.position.set(px, y0, doorZ - pDoorW / 2 + 0.05);
      const leafW = pDoorW - 0.1;
      addBox(pPivot, 0.08, pDoorH - 0.06, leafW, innerDoorMat, 0, pDoorH / 2, leafW / 2);
      addBox(pPivot, 0.16, 0.1, 0.1, knobMat, 0, 1.0, leafW - 0.18);
      root.add(pPivot);
      animatedDoors.push({
        pivot: pPivot, hingeX: px, hingeZ: doorZ,
        closedAngle: 0, openAngle: Math.PI * 0.52, currentAngle: 0, floor: f
      });
    };

    if (floorLayout === 'split_lr') {
      buildVerticalPartition(-0.35, 0.2);
    } else if (floorLayout === 'three_rooms') {
      buildVerticalPartition(-W * 0.17, 0.2);
      buildVerticalPartition(W * 0.17, 0.2);
    } else if (floorLayout === 'split_fb') {
      // Horizontal front/back partition with center door
      const pz = -0.25;
      const pDoorX = 0;
      const pDoorW = 1.6;
      const pDoorH = 2.25;
      const pT = 0.16;
      const lLen = (pDoorX - pDoorW / 2) - (-W / 2 + wallT / 2);
      const rLen = (W / 2 - wallT / 2) - (pDoorX + pDoorW / 2);
      if (lLen > 0.3) {
        const lx = -W / 2 + wallT / 2 + lLen / 2;
        addBox(root, lLen, floorH, pT, innerWallMat, lx, yMid, pz);
        addBox(root, lLen, 0.12, pT + 0.04, trimMat, lx, y0 + 0.19, pz, false, true);
        addCollider(colliders, lx, pz, lLen, pT + 0.15, f);
      }
      if (rLen > 0.3) {
        const rx = pDoorX + pDoorW / 2 + rLen / 2;
        addBox(root, rLen, floorH, pT, innerWallMat, rx, yMid, pz);
        addBox(root, rLen, 0.12, pT + 0.04, trimMat, rx, y0 + 0.19, pz, false, true);
        addCollider(colliders, rx, pz, rLen, pT + 0.15, f);
      }
      addBox(root, pDoorW, floorH - pDoorH, pT, innerWallMat, pDoorX, y0 + pDoorH + (floorH - pDoorH) / 2, pz);
    }
    // floorLayout === 'open' -> no interior partition walls (wide open room!)

    // Balcony
    if (f === 1 && st.balcony) {
      const bw = W * 0.56;
      addBox(root, bw, 0.18, 2.0, concreteMat, 0, y0 + 0.09, D / 2 + 1.0);
      addBox(root, bw, 0.08, 0.08, frameMat, 0, y0 + 1.05, D / 2 + 1.94);
      addBox(root, 0.08, 0.08, 1.94, frameMat, -bw / 2, y0 + 1.05, D / 2 + 1.0);
      addBox(root, 0.08, 0.08, 1.94, frameMat, bw / 2, y0 + 1.05, D / 2 + 1.0);
      const balGlass = new THREE.Mesh(new THREE.BoxGeometry(bw - 0.1, 0.85, 0.04), glassMat);
      balGlass.position.set(0, y0 + 0.58, D / 2 + 1.94);
      root.add(balGlass);
    }

    // Ceiling pendant lights (one per room!)
    for (const lx of [-W * 0.27, W * 0.22]) {
      const bulbMat = new THREE.MeshStandardMaterial({
        color: '#fff8e7',
        emissive: '#ffcf70',
        emissiveIntensity: 0.25
      });
      lampBulbs.push(bulbMat);
      const shadeMat = new THREE.MeshStandardMaterial({ color: intStyle.accent, roughness: 0.4 });
      const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.42, 8), frameMat);
      cord.position.set(lx, y0 + floorH - 0.22, 0);
      root.add(cord);
      const shade = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.2, 16, 1, true), shadeMat);
      shade.position.set(lx, y0 + floorH - 0.48, 0);
      root.add(shade);
      const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 12, 12), bulbMat);
      bulb.position.set(lx, y0 + floorH - 0.54, 0);
      root.add(bulb);

      const roomLight = new THREE.PointLight('#ffe2a8', 0.35, Math.max(W, D) * 1.1, 1.6);
      roomLight.position.set(lx, y0 + floorH - 0.72, 0);
      root.add(roomLight);
      indoorLights.push(roomLight);
    }

    // Interior furniture + stairs
    buildInterior(root, colliders, stairZones, f, y0, floorH, W, D, intStyle, floors, stairX, stairW, stairZStart, stairZEnd, houseData.rooms, st.stairs);
  }

  // Roof
  if (!cutaway) {
    const roofY = baseH + floors * floorH;
    const rType = st.roofType || 'gable';
    if (rType === 'gable') {
      const gable = createGableRoofMesh(W, 2.7, D, roofMat, wallMat);
      gable.position.set(0, roofY, 0);
      root.add(gable);
    } else if (rType === 'asymmetric') {
      // Left pitched tile roof + right flat modern roof (matches child's drawing!)
      const leftW = W * 0.36;
      const rightW = W - leftW;
      const slopeH = 2.4;
      const slopeLen = Math.hypot(leftW + 0.5, slopeH);
      const ang = Math.atan2(slopeH, leftW + 0.5);
      const slope = new THREE.Mesh(new THREE.BoxGeometry(slopeLen, 0.16, D + 0.8), roofMat);
      slope.position.set(-W / 2 + leftW / 2 - 0.15, roofY + slopeH / 2, 0);
      slope.rotation.z = ang;
      slope.castShadow = true;
      slope.receiveShadow = true;
      root.add(slope);
      // Right flat roof deck
      addBox(root, rightW + 0.5, 0.3, D + 0.5, roofMat, -W / 2 + leftW + rightW / 2, roofY + 0.15, 0);
    } else if (rType === 'pyramid') {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(Math.hypot(W, D) * 0.56, 3.4, 4), roofMat);
      cone.position.set(0, roofY + 1.7, 0);
      cone.rotation.y = Math.PI / 4;
      cone.castShadow = true;
      cone.receiveShadow = true;
      root.add(cone);
    } else if (rType === 'flat') {
      addBox(root, W + 0.5, 0.32, D + 0.5, roofMat, 0, roofY + 0.16, 0);
      addBox(root, W + 0.3, 0.7, 0.1, frameMat, 0, roofY + 0.65, D / 2 + 0.12);
      addBox(root, W + 0.3, 0.7, 0.1, frameMat, 0, roofY + 0.65, -D / 2 - 0.12);
      addBox(root, 0.1, 0.7, D + 0.3, frameMat, -W / 2 - 0.12, roofY + 0.65, 0);
      addBox(root, 0.1, 0.7, D + 0.3, frameMat, W / 2 + 0.12, roofY + 0.65, 0);
    } else if (rType === 'castle') {
      addBox(root, W + 0.2, 0.4, D + 0.2, wallMat, 0, roofY + 0.2, 0);
      const corners = [[-W / 2, -D / 2], [W / 2, -D / 2], [-W / 2, D / 2], [W / 2, D / 2]];
      for (const [cx, cz] of corners) {
        const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.05, roofY + 1.3, 14), wallMat);
        tower.position.set(cx, (roofY + 1.3) / 2, cz);
        tower.castShadow = true;
        tower.receiveShadow = true;
        root.add(tower);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(1.28, 2.3, 14), roofMat);
        cap.position.set(cx, roofY + 1.3 + 1.15, cz);
        cap.castShadow = true;
        root.add(cap);
      }
      for (let bx = -W / 2 + 1.2; bx <= W / 2 - 1.2; bx += 1.6) {
        addBox(root, 0.7, 0.65, 0.32, wallMat, bx, roofY + 0.7, D / 2);
        addBox(root, 0.7, 0.65, 0.32, wallMat, bx, roofY + 0.7, -D / 2);
      }
    }

    if (st.chimney) {
      const brickTex = createWallTextures('brick');
      const chimMat = new THREE.MeshStandardMaterial({
        color: '#a44a3f',
        map: brickTex.map,
        bumpMap: brickTex.bumpMap,
        bumpScale: 0.05,
        roughness: 0.9
      });
      const cx = W * 0.28, cz = -D * 0.18;
      addBox(root, 1.05, 2.7, 1.05, chimMat, cx, roofY + 1.5, cz);
      addBox(root, 1.3, 0.22, 1.3, concreteMat, cx, roofY + 2.9, cz);
      smokeAnchor.enabled = true;
      smokeAnchor.x = cx;
      smokeAnchor.y = roofY + 3.1;
      smokeAnchor.z = cz;
    }
  }

  // Architectural Details: Corner Rain Gutters (雨どい)
  if (!cutaway && (st.roofType || 'gable') !== 'castle') {
    const gutterH = baseH + floors * floorH;
    const corners = [
      [-W / 2 - 0.14, -D / 2 - 0.14],
      [W / 2 + 0.14, -D / 2 - 0.14],
      [-W / 2 - 0.14, D / 2 + 0.14],
      [W / 2 + 0.14, D / 2 + 0.14]
    ];
    for (const [gx, gz] of corners) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, gutterH, 8), gutterMat);
      pipe.position.set(gx, gutterH / 2, gz);
      pipe.castShadow = true;
      root.add(pipe);
    }
    // Horizontal eaves gutters
    addBox(root, W + 0.5, 0.08, 0.1, gutterMat, 0, gutterH, D / 2 + 0.22);
    addBox(root, W + 0.5, 0.08, 0.1, gutterMat, 0, gutterH, -D / 2 - 0.22);
  }

  // Front Gate Pillar & Garden Lamp (夜に光る門柱外灯)
  const gateX = doorX - 1.75;
  const gateZ = D / 2 + 6.4;
  addBox(root, 0.42, 1.35, 0.42, concreteMat, gateX, 0.675, gateZ);
  const gateBulbMat = new THREE.MeshStandardMaterial({
    color: '#fff3c4',
    emissive: '#ffb703',
    emissiveIntensity: 0.15
  });
  lampBulbs.push(gateBulbMat);
  addBox(root, 0.24, 0.26, 0.24, gateBulbMat, gateX, 1.48, gateZ, false, false);
  const gateLight = new THREE.PointLight('#ffd166', 0, 8, 1.8);
  gateLight.position.set(gateX, 1.65, gateZ);
  root.add(gateLight);
  indoorLights.push(gateLight);

  // Free-form customShapes[] (slides, towers, stars, ponds, tunnels, original kids' creations!)
  if (Array.isArray(houseData.customShapes)) {
    for (const s of houseData.customShapes) {
      const w = Math.max(0.05, Math.min(24, Number(s.w) || 1));
      const h = Math.max(0.05, Math.min(24, Number(s.h) || 1));
      const d = Math.max(0.05, Math.min(24, Number(s.d) || 1));
      let geo;
      if (s.shape === 'cylinder') {
        geo = new THREE.CylinderGeometry(w / 2, d / 2, h, 16);
      } else if (s.shape === 'cone') {
        geo = new THREE.ConeGeometry(w / 2, h, 16);
      } else if (s.shape === 'sphere') {
        geo = new THREE.SphereGeometry(w / 2, 16, 12);
      } else {
        geo = new THREE.BoxGeometry(w, h, d);
      }
      const col = s.color || '#ff595e';
      let mat;
      if (s.material === 'glass') {
        mat = new THREE.MeshPhysicalMaterial({ color: col, transparent: true, opacity: 0.45, roughness: 0.06, clearcoat: 1.0 });
      } else if (s.material === 'metal') {
        mat = new THREE.MeshStandardMaterial({ color: col, metalness: 0.8, roughness: 0.25 });
      } else if (s.material === 'glow') {
        mat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.1, roughness: 0.3 });
      } else if (s.material === 'wood') {
        mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.65 });
      } else {
        mat = new THREE.MeshStandardMaterial({ color: col, roughness: 0.85 });
      }
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(Number(s.x) || 0, Number(s.y) || h / 2, Number(s.z) || 0);
      mesh.rotation.set(Number(s.rotX) || 0, Number(s.rotY) || 0, Number(s.rotZ) || 0);
      mesh.castShadow = s.material !== 'glass';
      mesh.receiveShadow = true;
      root.add(mesh);
    }
  }

  // User-placed custom furniture
  if (Array.isArray(houseData.customFurniture)) {
    for (const item of houseData.customFurniture) {
      const mesh = createFurnitureByType(item.type, intStyle);
      mesh.position.set(item.x, item.y, item.z);
      mesh.rotation.y = item.rotY || 0;
      root.add(mesh);
    }
  }

  // Garden (with instanced grass, pebbles & swaying trees)
  const swayTrees = [];
  buildGarden(root, W, D, gardenStyle, swayTrees);

  // Shift world-space metadata by offsetX for multi-house support
  if (offsetX !== 0) {
    for (const c of colliders) {
      c.minX += offsetX;
      c.maxX += offsetX;
    }
    for (const d of animatedDoors) {
      d.hingeX += offsetX;
    }
    for (const s of stairZones) {
      s.minX += offsetX;
      s.maxX += offsetX;
    }
    if (smokeAnchor.enabled) {
      smokeAnchor.x += offsetX;
    }
  }

  return { root, indoorLights, lampBulbs, smokeAnchor, baseH, floorH, colliders, animatedDoors, stairZones, swayTrees, width: W, depth: D, offsetX };
}

function buildInterior(root, colliders, stairZones, floorIdx, y0, floorH, W, D, st, totalFloors, stairX, stairW, stairZStart, stairZEnd, v2Rooms = null, stairsConfig = null) {
  const rugMat = new THREE.MeshStandardMaterial({ color: st.rug, roughness: 0.95 });
  const sofaMat = new THREE.MeshStandardMaterial({ color: st.sofa, roughness: 0.85 });
  const tableMat = new THREE.MeshStandardMaterial({ color: st.table, roughness: 0.55 });
  const accentMat = new THREE.MeshStandardMaterial({ color: st.accent, roughness: 0.5 });

  // Left room rug
  addBox(root, W * 0.32, 0.03, D * 0.36, rugMat, -W * 0.27, y0 + 0.155, 0.1, false, true);

  const floorRooms = Array.isArray(v2Rooms) ? v2Rooms.filter(r => (r.floor || 1) === floorIdx + 1) : [];

  if (floorRooms.length > 0) {
    // V2 Schema: Zone-based room furniture placement
    for (const room of floorRooms) {
      let baseX = 0;
      let baseZ = -D * 0.18;
      if (room.zone === 'left') baseX = -W * 0.28;
      else if (room.zone === 'center') baseX = 0.65;
      else if (room.zone === 'center-right') baseX = W * 0.12;
      else if (room.zone === 'right') baseX = W * 0.22;
      else if (room.zone === 'under_stairs') {
        baseX = stairX - 0.1;
        baseZ = -D / 2 + 1.0;
      }

      const items = Array.isArray(room.furniture) ? room.furniture : [];
      items.forEach((fItem, idx) => {
        const count = Math.max(1, Math.min(4, Number(fItem.count) || 1));
        for (let c = 0; c < count; c++) {
          const mesh = createFurnitureByType(fItem.type, st, fItem.color || null);
          const spreadX = (idx - (items.length - 1) / 2) * 1.65 + (c - (count - 1) / 2) * 0.72;
          const fx = Math.max(-W / 2 + 1.1, Math.min(W / 2 - 1.1, baseX + spreadX));
          const fz = fItem.placement === 'back' ? -D / 2 + 0.85 : baseZ + (idx % 2) * 0.8;
          mesh.position.set(fx, y0 + 0.14, fz);
          root.add(mesh);
        }
      });
    }
  } else if (floorIdx === 0) {
    // Default 1F layout
    const sx = -W * 0.28, sz = -D * 0.25;
    const sofa = createDetailedSofa(st.sofa, st.accent, st.table);
    sofa.position.set(sx, y0 + 0.14, sz);
    root.add(sofa);
    addCollider(colliders, sx, sz, 2.25, 0.92, floorIdx);

    addBox(root, 1.25, 0.08, 0.68, tableMat, sx, y0 + 0.55, sz + 1.15);
    addBox(root, 0.08, 0.4, 0.08, tableMat, sx - 0.52, y0 + 0.35, sz + 0.88);
    addBox(root, 0.08, 0.4, 0.08, tableMat, sx + 0.52, y0 + 0.35, sz + 0.88);
    addBox(root, 0.08, 0.4, 0.08, tableMat, sx - 0.52, y0 + 0.35, sz + 1.42);
    addBox(root, 0.08, 0.4, 0.08, tableMat, sx + 0.52, y0 + 0.35, sz + 1.42);
    addCollider(colliders, sx, sz + 1.15, 1.25, 0.68, floorIdx);

    const tv = createTVUnit(st.table);
    tv.position.set(sx, y0 + 0.14, D / 2 - 0.55);
    tv.rotation.y = Math.PI;
    root.add(tv);
    addCollider(colliders, sx, D / 2 - 0.55, 1.7, 0.45, floorIdx);

    const plant = createPottedPlant();
    plant.position.set(-W / 2 + 0.65, y0 + 0.14, -D / 2 + 0.65);
    root.add(plant);

    const shelf = createDetailedBookshelf(st.table);
    shelf.position.set(-W / 2 + 0.44, y0 + 0.14, D * 0.16);
    root.add(shelf);
    addCollider(colliders, -W / 2 + 0.46, D * 0.16, 0.5, 1.45, floorIdx);

    const kx = W * 0.15, kz = -D / 2 + 0.65;
    const kitchen = createDetailedKitchen(st.table, st.accent);
    kitchen.position.set(kx, y0 + 0.14, kz);
    root.add(kitchen);
    addCollider(colliders, kx, kz, 2.25, 0.8, floorIdx);
    addCollider(colliders, kx + 1.56, kz, 0.85, 0.85, floorIdx);
  } else {
    // Default 2F+ layout
    const bx = -W * 0.28, bz = -D * 0.22;
    const bed = createDetailedBed(st.bed, st.table);
    bed.position.set(bx, y0 + 0.14, bz);
    root.add(bed);
    addCollider(colliders, bx, bz, 2.08, 1.52, floorIdx);

    const plant = createPottedPlant();
    plant.position.set(-W / 2 + 0.65, y0 + 0.14, D / 2 - 0.65);
    root.add(plant);

    const dx = W * 0.14, dz = -D * 0.26;
    addBox(root, 1.45, 0.08, 0.75, tableMat, dx, y0 + 0.78, dz);
    addBox(root, 0.1, 0.64, 0.68, tableMat, dx - 0.64, y0 + 0.46, dz);
    addBox(root, 0.1, 0.64, 0.68, tableMat, dx + 0.64, y0 + 0.46, dz);
    addCollider(colliders, dx, dz, 1.45, 0.75, floorIdx);

    addBox(root, 0.45, 0.45, 0.45, accentMat, W * 0.1, y0 + 0.38, D * 0.22);
    addBox(root, 0.45, 0.45, 0.45, sofaMat, W * 0.18, y0 + 0.38, D * 0.25);
  }

  // Optional under-stairs bathroom on 1F
  if (floorIdx === 0 && stairsConfig?.underStairsRoom === 'bathroom') {
    const tub = createFurnitureByType('bathtub', st);
    tub.position.set(stairX - 0.15, y0 + 0.14, -D / 2 + 0.9);
    root.add(tub);
  }

  // Walkable Stairs to next floor!
  if (floorIdx < totalFloors - 1) {
    const steps = 10;
    const stepH = floorH / steps;
    const totalZ = stairZStart - stairZEnd;
    const stepD = totalZ / steps;
    const slatMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.5 });
    for (let s = 0; s < steps; s++) {
      const sz = stairZStart - (s + 0.5) * stepD;
      const sy = y0 + (s + 0.5) * stepH;
      addBox(root, stairW, stepH, stepD + 0.04, tableMat, stairX, sy, sz);
      // Vertical slat railing (matches child's drawing!)
      if (stairsConfig?.railing === 'vertical_slats' || stairsConfig?.type === 'switchback') {
        const postH = floorH - (s * stepH) + 0.6;
        addBox(root, 0.05, postH, 0.05, slatMat, stairX - stairW / 2, y0 + s * stepH + postH / 2, sz, false, false);
      }
    }
    stairZones.push({
      minX: stairX - stairW / 2 - 0.15,
      maxX: stairX + stairW / 2 + 0.15,
      zStart: stairZStart,
      zEnd: stairZEnd,
      yStart: y0,
      yEnd: y0 + floorH,
      fromFloor: floorIdx,
      toFloor: floorIdx + 1
    });
  }
}

function addTree(root, x, z, scale = 1, swayList = null) {
  const trunkMat = new THREE.MeshStandardMaterial({ color: '#6f4e37', roughness: 0.94 });
  const leafColors = ['#2d6a4f', '#40916c', '#52b788', '#74c69d'];

  const tree = new THREE.Group();
  tree.position.set(x, 0, z);

  // Main trunk
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.16 * scale, 0.3 * scale, 2.2 * scale, 10), trunkMat);
  trunk.position.y = 1.1 * scale;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  tree.add(trunk);

  // Two natural branches
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * scale, 0.12 * scale, 1.1 * scale, 7), trunkMat);
  b1.position.set(0.32 * scale, 1.85 * scale, 0.1 * scale);
  b1.rotation.z = -0.55;
  b1.castShadow = true;
  tree.add(b1);

  const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.06 * scale, 0.11 * scale, 1.0 * scale, 7), trunkMat);
  b2.position.set(-0.3 * scale, 1.75 * scale, -0.15 * scale);
  b2.rotation.z = 0.52;
  b2.rotation.x = -0.25;
  b2.castShadow = true;
  tree.add(b2);

  // Layered canopy group (sways gently in the wind)
  const canopy = new THREE.Group();
  canopy.position.set(0, 2.4 * scale, 0);
  const puffs = [
    [0, 0.2, 0, 1.15, 0],
    [0.65, -0.1, 0.2, 0.85, 1],
    [-0.62, -0.15, -0.25, 0.82, 2],
    [0.15, 0.85, -0.1, 0.78, 3],
    [-0.2, 0.35, 0.58, 0.75, 1]
  ];
  for (const [px, py, pz, r, ci] of puffs) {
    const mat = new THREE.MeshStandardMaterial({ color: leafColors[ci], roughness: 0.85 });
    const m = new THREE.Mesh(new THREE.DodecahedronGeometry(r * scale, 1), mat);
    m.position.set(px * scale, py * scale, pz * scale);
    m.castShadow = true;
    m.receiveShadow = true;
    canopy.add(m);
  }
  tree.add(canopy);
  root.add(tree);

  if (swayList) {
    swayList.push({ obj: canopy, phase: x * 0.7 + z * 0.5 });
  }
}

function addFlower(root, x, z, color) {
  const stemMat = new THREE.MeshStandardMaterial({ color: '#2d6a4f', roughness: 0.9 });
  const petalMat = new THREE.MeshStandardMaterial({ color, roughness: 0.7 });
  const centerMat = new THREE.MeshStandardMaterial({ color: '#ffd166', roughness: 0.6 });
  addBox(root, 0.06, 0.36, 0.06, stemMat, x, 0.18, z, false, false);
  const head = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18, 0), petalMat);
  head.position.set(x, 0.42, z);
  head.castShadow = true;
  root.add(head);
  const dot = new THREE.Mesh(new THREE.SphereGeometry(0.08, 6, 6), centerMat);
  dot.position.set(x, 0.52, z);
  root.add(dot);
}

function buildGarden(root, W, D, style, swayTrees = []) {
  // Mailbox next to front pathway
  const mb = createMailbox();
  mb.position.set(1.85, 0, D / 2 + 5.8);
  root.add(mb);

  // Instanced 3D Grass Tufts & Pebbles around the house (excluding house footprint & pathway)
  const grassCount = 320;
  const grassGeo = new THREE.ConeGeometry(0.055, 0.34, 4);
  grassGeo.translate(0, 0.17, 0);
  const grassMat = new THREE.MeshStandardMaterial({ color: '#4ea832', roughness: 0.9 });
  const grassMesh = new THREE.InstancedMesh(grassGeo, grassMat, grassCount);
  grassMesh.receiveShadow = true;

  const pebbleCount = 55;
  const pebbleGeo = new THREE.DodecahedronGeometry(0.09, 0);
  const pebbleMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', roughness: 0.85 });
  const pebbleMesh = new THREE.InstancedMesh(pebbleGeo, pebbleMat, pebbleCount);
  pebbleMesh.castShadow = true;
  pebbleMesh.receiveShadow = true;

  const dummy = new THREE.Object3D();
  const isClearYard = (x, z) => {
    if (Math.abs(x) < W / 2 + 0.8 && Math.abs(z) < D / 2 + 0.8) return false;
    if (z > D / 2 && z < D / 2 + 10.5 && Math.abs(x) < 1.6) return false;
    return true;
  };

  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  const rangeX = W / 2 + 7.2;
  const rangeZ = D / 2 + 7.2;
  for (let i = 0; i < grassCount; i++) {
    let gx = (rand() * 2 - 1) * rangeX;
    let gz = (rand() * 2 - 1) * rangeZ;
    let tries = 0;
    while (!isClearYard(gx, gz) && tries++ < 8) {
      gx = (rand() * 2 - 1) * rangeX;
      gz = (rand() * 2 - 1) * rangeZ;
    }
    dummy.position.set(gx, 0, gz);
    dummy.rotation.set((rand() - 0.5) * 0.25, rand() * Math.PI * 2, (rand() - 0.5) * 0.25);
    const s = 0.7 + rand() * 0.85;
    dummy.scale.set(s, s, s);
    dummy.updateMatrix();
    grassMesh.setMatrixAt(i, dummy.matrix);
  }
  grassMesh.instanceMatrix.needsUpdate = true;
  root.add(grassMesh);

  for (let i = 0; i < pebbleCount; i++) {
    let px = (rand() * 2 - 1) * rangeX;
    let pz = (rand() * 2 - 1) * rangeZ;
    let tries = 0;
    while (!isClearYard(px, pz) && tries++ < 8) {
      px = (rand() * 2 - 1) * rangeX;
      pz = (rand() * 2 - 1) * rangeZ;
    }
    dummy.position.set(px, 0.04, pz);
    dummy.rotation.set(rand() * Math.PI, rand() * Math.PI, 0);
    const sx = 0.6 + rand() * 1.1;
    const sy = 0.35 + rand() * 0.4;
    dummy.scale.set(sx, sy, sx);
    dummy.updateMatrix();
    pebbleMesh.setMatrixAt(i, dummy.matrix);
  }
  pebbleMesh.instanceMatrix.needsUpdate = true;
  root.add(pebbleMesh);

  if (style === 'none') return;
  const fx = W / 2 + 3.2;
  const fz = D / 2 + 3.2;

  // White picket fence around yard perimeter (leaving front walkway open)
  const fenceMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7 });
  const halfFX = W / 2 + 7.5;
  const halfFZ = D / 2 + 7.5;
  for (let x = -halfFX; x <= halfFX; x += 1.2) {
    addBox(root, 0.1, 0.85, 0.08, fenceMat, x, 0.425, -halfFZ, true, false);
    if (Math.abs(x) > 2.2) {
      addBox(root, 0.1, 0.85, 0.08, fenceMat, x, 0.425, halfFZ, true, false);
    }
  }
  addBox(root, halfFX * 2, 0.08, 0.06, fenceMat, 0, 0.62, -halfFZ, false, false);
  addBox(root, halfFX * 2, 0.08, 0.06, fenceMat, 0, 0.28, -halfFZ, false, false);
  addBox(root, halfFX - 2.2, 0.08, 0.06, fenceMat, -(halfFX + 2.2) / 2, 0.62, halfFZ, false, false);
  addBox(root, halfFX - 2.2, 0.08, 0.06, fenceMat, (halfFX + 2.2) / 2, 0.62, halfFZ, false, false);
  for (let z = -halfFZ; z <= halfFZ; z += 1.2) {
    addBox(root, 0.08, 0.85, 0.1, fenceMat, -halfFX, 0.425, z, true, false);
    addBox(root, 0.08, 0.85, 0.1, fenceMat, halfFX, 0.425, z, true, false);
  }
  addBox(root, 0.06, 0.08, halfFZ * 2, fenceMat, -halfFX, 0.62, 0, false, false);
  addBox(root, 0.06, 0.08, halfFZ * 2, fenceMat, halfFX, 0.62, 0, false, false);

  if (style === 'flower') {
    const palette = ['#ff595e', '#ffca3a', '#ff85b3', '#c77dff', '#ff924c'];
    for (let i = 0; i < 18; i++) {
      const ang = (i / 18) * Math.PI * 2;
      const rx = W / 2 + 2.4 + (i % 2) * 1.4;
      const rz = D / 2 + 2.4 + ((i + 1) % 2) * 1.4;
      const x = Math.cos(ang) * rx;
      const z = Math.sin(ang) * rz;
      if (z > D / 2 && Math.abs(x) < 2.4) continue;
      addFlower(root, x, z, palette[i % palette.length]);
    }
    addTree(root, -fx - 1.5, -fz + 1, 1.05, swayTrees);
    addTree(root, fx + 1.5, -fz + 1, 0.95, swayTrees);
  } else if (style === 'forest') {
    const spots = [
      [-fx - 1, -fz], [-fx - 2.2, 0], [-fx - 1, fz],
      [fx + 1, -fz], [fx + 2.2, 0.5], [fx + 1, fz],
      [-3, -fz - 2.2], [3, -fz - 2.2]
    ];
    spots.forEach(([x, z], idx) => addTree(root, x, z, 0.9 + (idx % 3) * 0.25, swayTrees));
  } else if (style === 'pool') {
    const px = W / 2 + 4.4, pz = 0.5;
    const deckMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.7 });
    const waterMat = new THREE.MeshPhysicalMaterial({
      color: '#00b4d8',
      roughness: 0.08,
      metalness: 0.1,
      transmission: 0.25,
      transparent: true,
      opacity: 0.88
    });
    addBox(root, 5.4, 0.16, 7.8, deckMat, px, 0.08, pz, false, true);
    addBox(root, 4.5, 0.14, 6.9, waterMat, px, 0.12, pz, false, true);
    const poleMat = new THREE.MeshStandardMaterial({ color: '#ffffff', metalness: 0.4, roughness: 0.3 });
    const umbMat = new THREE.MeshStandardMaterial({ color: '#ff595e', roughness: 0.7 });
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), poleMat);
    pole.position.set(px + 3.2, 1.2, pz - 1.4);
    pole.castShadow = true;
    root.add(pole);
    const top = new THREE.Mesh(new THREE.ConeGeometry(1.45, 0.55, 12), umbMat);
    top.position.set(px + 3.2, 2.45, pz - 1.4);
    top.castShadow = true;
    root.add(top);
    addTree(root, -fx - 1, -fz + 1, 1.0, swayTrees);
  } else if (style === 'park') {
    const redMat = new THREE.MeshStandardMaterial({ color: '#ff595e', roughness: 0.5 });
    const metalMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.6, roughness: 0.3 });
    const seatMat = new THREE.MeshStandardMaterial({ color: '#ffca3a', roughness: 0.6 });
    const sx = -W / 2 - 4.2, sz = 1.0;
    addBox(root, 0.16, 3.2, 0.16, redMat, sx - 1.6, 1.6, sz);
    addBox(root, 0.16, 3.2, 0.16, redMat, sx + 1.6, 1.6, sz);
    addBox(root, 3.5, 0.16, 0.16, redMat, sx, 3.15, sz);
    addBox(root, 0.04, 2.2, 0.04, metalMat, sx - 0.5, 1.9, sz);
    addBox(root, 0.04, 2.2, 0.04, metalMat, sx + 0.5, 1.9, sz);
    addBox(root, 1.1, 0.1, 0.45, seatMat, sx, 0.8, sz);

    const woodMat = new THREE.MeshStandardMaterial({ color: '#d4a373', roughness: 0.85 });
    const sandMat = new THREE.MeshStandardMaterial({ color: '#f4e285', roughness: 0.98 });
    addBox(root, 3.2, 0.34, 3.2, woodMat, W / 2 + 3.8, 0.17, 1.5);
    addBox(root, 2.8, 0.3, 2.8, sandMat, W / 2 + 3.8, 0.21, 1.5, false, true);
    addTree(root, fx + 1, -fz, 1.0, swayTrees);
  }
}

export function createCharacter() {
  const g = new THREE.Group();
  const bodyRoot = new THREE.Group();
  g.add(bodyRoot);

  const skinMat = new THREE.MeshStandardMaterial({ color: '#ffdbb5', roughness: 0.65 });
  const cheekMat = new THREE.MeshStandardMaterial({ color: '#ff9eaa', roughness: 0.8 });
  const hairMat = new THREE.MeshStandardMaterial({ color: '#4a3222', roughness: 0.85 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: '#ff595e', roughness: 0.72 });
  const overallMat = new THREE.MeshStandardMaterial({ color: '#2b59c3', roughness: 0.78 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.55 });
  const soleMat = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.85 });
  const capMat = new THREE.MeshStandardMaterial({ color: '#ffbe0b', roughness: 0.55 });
  const bagMat = new THREE.MeshStandardMaterial({ color: '#10b981', roughness: 0.7 });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.2 });
  const eyeDarkMat = new THREE.MeshStandardMaterial({ color: '#1e293b', roughness: 0.15 });
  const buttonMat = new THREE.MeshStandardMaterial({ color: '#fde047', metalness: 0.4, roughness: 0.3 });

  // Helper to build a leg with hip pivot + sneaker
  const makeLeg = (xOffset) => {
    const hip = new THREE.Group();
    hip.position.set(xOffset, 0.68, 0);
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.52, 12), overallMat);
    leg.position.y = -0.26;
    leg.castShadow = true;
    hip.add(leg);
    // Sneaker
    const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.13, 0.3), shoeMat);
    shoe.position.set(0, -0.58, 0.05);
    shoe.castShadow = true;
    hip.add(shoe);
    const sole = new THREE.Mesh(new THREE.BoxGeometry(0.21, 0.045, 0.31), soleMat);
    sole.position.set(0, -0.65, 0.05);
    hip.add(sole);
    bodyRoot.add(hip);
    return hip;
  };

  const leftLeg = makeLeg(-0.15);
  const rightLeg = makeLeg(0.15);

  // Torso (rounded hoodie + denim overalls)
  const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.62, 14), shirtMat);
  torso.position.y = 1.0;
  torso.castShadow = true;
  bodyRoot.add(torso);

  const bib = addBox(bodyRoot, 0.34, 0.36, 0.08, overallMat, 0, 0.88, 0.23);
  addBox(bodyRoot, 0.06, 0.06, 0.04, buttonMat, -0.11, 1.02, 0.27, false, false);
  addBox(bodyRoot, 0.06, 0.06, 0.04, buttonMat, 0.11, 1.02, 0.27, false, false);

  // Explorer Backpack (super cute from 3rd-person view!)
  const backpack = new THREE.Group();
  backpack.position.set(0, 1.02, -0.28);
  addBox(backpack, 0.38, 0.44, 0.18, bagMat, 0, 0, 0);
  addBox(backpack, 0.3, 0.18, 0.08, capMat, 0, -0.08, -0.1);
  bodyRoot.add(backpack);

  // Helper to build an arm with shoulder pivot + rounded hand
  const makeArm = (xOffset) => {
    const shoulder = new THREE.Group();
    shoulder.position.set(xOffset, 1.24, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.42, 10), shirtMat);
    sleeve.position.y = -0.21;
    sleeve.castShadow = true;
    shoulder.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), skinMat);
    hand.position.y = -0.46;
    hand.castShadow = true;
    shoulder.add(hand);
    bodyRoot.add(shoulder);
    return shoulder;
  };

  const leftArm = makeArm(-0.32);
  const rightArm = makeArm(0.32);

  // Head Group
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 1.62, 0);
  bodyRoot.add(headGroup);

  const head = new THREE.Mesh(new THREE.SphereGeometry(0.29, 18, 16), skinMat);
  head.castShadow = true;
  headGroup.add(head);

  // Ears
  const earL = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), skinMat);
  earL.position.set(-0.28, -0.02, 0);
  headGroup.add(earL);
  const earR = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), skinMat);
  earR.position.set(0.28, -0.02, 0);
  headGroup.add(earR);

  // Hair (back & side tufts)
  const hairBack = new THREE.Mesh(new THREE.SphereGeometry(0.3, 14, 12, 0, Math.PI * 2, 0, Math.PI * 0.62), hairMat);
  hairBack.rotation.x = -0.35;
  hairBack.position.set(0, 0.03, -0.04);
  headGroup.add(hairBack);

  // Baseball Cap (dome + brim + top button)
  const capDome = new THREE.Mesh(new THREE.SphereGeometry(0.31, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), capMat);
  capDome.position.y = 0.04;
  capDome.castShadow = true;
  headGroup.add(capDome);
  const capBrim = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.04, 14, 1, false, -Math.PI * 0.35, Math.PI * 0.7), capMat);
  capBrim.position.set(0, 0.06, 0.14);
  capBrim.castShadow = true;
  headGroup.add(capBrim);
  const capTop = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), shirtMat);
  capTop.position.y = 0.35;
  headGroup.add(capTop);

  // Expressive Eyes + Highlights + Rosy Cheeks
  for (const ex of [-0.1, 0.1]) {
    const ew = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), eyeWhiteMat);
    ew.position.set(ex, 0.02, 0.25);
    headGroup.add(ew);
    const ep = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), eyeDarkMat);
    ep.position.set(ex, 0.02, 0.282);
    headGroup.add(ep);
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.014, 6, 6), eyeWhiteMat);
    hl.position.set(ex + 0.014, 0.036, 0.308);
    headGroup.add(hl);
    // Cheek
    const ck = new THREE.Mesh(new THREE.SphereGeometry(0.042, 8, 8), cheekMat);
    ck.scale.set(1.2, 0.7, 0.5);
    ck.position.set(ex * 1.45, -0.06, 0.255);
    headGroup.add(ck);
  }

  return { group: g, bodyRoot, headGroup, backpack, leftLeg, rightLeg, leftArm, rightArm };
}

import * as THREE from 'three';

function makeCanvasTexture(size, drawFn, repeatX = 1, repeatY = 1, isColor = true) {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  drawFn(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  if (isColor) {
    tex.colorSpace = THREE.SRGBColorSpace;
  }
  tex.needsUpdate = true;
  return tex;
}

export function createWallTextures(style = 'plaster') {
  if (style === 'brick') {
    const map = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#d8d2c8'; // mortar
      ctx.fillRect(0, 0, s, s);
      const rows = 8;
      const cols = 4;
      const rh = s / rows;
      const cw = s / cols;
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw / 2);
        for (let c = -1; c <= cols; c++) {
          const shade = 215 + Math.floor(((r * 13 + c * 29) % 30) - 15);
          ctx.fillStyle = `rgb(${shade}, ${shade - 8}, ${shade - 12})`;
          ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
        }
      }
    }, 2, 2, true);

    const bumpMap = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#404040';
      ctx.fillRect(0, 0, s, s);
      const rows = 8, cols = 4, rh = s / rows, cw = s / cols;
      ctx.fillStyle = '#e0e0e0';
      for (let r = 0; r < rows; r++) {
        const offset = (r % 2) * (cw / 2);
        for (let c = -1; c <= cols; c++) {
          ctx.fillRect(c * cw + offset + 3, r * rh + 3, cw - 6, rh - 6);
        }
      }
    }, 2, 2, false);

    return { map, bumpMap, bumpScale: 0.06, roughness: 0.88 };
  }

  if (style === 'wood') {
    const map = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#ece6dc';
      ctx.fillRect(0, 0, s, s);
      const planks = 8;
      const ph = s / planks;
      for (let i = 0; i < planks; i++) {
        const v = 228 + ((i * 19) % 20) - 10;
        ctx.fillStyle = `rgb(${v}, ${v - 4}, ${v - 10})`;
        ctx.fillRect(0, i * ph + 2, s, ph - 3);
        ctx.fillStyle = 'rgba(0,0,0,0.08)';
        ctx.fillRect(0, i * ph, s, 2);
      }
    }, 2, 2, true);

    const bumpMap = makeCanvasTexture(256, (ctx, s) => {
      ctx.fillStyle = '#d0d0d0';
      ctx.fillRect(0, 0, s, s);
      const planks = 8, ph = s / planks;
      ctx.fillStyle = '#303030';
      for (let i = 0; i < planks; i++) {
        ctx.fillRect(0, i * ph, s, 3);
      }
    }, 2, 2, false);

    return { map, bumpMap, bumpScale: 0.04, roughness: 0.78 };
  }

  // Default: plaster (stucco)
  const bumpMap = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#808080';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 3500; i++) {
      const x = (i * 73) % s;
      const y = (i * 137 + Math.floor(i / 4) * 19) % s;
      const v = 105 + (i * 31) % 50;
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }, 3, 3, false);

  return { map: null, bumpMap, bumpScale: 0.025, roughness: 0.9 };
}

export function createRoofTextures() {
  const map = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#e5e5e5';
    ctx.fillRect(0, 0, s, s);
    const rows = 8;
    const cols = 6;
    const rh = s / rows;
    const cw = s / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const shade = 225 + ((r * 11 + c * 7) % 24) - 12;
        ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
        ctx.fillRect(c * cw + 1, r * rh + 1, cw - 2, rh - 3);
      }
      ctx.fillStyle = 'rgba(0,0,0,0.18)';
      ctx.fillRect(0, r * rh, s, 3);
    }
  }, 3, 3, true);

  const bumpMap = makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#d0d0d0';
    ctx.fillRect(0, 0, s, s);
    const rows = 8, rh = s / rows;
    for (let r = 0; r < rows; r++) {
      const grad = ctx.createLinearGradient(0, r * rh, 0, (r + 1) * rh);
      grad.addColorStop(0, '#505050');
      grad.addColorStop(1, '#f0f0f0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, r * rh, s, rh);
    }
  }, 3, 3, false);

  return { map, bumpMap, bumpScale: 0.07, roughness: 0.75 };
}

export function createWoodFloorTexture() {
  return makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#e8dfd1';
    ctx.fillRect(0, 0, s, s);
    const planks = 6;
    const ph = s / planks;
    for (let i = 0; i < planks; i++) {
      const v = 225 + ((i * 23) % 24) - 12;
      ctx.fillStyle = `rgb(${v}, ${v - 6}, ${v - 14})`;
      ctx.fillRect(0, i * ph + 1, s, ph - 2);
      ctx.fillStyle = 'rgba(0,0,0,0.12)';
      ctx.fillRect(0, i * ph, s, 1.5);
      // vertical joint
      const jx = ((i * 97 + 40) % (s - 20)) + 10;
      ctx.fillRect(jx, i * ph, 1.5, ph);
    }
  }, 4, 4, true);
}

export function createGrassTexture() {
  return makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#6ab04c';
    ctx.fillRect(0, 0, s, s);
    for (let i = 0; i < 4000; i++) {
      const x = (i * 67) % s;
      const y = (i * 113 + Math.floor(i / 5) * 23) % s;
      const g = 155 + (i * 29) % 45;
      ctx.fillStyle = `rgb(${Math.floor(g * 0.58)}, ${g}, ${Math.floor(g * 0.42)})`;
      ctx.fillRect(x, y, 2, 3);
    }
  }, 18, 18, true);
}

export function createStonePathTexture() {
  return makeCanvasTexture(256, (ctx, s) => {
    ctx.fillStyle = '#c8bfb2';
    ctx.fillRect(0, 0, s, s);
    const rows = 4, cols = 4, rh = s / rows, cw = s / cols;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const v = 215 + ((r * 17 + c * 31) % 26) - 13;
        ctx.fillStyle = `rgb(${v}, ${v - 4}, ${v - 10})`;
        ctx.fillRect(c * cw + 4, r * rh + 4, cw - 8, rh - 8);
      }
    }
  }, 1.5, 4.5, true);
}

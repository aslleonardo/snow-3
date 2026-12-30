import * as THREE from 'three';

export interface ProceduralTextureSet {
  contactShadow: THREE.CanvasTexture;
  snowflake: THREE.CanvasTexture;
  clockFace: THREE.CanvasTexture;
  timberWall: THREE.CanvasTexture;
  awningRed: THREE.CanvasTexture;
  awningGreen: THREE.CanvasTexture;
  garageSign: THREE.CanvasTexture;
  hazardStripe: THREE.CanvasTexture;
  snowNoise: THREE.CanvasTexture;
  dispose: () => void;
}

export function createProceduralTextures(maxAnisotropy: number): ProceduralTextureSet {
  const all: THREE.Texture[] = [];

  const register = (tex: THREE.CanvasTexture, isColor: boolean, repeatX = 1, repeatY = 1) => {
    tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
    tex.anisotropy = Math.max(1, Math.min(8, maxAnisotropy));
    if (repeatX !== 1 || repeatY !== 1) {
      tex.wrapS = THREE.RepeatWrapping;
      tex.wrapT = THREE.RepeatWrapping;
      tex.repeat.set(repeatX, repeatY);
    }
    tex.needsUpdate = true;
    all.push(tex);
    return tex;
  };

  // Soft radial contact shadow
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128;
  shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d')!;
  const sgrad = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  sgrad.addColorStop(0, 'rgba(20, 32, 48, 0.55)');
  sgrad.addColorStop(0.55, 'rgba(20, 32, 48, 0.25)');
  sgrad.addColorStop(1, 'rgba(20, 32, 48, 0.0)');
  sctx.fillStyle = sgrad;
  sctx.fillRect(0, 0, 128, 128);
  const contactShadow = register(new THREE.CanvasTexture(shadowCanvas), true);

  // Soft fluffy snowflake sprite
  const flakeCanvas = document.createElement('canvas');
  flakeCanvas.width = 64;
  flakeCanvas.height = 64;
  const fctx = flakeCanvas.getContext('2d')!;
  const fgrad = fctx.createRadialGradient(32, 32, 2, 32, 32, 28);
  fgrad.addColorStop(0, 'rgba(255, 255, 255, 1.0)');
  fgrad.addColorStop(0.45, 'rgba(240, 248, 255, 0.85)');
  fgrad.addColorStop(1, 'rgba(220, 238, 255, 0.0)');
  fctx.fillStyle = fgrad;
  fctx.fillRect(0, 0, 64, 64);
  const snowflake = register(new THREE.CanvasTexture(flakeCanvas), true);

  // Clocktower glowing dial
  const clkCanvas = document.createElement('canvas');
  clkCanvas.width = 256;
  clkCanvas.height = 256;
  const cctx = clkCanvas.getContext('2d')!;
  cctx.fillStyle = '#2A221B';
  cctx.fillRect(0, 0, 256, 256);
  const cgrad = cctx.createRadialGradient(128, 128, 10, 128, 128, 108);
  cgrad.addColorStop(0, '#FFF4CE');
  cgrad.addColorStop(0.85, '#F2D28B');
  cgrad.addColorStop(1, '#B8893A');
  cctx.fillStyle = cgrad;
  cctx.beginPath();
  cctx.arc(128, 128, 104, 0, Math.PI * 2);
  cctx.fill();
  cctx.strokeStyle = '#3B2C1A';
  cctx.lineWidth = 10;
  cctx.stroke();
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
    cctx.strokeStyle = '#2A1F14';
    cctx.lineWidth = i % 3 === 0 ? 7 : 3;
    cctx.beginPath();
    cctx.moveTo(128 + Math.cos(a) * 76, 128 + Math.sin(a) * 76);
    cctx.lineTo(128 + Math.cos(a) * 94, 128 + Math.sin(a) * 94);
    cctx.stroke();
  }
  // Cozy 10:10 clock hands
  cctx.lineCap = 'round';
  cctx.strokeStyle = '#1E1610';
  cctx.lineWidth = 8;
  cctx.beginPath();
  cctx.moveTo(128, 128);
  cctx.lineTo(128 - 44, 128 - 28);
  cctx.stroke();
  cctx.lineWidth = 5;
  cctx.beginPath();
  cctx.moveTo(128, 128);
  cctx.lineTo(128 + 56, 128 - 40);
  cctx.stroke();
  cctx.fillStyle = '#B84A27';
  cctx.beginPath();
  cctx.arc(128, 128, 9, 0, Math.PI * 2);
  cctx.fill();
  const clockFace = register(new THREE.CanvasTexture(clkCanvas), true);

  // Horizontal cedar timber planks
  const woodCanvas = document.createElement('canvas');
  woodCanvas.width = 256;
  woodCanvas.height = 256;
  const wctx = woodCanvas.getContext('2d')!;
  wctx.fillStyle = '#8B6242';
  wctx.fillRect(0, 0, 256, 256);
  const planks = 8;
  const ph = 256 / planks;
  for (let p = 0; p < planks; p++) {
    const shade = (p % 2 === 0 ? 6 : -6) + ((p * 17) % 11) - 5;
    wctx.fillStyle = `rgb(${139 + shade}, ${96 + shade}, ${64 + Math.floor(shade * 0.7)})`;
    wctx.fillRect(0, p * ph, 256, ph - 2);
    wctx.fillStyle = 'rgba(42, 26, 14, 0.45)';
    wctx.fillRect(0, (p + 1) * ph - 2, 256, 2);
    // Subtle grain streaks
    wctx.fillStyle = 'rgba(255, 224, 190, 0.06)';
    for (let g = 0; g < 6; g++) {
      wctx.fillRect(0, p * ph + 4 + g * 4, 256, 1.5);
    }
  }
  const timberWall = register(new THREE.CanvasTexture(woodCanvas), true, 1, 1);

  // Striped awnings
  const makeAwning = (c1: string, c2: string) => {
    const cv = document.createElement('canvas');
    cv.width = 128;
    cv.height = 64;
    const ctx = cv.getContext('2d')!;
    const stripes = 8;
    for (let i = 0; i < stripes; i++) {
      ctx.fillStyle = i % 2 === 0 ? c1 : c2;
      ctx.fillRect(i * (128 / stripes), 0, 128 / stripes, 64);
    }
    return register(new THREE.CanvasTexture(cv), true);
  };
  const awningRed = makeAwning('#B93E30', '#F4EFE4');
  const awningGreen = makeAwning('#2B5F47', '#F4EFE4');

  // Garage fascia sign
  const signCanvas = document.createElement('canvas');
  signCanvas.width = 512;
  signCanvas.height = 128;
  const gctx = signCanvas.getContext('2d')!;
  gctx.fillStyle = '#1F3142';
  gctx.fillRect(0, 0, 512, 128);
  gctx.strokeStyle = '#E6A93B';
  gctx.lineWidth = 8;
  gctx.strokeRect(8, 8, 496, 112);
  gctx.fillStyle = '#F7EFE0';
  gctx.font = 'bold 58px sans-serif';
  gctx.textAlign = 'center';
  gctx.textBaseline = 'middle';
  gctx.fillText('PLOW GARAGE', 256, 66);
  const garageSign = register(new THREE.CanvasTexture(signCanvas), true);

  // Yellow/dark hazard stripe
  const hazCanvas = document.createElement('canvas');
  hazCanvas.width = 128;
  hazCanvas.height = 32;
  const hctx = hazCanvas.getContext('2d')!;
  hctx.fillStyle = '#E6A93B';
  hctx.fillRect(0, 0, 128, 32);
  hctx.fillStyle = '#202B36';
  for (let x = -32; x < 160; x += 32) {
    hctx.beginPath();
    hctx.moveTo(x, 32);
    hctx.lineTo(x + 16, 32);
    hctx.lineTo(x + 32, 0);
    hctx.lineTo(x + 16, 0);
    hctx.closePath();
    hctx.fill();
  }
  const hazardStripe = register(new THREE.CanvasTexture(hazCanvas), true, 2, 1);

  // Subtle linear snow sparkle/bump map
  const snCanvas = document.createElement('canvas');
  snCanvas.width = 256;
  snCanvas.height = 256;
  const snCtx = snCanvas.getContext('2d')!;
  snCtx.fillStyle = '#808080';
  snCtx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 4200; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    const v = 108 + Math.floor(Math.random() * 44);
    snCtx.fillStyle = `rgb(${v},${v},${v})`;
    snCtx.fillRect(x, y, 2, 2);
  }
  const snowNoise = register(new THREE.CanvasTexture(snCanvas), false, 6, 6);

  return {
    contactShadow,
    snowflake,
    clockFace,
    timberWall,
    awningRed,
    awningGreen,
    garageSign,
    hazardStripe,
    snowNoise,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}

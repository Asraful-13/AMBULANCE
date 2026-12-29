import * as THREE from 'three';

export interface ProceduralTextureSet {
  roadAsphalt: THREE.CanvasTexture;
  roadConcrete: THREE.CanvasTexture;
  roadBoulevard: THREE.CanvasTexture;
  roadRingTarmac: THREE.CanvasTexture;
  policeSideDecal: THREE.CanvasTexture;
  sidewalk: THREE.CanvasTexture;
  grass: THREE.CanvasTexture;
  leafCluster: THREE.CanvasTexture;
  officeBlue: THREE.CanvasTexture;
  officeWarm: THREE.CanvasTexture;
  shopFacade: THREE.CanvasTexture;
  factoryFacade: THREE.CanvasTexture;
  hospitalFacade: THREE.CanvasTexture;
  hospitalSign: THREE.CanvasTexture;
  helipad: THREE.CanvasTexture;
  dropoffBay: THREE.CanvasTexture;
  crosswalk: THREE.CanvasTexture;
  contactShadow: THREE.CanvasTexture;
  barrierRedWhite: THREE.CanvasTexture;
  barrierYellowBlack: THREE.CanvasTexture;
  curbStone: THREE.CanvasTexture;
  busDestSign: THREE.CanvasTexture;
  signs: Record<
    'speed_40' | 'speed_60' | 'speed_80' | 'road_block' | 'school_zone' | 'uturn' | 'flyover' | 'rail_cross',
    THREE.CanvasTexture
  >;
  dispose: () => void;
}

function finalizeColorTex(
  canvas: HTMLCanvasElement,
  anisotropy: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = anisotropy;
  if (repeatX !== 1 || repeatY !== 1) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeatX, repeatY);
  }
  tex.needsUpdate = true;
  return tex;
}

function makeAsphaltTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#333840';
  ctx.fillRect(0, 0, 512, 512);
  // Subtle aggregate grain
  for (let i = 0; i < 9000; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const v = 38 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(x, y, 2, 2);
  }
  // Subtle tire wear tracks
  ctx.fillStyle = 'rgba(20,24,30,0.22)';
  ctx.fillRect(90, 0, 62, 512);
  ctx.fillRect(360, 0, 62, 512);
  const tex = finalizeColorTex(c, anisotropy, 1, 1);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeConcreteRoadTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5c5a54'; // warm weathered highway concrete
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const v = 78 + Math.floor(Math.random() * 34);
    ctx.fillStyle = `rgb(${v + 2},${v},${v - 6})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  // Expansion slab joints
  ctx.strokeStyle = 'rgba(28,28,24,0.55)';
  ctx.lineWidth = 4;
  for (let y = 0; y < 512; y += 128) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(512, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(38,36,32,0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(256, 0);
  ctx.lineTo(256, 512);
  ctx.stroke();
  const tex = finalizeColorTex(c, anisotropy, 1, 1);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeBoulevardRoadTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#2c3440'; // deep slate city boulevard
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 7000; i++) {
    const v = 36 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgb(${v},${v + 6},${v + 12})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  // Subtle red/white bus-lane curb shoulders along left & right edges
  for (let y = 0; y < 512; y += 64) {
    ctx.fillStyle = (y / 64) % 2 === 0 ? '#b91c1c' : '#e2e8f0';
    ctx.fillRect(0, y, 14, 64);
    ctx.fillRect(498, y, 14, 64);
  }
  const tex = finalizeColorTex(c, anisotropy, 1, 1);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makeRingTarmacTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#26303d'; // bluish-charcoal outer ring tarmac
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 6500; i++) {
    const v = 30 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v - 2},${v + 6},${v + 16})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  // Crisp cyan-white shoulder reflectors
  ctx.fillStyle = 'rgba(56,189,248,0.55)';
  for (let y = 24; y < 512; y += 96) {
    ctx.fillRect(16, y, 10, 26);
    ctx.fillRect(486, y, 10, 26);
  }
  const tex = finalizeColorTex(c, anisotropy, 1, 1);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

function makePoliceSideDecalTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 0, 512, 128);
  // Crisp white door center panel
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(116, 12, 280, 104);
  // Blue accent stripe
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 88, 512, 18);
  // Bold POLICE text
  ctx.fillStyle = '#0f172a';
  ctx.font = '900 58px "Chakra Petch", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('POLICE', 256, 54);
  // Gold shield dot
  ctx.fillStyle = '#eab308';
  ctx.beginPath();
  ctx.arc(62, 54, 18, 0, Math.PI * 2);
  ctx.fill();
  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeSidewalkTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#bfc5cc';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#9aa1aa';
  ctx.lineWidth = 3;
  for (let y = 0; y < 256; y += 64) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y);
    ctx.stroke();
  }
  for (let x = 0; x < 256; x += 64) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, 256);
    ctx.stroke();
  }
  for (let i = 0; i < 1200; i++) {
    const v = 168 + Math.floor(Math.random() * 36);
    ctx.fillStyle = `rgba(${v},${v},${v},0.45)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2, 2);
  }
  return finalizeColorTex(c, anisotropy, 8, 8);
}

function makeGrassTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5c8f3e';
  ctx.fillRect(0, 0, 256, 256);
  // Soft sunlit meadow patches
  for (let i = 0; i < 65; i++) {
    const px = Math.random() * 256;
    const py = Math.random() * 256;
    const pr = 14 + Math.random() * 34;
    const grad = ctx.createRadialGradient(px, py, 2, px, py, pr);
    if (i % 2 === 0) {
      grad.addColorStop(0, 'rgba(130,178,66,0.28)');
      grad.addColorStop(1, 'rgba(130,178,66,0)');
    } else {
      grad.addColorStop(0, 'rgba(56,104,42,0.25)');
      grad.addColorStop(1, 'rgba(56,104,42,0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(px, py, pr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Fine sunlit grass speckles
  for (let i = 0; i < 4200; i++) {
    const g = 118 + Math.floor(Math.random() * 58);
    const r = Math.floor(g * (0.56 + Math.random() * 0.16));
    const b = Math.floor(g * (0.34 + Math.random() * 0.12));
    ctx.fillStyle = `rgb(${r},${g},${b})`;
    ctx.fillRect(Math.random() * 256, Math.random() * 256, 2 + (i % 2), 2);
  }
  return finalizeColorTex(c, anisotropy, 28, 28);
}

function makeLeafClusterTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 256);

  // Subtle dark twig stems radiating from center-bottom
  ctx.strokeStyle = 'rgba(72,56,36,0.85)';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  const twigs = [
    [128, 178, 72, 102],
    [128, 178, 184, 98],
    [128, 178, 128, 62],
    [128, 146, 86, 152],
    [128, 146, 172, 148],
  ];
  for (const [x1, y1, x2, y2] of twigs) {
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.stroke();
  }

  // Deterministic PRNG so leaf sprays always look lush and balanced
  let seed = 1337;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };

  // Paint 165 overlapping individual broadleaf blades (shadow base -> mid -> bright sunlit tips)
  const layers = [
    { count: 55, radiusMax: 92, palette: ['#2f5e27', '#356b2a', '#285222'], lenMin: 20, lenMax: 32, wid: 11 },
    { count: 65, radiusMax: 104, palette: ['#4b8b34', '#569b37', '#3e7b2d', '#62a63a'], lenMin: 18, lenMax: 29, wid: 10 },
    { count: 45, radiusMax: 110, palette: ['#7cbb42', '#8fcf4a', '#6eb03c', '#a3dc52'], lenMin: 15, lenMax: 25, wid: 8.5 },
  ];

  for (const layer of layers) {
    for (let i = 0; i < layer.count; i++) {
      const ang = rand() * Math.PI * 2;
      const dist = Math.pow(rand(), 0.62) * layer.radiusMax;
      const lx = 128 + Math.cos(ang) * dist;
      const ly = 128 + Math.sin(ang) * dist * 0.92;
      // Keep leaves nicely away from canvas border so alpha cards never clip square
      if (lx < 18 || lx > 238 || ly < 18 || ly > 238) continue;

      const rot = ang + (rand() - 0.5) * 1.15;
      const len = layer.lenMin + rand() * (layer.lenMax - layer.lenMin);
      const wid = layer.wid * (0.78 + rand() * 0.45);
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(rot);
      ctx.fillStyle = layer.palette[Math.floor(rand() * layer.palette.length)];
      ctx.beginPath();
      ctx.moveTo(-len * 0.45, 0);
      ctx.quadraticCurveTo(0, -wid, len * 0.55, 0);
      ctx.quadraticCurveTo(0, wid, -len * 0.45, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = Math.min(4, anisotropy);
  tex.needsUpdate = true;
  return tex;
}

function makeWindowFacade(
  anisotropy: number,
  wallColor: string,
  frameColor: string,
  glassA: string,
  glassB: string,
  cols: number,
  rows: number
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = wallColor;
  ctx.fillRect(0, 0, 256, 512);

  const cellW = 256 / cols;
  const cellH = 512 / rows;
  const padX = cellW * 0.16;
  const padY = cellH * 0.2;

  for (let r = 0; r < rows; r++) {
    for (let col = 0; col < cols; col++) {
      const x = col * cellW + padX;
      const y = r * cellH + padY;
      const w = cellW - padX * 2;
      const h = cellH - padY * 2;
      ctx.fillStyle = frameColor;
      ctx.fillRect(x - 2, y - 2, w + 4, h + 4);
      const lit = Math.random() > 0.72;
      ctx.fillStyle = lit ? glassB : glassA;
      ctx.fillRect(x, y, w, h);
      // subtle diagonal glint
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x, y, w * 0.35, h);
    }
  }
  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeShopFacade(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#e2d9cb';
  ctx.fillRect(0, 0, 256, 256);
  // Upper apartment windows
  for (let i = 0; i < 4; i++) {
    ctx.fillStyle = '#475569';
    ctx.fillRect(20 + i * 58, 28, 36, 52);
    ctx.fillStyle = '#93c5fd';
    ctx.fillRect(24 + i * 58, 32, 28, 44);
  }
  // Divider band
  ctx.fillStyle = '#64748b';
  ctx.fillRect(0, 120, 256, 12);
  // Ground shop windows
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(16, 148, 130, 92);
  ctx.fillStyle = '#fef3c7';
  ctx.fillRect(22, 154, 118, 80);
  // Shop door
  ctx.fillStyle = '#334155';
  ctx.fillRect(174, 156, 58, 100);
  ctx.fillStyle = '#bae6fd';
  ctx.fillRect(182, 166, 42, 46);
  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeFactoryFacade(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#7c848d';
  ctx.fillRect(0, 0, 256, 256);
  // Corrugated vertical ribs
  for (let x = 0; x < 256; x += 16) {
    ctx.fillStyle = 'rgba(0,0,0,0.08)';
    ctx.fillRect(x, 0, 6, 256);
  }
  // High clerestory windows
  for (let x = 16; x < 240; x += 56) {
    ctx.fillStyle = '#2d3748';
    ctx.fillRect(x, 38, 40, 28);
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(x + 3, 41, 34, 22);
  }
  // Hazard stripe near bottom
  ctx.fillStyle = '#eab308';
  ctx.fillRect(0, 210, 256, 16);
  ctx.fillStyle = '#1e293b';
  for (let x = -20; x < 280; x += 32) {
    ctx.beginPath();
    ctx.moveTo(x, 226);
    ctx.lineTo(x + 14, 226);
    ctx.lineTo(x + 26, 210);
    ctx.lineTo(x + 12, 210);
    ctx.closePath();
    ctx.fill();
  }
  return finalizeColorTex(c, anisotropy, 2, 1);
}

function makeHospitalFacade(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#eef2f6';
  ctx.fillRect(0, 0, 256, 256);
  // Teal/red medical band
  ctx.fillStyle = '#0284c7';
  ctx.fillRect(0, 12, 256, 14);
  // Clean clinical windows
  for (let r = 0; r < 4; r++) {
    for (let col = 0; col < 6; col++) {
      const x = 12 + col * 40;
      const y = 42 + r * 50;
      ctx.fillStyle = '#cbd5e1';
      ctx.fillRect(x - 2, y - 2, 32, 30);
      ctx.fillStyle = r % 2 === 0 && col % 3 === 0 ? '#e0f2fe' : '#60a5fa';
      ctx.fillRect(x, y, 28, 26);
    }
  }
  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeHospitalSign(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(0, 0, 512, 256);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 14;
  ctx.strokeRect(7, 7, 498, 242);

  // Bold red cross
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(58, 52, 48, 152);
  ctx.fillRect(30, 104, 104, 48);

  // Text
  ctx.fillStyle = '#0f172a';
  ctx.font = '700 62px "Chakra Petch", sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText('HOSPITAL', 162, 106);
  ctx.fillStyle = '#dc2626';
  ctx.font = '700 32px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('EMERGENCY 24/7', 164, 168);

  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeHelipadTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#334155';
  ctx.fillRect(0, 0, 512, 512);

  // Yellow outer ring
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.arc(256, 256, 198, 0, Math.PI * 2);
  ctx.stroke();

  // Inner subtle red ring
  ctx.strokeStyle = '#ef4444';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.arc(256, 256, 168, 0, Math.PI * 2);
  ctx.stroke();

  // Bold white H
  ctx.fillStyle = '#f8fafc';
  ctx.fillRect(156, 126, 48, 260);
  ctx.fillRect(308, 126, 48, 260);
  ctx.fillRect(156, 232, 200, 48);

  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeDropoffBayTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#29323d';
  ctx.fillRect(0, 0, 512, 256);

  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.strokeRect(12, 12, 488, 232);

  ctx.fillStyle = '#facc15';
  ctx.font = '700 44px "Chakra Petch", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AMBULANCE BAY', 256, 128);

  // Red cross corners
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(46, 108, 16, 40);
  ctx.fillRect(34, 120, 40, 16);
  ctx.fillRect(450, 108, 16, 40);
  ctx.fillRect(438, 120, 40, 16);

  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeCrosswalkTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);
  ctx.fillStyle = 'rgba(241,245,249,0.9)';
  for (let x = 14; x < 248; x += 36) {
    ctx.fillRect(x, 12, 20, 104);
  }
  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeContactShadowTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.68)');
  grad.addColorStop(0.65, 'rgba(0,0,0,0.28)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.anisotropy = anisotropy;
  tex.needsUpdate = true;
  return tex;
}

function makeBarrierStripeTexture(
  anisotropy: number,
  colorA: string,
  colorB: string,
  baseConcrete: string
): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  // Concrete lower body
  ctx.fillStyle = baseConcrete;
  ctx.fillRect(0, 0, 256, 128);
  // Subtle concrete speckle
  for (let i = 0; i < 650; i++) {
    const v = 135 + Math.floor(Math.random() * 48);
    ctx.fillStyle = `rgba(${v},${v},${v},0.3)`;
    ctx.fillRect(Math.random() * 256, Math.random() * 128, 3, 2);
  }
  // Upper reflective chevron band
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 12, 256, 40);
  ctx.clip();
  ctx.fillStyle = colorB;
  ctx.fillRect(0, 12, 256, 40);
  ctx.fillStyle = colorA;
  for (let x = -48; x < 320; x += 48) {
    ctx.beginPath();
    ctx.moveTo(x, 52);
    ctx.lineTo(x + 24, 52);
    ctx.lineTo(x + 42, 12);
    ctx.lineTo(x + 18, 12);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  // Dark grime seam at base
  ctx.fillStyle = 'rgba(15,23,42,0.35)';
  ctx.fillRect(0, 108, 256, 20);
  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeCurbStoneTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#e2e8f0' : '#334155';
    ctx.fillRect(i * 32, 0, 32, 64);
    ctx.fillStyle = 'rgba(0,0,0,0.22)';
    ctx.fillRect(i * 32, 0, 2, 64);
  }
  return finalizeColorTex(c, anisotropy, 6, 1);
}

function makeBusDestTexture(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#090d16';
  ctx.fillRect(0, 0, 256, 64);
  ctx.strokeStyle = '#1e293b';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, 252, 60);
  ctx.fillStyle = '#fbbf24';
  ctx.font = '700 30px "Chakra Petch", monospace';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('METRO 104', 128, 33);
  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeSpeedSign(anisotropy: number, limit: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 256, 256);

  ctx.beginPath();
  ctx.arc(128, 128, 114, 0, Math.PI * 2);
  ctx.fillStyle = '#ffffff';
  ctx.fill();
  ctx.lineWidth = 26;
  ctx.strokeStyle = '#dc2626';
  ctx.stroke();

  ctx.fillStyle = '#0f172a';
  ctx.font = '900 108px "Chakra Petch", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(limit, 128, 118);

  ctx.fillStyle = '#334155';
  ctx.font = '700 28px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('KM/H', 128, 186);

  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeWarningRoadBlockSign(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);

  // Striped red/white barricade icon
  for (let i = 0; i < 6; i++) {
    ctx.fillStyle = i % 2 === 0 ? '#dc2626' : '#ffffff';
    ctx.fillRect(36 + i * 30, 62, 30, 44);
  }
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 6;
  ctx.strokeRect(36, 62, 180, 44);
  // Legs
  ctx.fillStyle = '#111827';
  ctx.fillRect(58, 106, 12, 34);
  ctx.fillRect(184, 106, 12, 34);

  ctx.font = '900 32px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('ROAD BLOCK', 128, 186);
  ctx.font = '800 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('SLOW DOWN', 128, 218);

  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeSchoolZoneSign(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);

  // Yellow/Black school bus silhouette
  ctx.fillStyle = '#111827';
  ctx.beginPath();
  ctx.roundRect(54, 44, 148, 86, 14);
  ctx.fill();
  ctx.fillStyle = '#facc15';
  ctx.fillRect(68, 58, 52, 30);
  ctx.fillRect(134, 58, 52, 30);
  // Headlights
  ctx.fillStyle = '#fef08a';
  ctx.beginPath();
  ctx.arc(76, 110, 8, 0, Math.PI * 2);
  ctx.arc(180, 110, 8, 0, Math.PI * 2);
  ctx.fill();
  // Wheels
  ctx.fillStyle = '#111827';
  ctx.fillRect(64, 126, 24, 18);
  ctx.fillRect(168, 126, 24, 18);

  ctx.font = '900 32px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('SCHOOL BUS', 128, 184);
  ctx.font = '800 24px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('DRIVE SLOW', 128, 218);

  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeUTurnSign(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#1d4ed8';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, 232, 232);

  // Bold white curved U-turn arrow
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 24;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(164, 174);
  ctx.lineTo(164, 98);
  ctx.arc(128, 98, 36, 0, Math.PI, true);
  ctx.lineTo(92, 152);
  ctx.stroke();

  // Arrowhead pointing down on left side
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.moveTo(92, 186);
  ctx.lineTo(62, 140);
  ctx.lineTo(122, 140);
  ctx.closePath();
  ctx.fill();

  ctx.font = '900 28px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('U-TURN', 128, 224);

  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeFlyoverSign(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#0f766e';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 12;
  ctx.strokeRect(12, 12, 232, 232);

  // Arch bridge emblem
  ctx.strokeStyle = '#facc15';
  ctx.lineWidth = 14;
  ctx.beginPath();
  ctx.moveTo(28, 122);
  ctx.lineTo(228, 122);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(128, 122, 68, Math.PI, 0, false);
  ctx.stroke();
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(86, 122);
  ctx.lineTo(86, 68);
  ctx.moveTo(128, 122);
  ctx.lineTo(128, 54);
  ctx.moveTo(170, 122);
  ctx.lineTo(170, 68);
  ctx.stroke();

  ctx.fillStyle = '#ffffff';
  ctx.font = '900 32px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('FLYOVER', 128, 180);
  ctx.font = '800 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('BRIDGE AHEAD', 128, 214);

  return finalizeColorTex(c, anisotropy, 1, 1);
}

function makeRailCrossSign(anisotropy: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#facc15';
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = '#dc2626';
  ctx.lineWidth = 14;
  ctx.strokeRect(10, 10, 236, 236);

  // X crossbuck & tracks
  ctx.strokeStyle = '#111827';
  ctx.lineWidth = 22;
  ctx.beginPath();
  ctx.moveTo(58, 48);
  ctx.lineTo(198, 152);
  ctx.moveTo(198, 48);
  ctx.lineTo(58, 152);
  ctx.stroke();

  ctx.font = '900 30px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillStyle = '#111827';
  ctx.textAlign = 'center';
  ctx.fillText('RAIL CROSS', 128, 198);
  ctx.font = '800 22px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.fillText('STOP ON RED', 128, 226);

  return finalizeColorTex(c, anisotropy, 1, 1);
}

export function createProceduralTextures(renderer: THREE.WebGLRenderer): ProceduralTextureSet {
  const anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const roadAsphalt = makeAsphaltTexture(anisotropy);
  const roadConcrete = makeConcreteRoadTexture(anisotropy);
  const roadBoulevard = makeBoulevardRoadTexture(anisotropy);
  const roadRingTarmac = makeRingTarmacTexture(anisotropy);
  const policeSideDecal = makePoliceSideDecalTexture(anisotropy);
  const sidewalk = makeSidewalkTexture(anisotropy);
  const grass = makeGrassTexture(anisotropy);
  const leafCluster = makeLeafClusterTexture(anisotropy);
  const officeBlue = makeWindowFacade(anisotropy, '#334155', '#1e293b', '#60a5fa', '#e0f2fe', 4, 10);
  const officeWarm = makeWindowFacade(anisotropy, '#9a8f82', '#5c534a', '#475569', '#fde68a', 4, 8);
  const shopFacade = makeShopFacade(anisotropy);
  const factoryFacade = makeFactoryFacade(anisotropy);
  const hospitalFacade = makeHospitalFacade(anisotropy);
  const hospitalSign = makeHospitalSign(anisotropy);
  const helipad = makeHelipadTexture(anisotropy);
  const dropoffBay = makeDropoffBayTexture(anisotropy);
  const crosswalk = makeCrosswalkTexture(anisotropy);
  const contactShadow = makeContactShadowTexture(anisotropy);
  const barrierRedWhite = makeBarrierStripeTexture(anisotropy, '#dc2626', '#f8fafc', '#cbd5e1');
  const barrierYellowBlack = makeBarrierStripeTexture(anisotropy, '#facc15', '#18181b', '#aeb6c0');
  const curbStone = makeCurbStoneTexture(anisotropy);
  const busDestSign = makeBusDestTexture(anisotropy);

  const signs = {
    speed_40: makeSpeedSign(anisotropy, '40'),
    speed_60: makeSpeedSign(anisotropy, '60'),
    speed_80: makeSpeedSign(anisotropy, '80'),
    road_block: makeWarningRoadBlockSign(anisotropy),
    school_zone: makeSchoolZoneSign(anisotropy),
    uturn: makeUTurnSign(anisotropy),
    flyover: makeFlyoverSign(anisotropy),
    rail_cross: makeRailCrossSign(anisotropy),
  };

  const all = [
    roadAsphalt,
    roadConcrete,
    roadBoulevard,
    roadRingTarmac,
    policeSideDecal,
    sidewalk,
    grass,
    leafCluster,
    officeBlue,
    officeWarm,
    shopFacade,
    factoryFacade,
    hospitalFacade,
    hospitalSign,
    helipad,
    dropoffBay,
    crosswalk,
    contactShadow,
    barrierRedWhite,
    barrierYellowBlack,
    curbStone,
    busDestSign,
    ...Object.values(signs),
  ];

  return {
    roadAsphalt,
    roadConcrete,
    roadBoulevard,
    roadRingTarmac,
    policeSideDecal,
    sidewalk,
    grass,
    leafCluster,
    officeBlue,
    officeWarm,
    shopFacade,
    factoryFacade,
    hospitalFacade,
    hospitalSign,
    helipad,
    dropoffBay,
    crosswalk,
    contactShadow,
    barrierRedWhite,
    barrierYellowBlack,
    curbStone,
    busDestSign,
    signs,
    dispose: () => {
      all.forEach((t) => t.dispose());
    },
  };
}

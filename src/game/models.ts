import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { ProceduralTextureSet } from './textures';
import { VehicleId } from './types';
import {
  BLOCK_DEPTH,
  BLOCK_WIDTH,
  BLOCK_X_CENTERS,
  BLOCK_Z_CENTERS,
  BUILDING_COLLIDERS,
  BUILDINGS,
  BuildingPlacement,
  FLYOVER_Z_LIST,
  FUEL_STATIONS,
  HOSPITAL_DROPOFF,
  INTERSECTIONS,
  JTURN_RAMPS,
  POLICE_POSTS,
  RAIL_CROSSINGS,
  RAIL_TRACK_Z,
  RIVER_WIDTH,
  RIVER_Z,
  ROAD_BARRICADES,
  ROAD_BLOCKERS,
  ROAD_EXTENT_X,
  ROAD_EXTENT_Z,
  ROAD_HALF,
  ROAD_SIGNS,
  ROAD_WIDTH,
  ROAD_X_LINES,
  ROAD_Z_LINES,
  RoadSurfaceStyle,
  TAXI_STAND,
  UTURN_Z_LIST,
  WORLD_BOUND_X,
  WORLD_BOUND_Z,
  getRoadStyle,
  getStreetlightPlacements,
  getTreePlacements,
} from './cityLayout';

export interface AmbulanceRig {
  group: THREE.Group;
  bodyPivot: THREE.Group; // pitches/rolls subtly during braking & turning
  paintMaterials: THREE.MeshPhysicalMaterial[];
  stripeMaterials: THREE.MeshStandardMaterial[];
  wheelsSpin: THREE.Object3D[];
  frontSteerPivots: THREE.Object3D[];
  steeringWheel: THREE.Object3D;
  sirenRedMat: THREE.MeshBasicMaterial;
  sirenBlueMat: THREE.MeshBasicMaterial;
  sirenLightRed: THREE.PointLight;
  sirenLightBlue: THREE.PointLight;
  sirenSpotPoolMat: THREE.MeshBasicMaterial;
  sirenBeaconHaloMat: THREE.MeshBasicMaterial;
  sirenBeaconHaloMesh: THREE.Mesh;
  leftBlinkMat: THREE.MeshStandardMaterial;
  rightBlinkMat: THREE.MeshStandardMaterial;
  brakeLightMat: THREE.MeshStandardMaterial;
  reverseLightMat: THREE.MeshStandardMaterial;
  headlightMat: THREE.MeshStandardMaterial;
  headlightBeams: THREE.Group;
  fuelBarFill: THREE.Mesh;
  fuelBarMat: THREE.MeshBasicMaterial;
}

function drawStarOfLife(ctx: CanvasRenderingContext2D, cx: number, cy: number, r: number, color: string): void {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI) / 3);
    ctx.fillRect(-r * 0.22, -r, r * 0.44, r * 2);
    ctx.restore();
  }
  // Subtle crisp white center rod hint
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(-r * 0.06, -r * 0.55, r * 0.12, r * 1.1);
  ctx.beginPath();
  ctx.arc(0, -r * 0.48, r * 0.12, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function makeSprinterSideDecalTexture(isRightSide: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 1024;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 1024, 512);

  // Flip coordinate system horizontally so "front" is always left-to-right appropriately
  ctx.save();
  if (isRightSide) {
    ctx.translate(1024, 0);
    ctx.scale(-1, 1);
  }

  // Note: When drawn unflipped (left side), x=0 is FRONT (-Z), x=1024 is REAR (+Z).
  // Bold red "AMBULANCE" text near top-front roofline
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 54px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textBaseline = 'middle';
  ctx.save();
  if (isRightSide) {
    // Keep text readable left-to-right on the right side too!
    ctx.scale(-1, 1);
    ctx.fillText('AMBULANCE', -450, 74);
  } else {
    ctx.fillText('AMBULANCE', 80, 74);
  }
  ctx.restore();

  // Blue 6-pointed Star of Life on the rear side panel
  drawStarOfLife(ctx, 815, 215, 68, '#2563eb');

  // Subtle van panel door seams
  ctx.strokeStyle = 'rgba(30, 41, 59, 0.32)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(260, 120);
  ctx.lineTo(260, 490);
  ctx.moveTo(640, 130);
  ctx.lineTo(640, 490);
  ctx.stroke();

  // Upper mid racing stripe: thin blue line over bold curved red band
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.moveTo(310, 322);
  ctx.lineTo(1024, 322);
  ctx.lineTo(1024, 336);
  ctx.lineTo(290, 336);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ef4444';
  ctx.beginPath();
  ctx.moveTo(340, 344);
  ctx.lineTo(1024, 344);
  ctx.lineTo(1024, 382);
  ctx.lineTo(310, 382);
  ctx.quadraticCurveTo(315, 348, 340, 344);
  ctx.closePath();
  ctx.fill();

  // Lower checkered red/white blocks transitioning into solid red bar
  const checkStartX = 165;
  const checkY = 428;
  const sq = 20;
  for (let col = 0; col < 6; col++) {
    for (let row = 0; row < 2; row++) {
      ctx.fillStyle = (col + row) % 2 === 0 ? '#dc2626' : '#ffffff';
      ctx.fillRect(checkStartX + col * sq, checkY + row * sq, sq, sq);
    }
  }
  ctx.fillStyle = '#dc2626';
  ctx.fillRect(checkStartX + 6 * sq, checkY, 640, sq * 2);

  // Subtle top accent pinstripe
  ctx.fillStyle = '#f8fafc';
  ctx.globalAlpha = 0.28;
  ctx.fillRect(280, 384, 744, 6);
  ctx.globalAlpha = 1;

  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeHoodAmbulanceDecalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 160);
  // Mirrored red "ECNALUBMA" exactly as seen in the reference ambulance photo!
  ctx.save();
  ctx.translate(512, 0);
  ctx.scale(-1, 1);
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 72px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AMBULANCE', 256, 86);
  ctx.restore();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRearDoorDecalTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 512, 512);

  // Upper AMBULANCE header
  ctx.fillStyle = '#dc2626';
  ctx.font = '900 62px "Plus Jakarta Sans", Arial, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('AMBULANCE', 256, 62);

  // Center double-door seam
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.moveTo(256, 98);
  ctx.lineTo(256, 495);
  ctx.stroke();

  // Blue Star of Life on lower doors
  drawStarOfLife(ctx, 138, 300, 52, '#2563eb');
  drawStarOfLife(ctx, 374, 300, 52, '#2563eb');

  // Matching blue/red lower rear stripe
  ctx.fillStyle = '#2563eb';
  ctx.fillRect(10, 392, 492, 14);
  ctx.fillStyle = '#ef4444';
  ctx.fillRect(10, 412, 492, 34);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeSweptHeadlightTexture(isLeft: boolean): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);
  ctx.save();
  if (!isLeft) {
    ctx.translate(256, 0);
    ctx.scale(-1, 1);
  }
  // Chrome housing background
  ctx.fillStyle = '#cbd5e1';
  ctx.beginPath();
  ctx.roundRect(4, 6, 248, 116, 18);
  ctx.fill();
  // Bright white main beam lens
  const grad = ctx.createLinearGradient(0, 12, 240, 82);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.65, '#f1f5f9');
  grad.addColorStop(1, '#94a3b8');
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.roundRect(12, 14, 232, 64, 12);
  ctx.fill();
  // Amber lower turn-signal strip (matches Sprinter reference!)
  const amb = ctx.createLinearGradient(0, 84, 240, 112);
  amb.addColorStop(0, '#f59e0b');
  amb.addColorStop(1, '#ea580c');
  ctx.fillStyle = amb;
  ctx.beginPath();
  ctx.roundRect(14, 84, 224, 28, 8);
  ctx.fill();
  ctx.strokeStyle = '#334155';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.roundRect(4, 6, 248, 116, 18);
  ctx.stroke();
  ctx.restore();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createAmbulance4W(
  bodyColorHex: string,
  accentHex: string,
  shadowTex: THREE.CanvasTexture
): AmbulanceRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(bodyColorHex),
    roughness: 0.18,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    envMapIntensity: 1.35,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.3,
    metalness: 0.12,
  });
  const claddingMat = new THREE.MeshStandardMaterial({
    color: 0x161b22,
    roughness: 0.86,
    metalness: 0.12,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: 0xd8dee6,
    roughness: 0.14,
    metalness: 0.92,
    envMapIntensity: 1.35,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x071d36,
    roughness: 0.06,
    metalness: 0.48,
    transparent: true,
    opacity: 0.86,
    side: THREE.FrontSide,
  });
  const sideGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0a1c2e,
    roughness: 0.08,
    metalness: 0.35,
    side: THREE.DoubleSide,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x15181c,
    roughness: 0.94,
    metalness: 0.04,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: 0xd5dce4,
    roughness: 0.22,
    metalness: 0.86,
  });

  // Ground contact shadow
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.2, 6.6),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.035;
  group.add(shadowPlane);

  // ── SCULPTED HIGH-ROOF SPRINTER VAN BODY (ExtrudeGeometry) ──────────
  // Shape coords: x = local Z (-2.68 front .. +2.58 rear), y = height from ground
  const vanShape = new THREE.Shape();
  vanShape.moveTo(2.58, 0.56);
  vanShape.lineTo(2.58, 2.48);
  vanShape.quadraticCurveTo(2.58, 2.66, 2.38, 2.66);
  vanShape.lineTo(-0.88, 2.66);
  vanShape.quadraticCurveTo(-1.14, 2.66, -1.28, 2.38); // rounded Sprinter brow
  vanShape.lineTo(-2.02, 1.48); // sloped windshield rake
  vanShape.lineTo(-2.58, 1.18); // sloped hood nose
  vanShape.quadraticCurveTo(-2.72, 1.10, -2.72, 0.88);
  vanShape.lineTo(-2.68, 0.56);
  vanShape.lineTo(2.58, 0.56);

  const vanWidth = 1.98;
  const vanGeo = new THREE.ExtrudeGeometry(vanShape, {
    depth: vanWidth,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 3,
    curveSegments: 12,
  });
  vanGeo.translate(0, 0, -vanWidth / 2);
  vanGeo.rotateY(-Math.PI / 2); // maps shape X -> local Z, extrusion depth -> local X

  const vanBody = new THREE.Mesh(vanGeo, paintMat);
  vanBody.castShadow = true;
  vanBody.receiveShadow = true;
  bodyPivot.add(vanBody);

  // Slight recessed dark lower rocker cladding along sides (matches Sprinter plastic trim)
  const rocker = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.28, 5.26), claddingMat);
  rocker.position.set(0, 0.58, -0.02);
  rocker.castShadow = true;
  bodyPivot.add(rocker);

  // Heavy molded charcoal front bumper wrapping around corners
  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.44, 0.56), claddingMat);
  frontBumper.position.set(0, 0.62, -2.56);
  frontBumper.castShadow = true;
  bodyPivot.add(frontBumper);
  // Lower bumper air-intake lip & fog-light recesses
  const lowerAirDam = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.14, 0.1), tireMat);
  lowerAirDam.position.set(0, 0.48, -2.84);
  bodyPivot.add(lowerAirDam);
  const drlMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    toneMapped: false,
  });
  [-0.82, 0.82].forEach((fx) => {
    const fogPocket = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.08), tireMat);
    fogPocket.position.set(fx, 0.58, -2.83);
    bodyPivot.add(fogPocket);
    const fogLens = new THREE.Mesh(
      new THREE.CircleGeometry(0.045, 10),
      new THREE.MeshStandardMaterial({ color: 0xfefce8, emissive: 0xfef08a, emissiveIntensity: 0.8 })
    );
    fogLens.position.set(fx, 0.58, -2.88);
    fogLens.rotation.y = Math.PI;
    bodyPivot.add(fogLens);
    // Crisp LED DRL blade accent above each fog pocket
    const drlStrip = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.026, 0.03), drlMat);
    drlStrip.position.set(fx, 0.665, -2.875);
    bodyPivot.add(drlStrip);
  });

  // Black horizontal-slat front grille with brushed chrome surround
  const grilleRecess = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.3, 0.1), tireMat);
  grilleRecess.position.set(0, 0.94, -2.74);
  grilleRecess.rotation.x = 0.22;
  bodyPivot.add(grilleRecess);
  const grilleSurround = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.34, 0.04), chromeMat);
  grilleSurround.position.set(0, 0.94, -2.71);
  grilleSurround.rotation.x = 0.22;
  bodyPivot.add(grilleSurround);
  [-0.08, 0.0, 0.08].forEach((gy) => {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.028, 0.04), claddingMat);
    slat.position.set(0, 0.94 + gy, -2.79 - gy * 0.2);
    slat.rotation.x = 0.22;
    bodyPivot.add(slat);
  });

  // Rear charcoal step bumper
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.32, 0.36), claddingMat);
  rearBumper.position.set(0, 0.56, 2.66);
  bodyPivot.add(rearBumper);

  // Dark wheel-arch fender flares (front & rear)
  const archGeo = new THREE.TorusGeometry(0.51, 0.065, 8, 18, Math.PI);
  [[-1.08, -1.68], [1.08, -1.68], [-1.08, 1.56], [1.08, 1.56]].forEach(([ax, az]) => {
    const arch = new THREE.Mesh(archGeo, claddingMat);
    arch.position.set(ax, 0.44, az);
    arch.rotation.y = Math.PI / 2;
    bodyPivot.add(arch);
  });

  // ── SIDE DECALS (AMBULANCE, Star of Life, Red/Blue & Checkered Stripes) ──
  const leftSideTex = makeSprinterSideDecalTexture(false);
  const rightSideTex = makeSprinterSideDecalTexture(true);

  const leftDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 1.98),
    new THREE.MeshBasicMaterial({ map: leftSideTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  leftDecal.position.set(-1.085, 1.54, 0.46);
  leftDecal.rotation.y = -Math.PI / 2;
  bodyPivot.add(leftDecal);

  const rightDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(4.2, 1.98),
    new THREE.MeshBasicMaterial({ map: rightSideTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  rightDecal.position.set(1.085, 1.54, 0.46);
  rightDecal.rotation.y = Math.PI / 2;
  bodyPivot.add(rightDecal);

  // Upper side warning strobe lamps (orange/red + clear white, matching photo!)
  [-1.09, 1.09].forEach((sx) => {
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.22), claddingMat);
    housing.position.set(sx, 2.38, 1.28);
    bodyPivot.add(housing);
    const whiteStrobe = new THREE.Mesh(
      new THREE.BoxGeometry(0.05, 0.14, 0.2),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, emissive: 0xffffff, emissiveIntensity: 0.9 })
    );
    whiteStrobe.position.set(sx, 2.38, 1.66);
    bodyPivot.add(whiteStrobe);
  });

  // Mirrored red "ECNALUBMA" decal on sloped front hood (faces up & forward)
  const hoodDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.48, 0.42),
    new THREE.MeshBasicMaterial({
      map: makeHoodAmbulanceDecalTexture(),
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  hoodDecal.rotation.order = 'YXZ';
  hoodDecal.position.set(0, 1.37, -2.30);
  hoodDecal.rotation.y = Math.PI;
  hoodDecal.rotation.x = -Math.PI / 2 + 0.49;
  bodyPivot.add(hoodDecal);

  // Rear double doors decal (AMBULANCE + twin blue Star of Life + stripes)
  const rearDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.94, 1.88),
    new THREE.MeshBasicMaterial({
      map: makeRearDoorDecalTexture(),
      transparent: true,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    })
  );
  rearDecal.position.set(0, 1.62, 2.67);
  bodyPivot.add(rearDecal);

  // Rear tinted double-door windows
  [-0.46, 0.46].forEach((dx) => {
    const rw = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.56, 0.04), sideGlassMat);
    rw.position.set(dx, 1.94, 2.65);
    bodyPivot.add(rw);
  });

  // ── FRONT WINDSHIELD GLASS (proud of van bevel so it shines clearly!), FRAME & WIPERS ──
  // Exact slope of vanShape windshield: bottom (-2.02, 1.48) -> top (-1.28, 2.38), bevel offset outward by +0.06m
  const wsAngle = Math.atan2(0.74, 0.9); // ~0.688 rad
  const frontGlassGroup = new THREE.Group();
  bodyPivot.add(frontGlassGroup);
  group.userData.frontGlassGroup = frontGlassGroup;

  // Outward-facing PlaneGeometry (normal points toward -Z/+Y so it gleams outside & NEVER blocks inside!)
  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(1.88, 1.08), glassMat);
  windshield.rotation.order = 'YXZ';
  windshield.position.set(0, 1.995, -1.73);
  windshield.rotation.y = Math.PI;
  windshield.rotation.x = -wsAngle;
  frontGlassGroup.add(windshield);

  // Subtle diagonal sky reflection sheen across the front glass for realistic automotive sparkle
  const sheenMat = new THREE.MeshBasicMaterial({
    color: 0xe0f2fe,
    transparent: true,
    opacity: 0.24,
    depthWrite: false,
    side: THREE.FrontSide,
  });
  const wsSheen = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.98), sheenMat);
  wsSheen.rotation.order = 'YXZ';
  wsSheen.position.set(-0.34, 2.008, -1.748);
  wsSheen.rotation.y = Math.PI;
  wsSheen.rotation.x = -wsAngle;
  wsSheen.rotation.z = 0.22;
  frontGlassGroup.add(wsSheen);

  // Crisp rubber perimeter windshield frame & A-pillar trim
  [-0.96, 0.96].forEach((px) => {
    const apillar = new THREE.Mesh(new THREE.BoxGeometry(0.085, 1.16, 0.08), claddingMat);
    apillar.position.set(px, 1.99, -1.725);
    apillar.rotation.x = wsAngle;
    bodyPivot.add(apillar);
  });
  const wsTopTrim = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.075, 0.075), claddingMat);
  wsTopTrim.position.set(0, 2.415, -1.365);
  wsTopTrim.rotation.x = wsAngle;
  frontGlassGroup.add(wsTopTrim);
  const wsBotTrim = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.075, 0.085), claddingMat);
  wsBotTrim.position.set(0, 1.565, -2.085);
  wsBotTrim.rotation.x = wsAngle;
  frontGlassGroup.add(wsBotTrim);

  // Dual wiper blades resting cleanly against outside bottom edge of the front glass
  [-0.36, 0.3].forEach((wx) => {
    const wiper = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.032, 0.035), tireMat);
    wiper.position.set(wx, 1.605, -2.095);
    wiper.rotation.z = 0.08;
    bodyPivot.add(wiper);
  });

  // Tapered Sprinter side cab windows + door handles + detailed left & right wing mirrors
  const sideWinShape = new THREE.Shape();
  sideWinShape.moveTo(-1.82, 1.52);
  sideWinShape.lineTo(-1.18, 2.26);
  sideWinShape.lineTo(-0.56, 2.26);
  sideWinShape.lineTo(-0.56, 1.62);
  sideWinShape.quadraticCurveTo(-0.78, 1.48, -1.82, 1.52);
  const sideWinGeo = new THREE.ShapeGeometry(sideWinShape);
  sideWinGeo.rotateY(-Math.PI / 2);

  const mirrorGlassMat = new THREE.MeshStandardMaterial({
    color: 0xcbd5e1,
    roughness: 0.06,
    metalness: 0.96,
  });

  [-1, 1].forEach((side) => {
    const winMesh = new THREE.Mesh(sideWinGeo, sideGlassMat);
    winMesh.position.x = side * 1.09;
    bodyPivot.add(winMesh);

    // Realistic dual-arm Sprinter side mirror (prominent on LEFT side = -1 and matching RIGHT side = +1)
    const armTop = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.065), claddingMat);
    armTop.position.set(side * 1.19, 1.88, -1.58);
    bodyPivot.add(armTop);
    const armBot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.065), claddingMat);
    armBot.position.set(side * 1.19, 1.64, -1.58);
    bodyPivot.add(armBot);

    const mBody = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.48, 0.13), claddingMat);
    mBody.position.set(side * 1.35, 1.78, -1.54);
    bodyPivot.add(mBody);

    // Shiny reflective main mirror glass facing rear (+Z) so driver & chase camera see it clearly!
    const mFace = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.30, 0.025), mirrorGlassMat);
    mFace.position.set(side * 1.35, 1.84, -1.468);
    bodyPivot.add(mFace);

    // Wide-angle lower convex blind-spot mirror pane
    const mBlind = new THREE.Mesh(new THREE.BoxGeometry(0.145, 0.095, 0.025), mirrorGlassMat);
    mBlind.position.set(side * 1.35, 1.615, -1.468);
    bodyPivot.add(mBlind);

    // Black door handle
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.18), claddingMat);
    handle.position.set(side * 1.1, 1.32, -0.78);
    bodyPivot.add(handle);
  });

  // ── INTERIOR DASH & STEERING WHEEL (visible in Driver View) ───────────
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.28, 0.42), claddingMat);
  dash.position.set(0, 1.44, -1.68);
  bodyPivot.add(dash);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.46, 1.66, -1.36);
  steeringWheel.rotation.x = -0.45;
  steeringWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.028, 8, 20), claddingMat));
  steeringWheel.add(new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.03), chromeMat));
  const swHub = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.04, 12), chromeMat);
  swHub.rotation.x = Math.PI / 2;
  steeringWheel.add(swHub);
  bodyPivot.add(steeringWheel);

  // ── AVIATION-STYLE ULTRA-DEEP CRIMSON RED FLASHING LIGHTBAR & SPOT GLOW ──
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.09, 0.36), claddingMat);
  barBase.position.set(0, 2.74, -0.82);
  bodyPivot.add(barBase);

  // toneMapped: false keeps the red intensely deep & crimson (NEVER pale orange/pink under ACES!)
  const sirenRedMat = new THREE.MeshBasicMaterial({
    color: 0x3b0202,
    toneMapped: false,
  });
  const sirenBlueMat = new THREE.MeshBasicMaterial({
    color: 0x3b0202,
    toneMapped: false,
  });
  const centerBarMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    toneMapped: false,
  });

  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, 0.3), sirenRedMat);
  leftBar.position.set(-0.47, 2.87, -0.82);
  bodyPivot.add(leftBar);

  const centerBar = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.2, 0.3), centerBarMat);
  centerBar.position.set(0, 2.87, -0.82);
  bodyPivot.add(centerBar);

  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.2, 0.3), sirenBlueMat);
  rightBar.position.set(0.47, 2.87, -0.82);
  bodyPivot.add(rightBar);

  // Aircraft / flight-style anti-collision red beacon dome crowning the roof center
  const beaconPedestal = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 14), claddingMat);
  beaconPedestal.position.set(0, 3.04, -0.82);
  bodyPivot.add(beaconPedestal);
  const beaconDome = new THREE.Mesh(new THREE.SphereGeometry(0.19, 16, 12, 0, Math.PI * 2, 0, Math.PI * 0.65), sirenRedMat);
  beaconDome.position.set(0, 3.08, -0.82);
  bodyPivot.add(beaconDome);

  // Vivid radial halo directly over the roof beacon (visible from far away like a flight strobe!)
  const redHaloCanvas = document.createElement('canvas');
  redHaloCanvas.width = 128;
  redHaloCanvas.height = 128;
  const rhCtx = redHaloCanvas.getContext('2d')!;
  const rhGrad = rhCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  rhGrad.addColorStop(0.0, 'rgba(255, 0, 0, 1.0)');
  rhGrad.addColorStop(0.32, 'rgba(220, 0, 0, 0.72)');
  rhGrad.addColorStop(0.65, 'rgba(180, 0, 0, 0.25)');
  rhGrad.addColorStop(1.0, 'rgba(160, 0, 0, 0.0)');
  rhCtx.fillStyle = rhGrad;
  rhCtx.fillRect(0, 0, 128, 128);
  const redHaloTex = new THREE.CanvasTexture(redHaloCanvas);
  redHaloTex.colorSpace = THREE.SRGBColorSpace;

  const sirenBeaconHaloMat = new THREE.MeshBasicMaterial({
    map: redHaloTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const sirenBeaconHaloMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), sirenBeaconHaloMat);
  sirenBeaconHaloMesh.position.set(0, 3.16, -0.82);
  bodyPivot.add(sirenBeaconHaloMesh);

  // Wide deep-crimson ground spot pool painted gently over the road area where ambulance travels!
  const spotCanvas = document.createElement('canvas');
  spotCanvas.width = 256;
  spotCanvas.height = 256;
  const spCtx = spotCanvas.getContext('2d')!;
  const spGrad = spCtx.createRadialGradient(128, 138, 10, 128, 128, 122);
  spGrad.addColorStop(0.0, 'rgba(255, 0, 0, 0.92)');
  spGrad.addColorStop(0.35, 'rgba(215, 0, 0, 0.62)');
  spGrad.addColorStop(0.7, 'rgba(155, 0, 0, 0.22)');
  spGrad.addColorStop(1.0, 'rgba(120, 0, 0, 0.0)');
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 256, 256);
  const redSpotTex = new THREE.CanvasTexture(spotCanvas);
  redSpotTex.colorSpace = THREE.SRGBColorSpace;

  const sirenSpotPoolMat = new THREE.MeshBasicMaterial({
    map: redSpotTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const redSpotPool = new THREE.Mesh(new THREE.PlaneGeometry(24, 28), sirenSpotPoolMat);
  redSpotPool.rotation.x = -Math.PI / 2;
  redSpotPool.position.set(0, 0.072, -2.5);
  group.add(redSpotPool);

  // Powerful deep-crimson PointLights bathing the ambulance roof, road & surrounding vehicles in RED
  const sirenLightRed = new THREE.PointLight(0xff0000, 0, 38, 1.15);
  sirenLightRed.position.set(0, 3.6, -0.82);
  bodyPivot.add(sirenLightRed);
  const sirenLightBlue = new THREE.PointLight(0xdd0000, 0, 32, 1.2);
  sirenLightBlue.position.set(0, 3.4, 2.2);
  bodyPivot.add(sirenLightBlue);

  // Rear mini rooftop warning strip (deep aviation crimson!)
  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.16, 0.18), sirenRedMat);
  rearBar.position.set(0, 2.75, 2.38);
  bodyPivot.add(rearBar);

  // ── SWEPT-BACK HEADLIGHTS, TALL VERTICAL TAILLIGHTS & BLINKERS ────────
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xfef08a,
    emissiveIntensity: 1.25,
    roughness: 0.18,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0xef4444,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const reverseLightMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xffffff,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const leftBlinkMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const rightBlinkMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });

  // Swept-back Sprinter headlamp decals + glowing bulbs
  [-0.78, 0.78].forEach((hx, idx) => {
    const tex = makeSweptHeadlightTexture(idx === 0);
    const hlPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(0.56, 0.3),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true })
    );
    hlPlane.rotation.order = 'YXZ';
    hlPlane.position.set(hx, 0.96, -2.81);
    hlPlane.rotation.y = Math.PI + (idx === 0 ? -0.22 : 0.22);
    hlPlane.rotation.x = -0.14;
    bodyPivot.add(hlPlane);

    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.04), headlightMat);
    bulb.position.set(hx * 0.95, 1.01, -2.79);
    bulb.rotation.y = idx === 0 ? -0.22 : 0.22;
    bodyPivot.add(bulb);
  });

  // Front indicator strips (amber bottom edge of headlights)
  const flBlink = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.08), leftBlinkMat);
  flBlink.position.set(-0.84, 0.85, -2.75);
  flBlink.rotation.y = -0.26;
  bodyPivot.add(flBlink);
  const frBlink = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 0.08), rightBlinkMat);
  frBlink.position.set(0.84, 0.85, -2.75);
  frBlink.rotation.y = 0.26;
  bodyPivot.add(frBlink);

  // Side-mirror integrated amber LED turn-signal repeaters (left & right wing mirrors)
  const mlBlink = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.065, 0.11), leftBlinkMat);
  mlBlink.position.set(-1.42, 1.76, -1.54);
  bodyPivot.add(mlBlink);
  const mrBlink = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.065, 0.11), rightBlinkMat);
  mrBlink.position.set(1.42, 1.76, -1.54);
  bodyPivot.add(mrBlink);

  // Lower front bumper LED fog lamps (controlled with headlight toggle)
  [-0.76, 0.76].forEach((fx) => {
    const fogHousing = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.06), claddingMat);
    fogHousing.position.set(fx, 0.63, -2.74);
    bodyPivot.add(fogHousing);
    const fogLens = new THREE.Mesh(new THREE.BoxGeometry(0.19, 0.095, 0.04), headlightMat);
    fogLens.position.set(fx, 0.63, -2.77);
    bodyPivot.add(fogLens);
  });

  // Alternating front grille emergency LED flashers (flash with roof siren lightbar!)
  const grilleRedStrobe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.085, 0.05), sirenRedMat);
  grilleRedStrobe.position.set(-0.34, 0.94, -2.81);
  bodyPivot.add(grilleRedStrobe);
  const grilleBlueStrobe = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.085, 0.05), sirenBlueMat);
  grilleBlueStrobe.position.set(0.34, 0.94, -2.81);
  bodyPivot.add(grilleBlueStrobe);

  // Side amber emergency marker LEDs along both lower flanks
  const sideMarkerMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, toneMapped: false });
  [-1.08, 1.08].forEach((sx) => {
    [-0.95, 0.45, 1.92].forEach((sz) => {
      const marker = new THREE.Mesh(new THREE.BoxGeometry(0.035, 0.055, 0.14), sideMarkerMat);
      marker.position.set(sx, 0.74, sz);
      bodyPivot.add(marker);
    });
  });

  // Subtle side roof scene floodlights (left & right ambulance flanks)
  const sceneLampMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, toneMapped: false });
  [-1.02, 1.02].forEach((sx) => {
    [-0.1, 1.45].forEach((sz) => {
      const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.09, 0.24), sceneLampMat);
      lamp.position.set(sx, 2.58, sz);
      bodyPivot.add(lamp);
    });
  });

  // Tall vertical red corner taillights (exact Sprinter van look!)
  [-1.02, 1.02].forEach((rx) => {
    const tallTail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.78, 0.12), brakeLightMat);
    tallTail.position.set(rx, 1.08, 2.63);
    bodyPivot.add(tallTail);
  });
  [-0.96, 0.96].forEach((rx) => {
    const rv = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.06), reverseLightMat);
    rv.position.set(rx, 0.88, 2.69);
    bodyPivot.add(rv);
  });
  const rlBlink = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.08), leftBlinkMat);
  rlBlink.position.set(-1.02, 1.24, 2.66);
  bodyPivot.add(rlBlink);
  const rrBlink = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.08), rightBlinkMat);
  rrBlink.position.set(1.02, 1.24, 2.66);
  bodyPivot.add(rrBlink);

  // ── 4 REALISTIC 5-SPOKE ALLOY WHEELS ──────────────────────────────────
  const wheelPositions: Array<{ x: number; z: number; front: boolean }> = [
    { x: -1.03, z: -1.68, front: true },
    { x: 1.03, z: -1.68, front: true },
    { x: -1.03, z: 1.56, front: false },
    { x: 1.03, z: 1.56, front: false },
  ];
  const wheelsSpin: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Object3D[] = [];

  const tireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimRingGeo = new THREE.CylinderGeometry(0.27, 0.27, 0.29, 18);
  rimRingGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.08, 0.08, 0.34, 12);
  hubGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.32, 0.055, 0.44);

  for (const wp of wheelPositions) {
    const steerPivot = new THREE.Group();
    steerPivot.position.set(wp.x, 0.42, wp.z);
    const spinPivot = new THREE.Group();

    const tire = new THREE.Mesh(tireGeo, tireMat);
    tire.castShadow = true;
    spinPivot.add(tire);
    spinPivot.add(new THREE.Mesh(rimRingGeo, claddingMat));
    for (let s = 0; s < 3; s++) {
      const sp = new THREE.Mesh(spokeGeo, rimMat);
      sp.rotation.x = (s * Math.PI) / 3;
      spinPivot.add(sp);
    }
    spinPivot.add(new THREE.Mesh(hubGeo, rimMat));

    steerPivot.add(spinPivot);
    group.add(steerPivot);
    wheelsSpin.push(spinPivot);
    if (wp.front) frontSteerPivots.push(steerPivot);
  }

  // Realistic night headlight illumination (NO harsh triangle cones!)
  const headlightBeams = new THREE.Group();

  // Ultra-soft feathered oval headlight projection texture on the asphalt
  const hlPoolCanvas = document.createElement('canvas');
  hlPoolCanvas.width = 256;
  hlPoolCanvas.height = 256;
  const hCtx = hlPoolCanvas.getContext('2d')!;
  const hGrad = hCtx.createRadialGradient(128, 178, 8, 128, 130, 122);
  hGrad.addColorStop(0.0, 'rgba(255, 248, 220, 0.92)');
  hGrad.addColorStop(0.28, 'rgba(255, 244, 198, 0.56)');
  hGrad.addColorStop(0.62, 'rgba(255, 236, 170, 0.16)');
  hGrad.addColorStop(1.0, 'rgba(255, 236, 170, 0.0)');
  hCtx.fillStyle = hGrad;
  hCtx.fillRect(0, 0, 256, 256);
  const hlPoolTex = new THREE.CanvasTexture(hlPoolCanvas);
  hlPoolTex.colorSpace = THREE.SRGBColorSpace;

  const beamMat = new THREE.MeshBasicMaterial({
    map: hlPoolTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  // Soft wide feathered light patch projected gently across the road ahead
  const roadPool = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 24.0), beamMat);
  roadPool.rotation.x = -Math.PI / 2;
  roadPool.position.set(0, 0.055, -13.2);
  headlightBeams.add(roadPool);

  // Subtle soft circular glow directly over the twin headlight lenses
  const bulbGlowCanvas = document.createElement('canvas');
  bulbGlowCanvas.width = 64;
  bulbGlowCanvas.height = 64;
  const bCtx = bulbGlowCanvas.getContext('2d')!;
  const bGrad = bCtx.createRadialGradient(32, 32, 2, 32, 32, 30);
  bGrad.addColorStop(0.0, 'rgba(255,253,235,0.95)');
  bGrad.addColorStop(0.35, 'rgba(254,240,138,0.42)');
  bGrad.addColorStop(1.0, 'rgba(254,240,138,0)');
  bCtx.fillStyle = bGrad;
  bCtx.fillRect(0, 0, 64, 64);
  const bulbGlowTex = new THREE.CanvasTexture(bulbGlowCanvas);
  bulbGlowTex.colorSpace = THREE.SRGBColorSpace;

  const bulbGlowMat = new THREE.MeshBasicMaterial({
    map: bulbGlowTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  [-0.78, 0.78].forEach((bx) => {
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.95), bulbGlowMat);
    glow.position.set(bx, 0.92, -3.02);
    headlightBeams.add(glow);
  });

  // Real Three.js soft-falloff SpotLight illuminating roads, curbs & vehicles in the dark
  const headSpot = new THREE.SpotLight(0xfff4d6, 0, 42, 0.56, 0.94, 1.05);
  headSpot.position.set(0, 1.08, -2.6);
  headSpot.target.position.set(0, 0.05, -20.0);
  headlightBeams.add(headSpot);
  headlightBeams.add(headSpot.target);

  // Local warm near-field fill just ahead of bumper so the hood/road reads naturally
  const headFill = new THREE.PointLight(0xfff2cc, 0, 16, 1.6);
  headFill.position.set(0, 1.15, -5.2);
  headlightBeams.add(headFill);

  headlightBeams.userData.beamMat = beamMat;
  headlightBeams.userData.bulbGlowMat = bulbGlowMat;
  headlightBeams.userData.headSpot = headSpot;
  headlightBeams.userData.headFill = headFill;
  headlightBeams.visible = false;
  group.add(headlightBeams);

  // Diegetic rear-mounted LED Diesel Fuel Gauge bar (clearly visible on the back of the ambulance!)
  const fuelHousing = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.2, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.45, metalness: 0.6 })
  );
  fuelHousing.position.set(0, 2.48, 2.66);
  bodyPivot.add(fuelHousing);

  const fuelBarMat = new THREE.MeshBasicMaterial({ color: 0x10b981, toneMapped: false });
  const fuelBarFill = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.11, 0.06), fuelBarMat);
  fuelBarFill.position.set(0, 2.48, 2.69);
  bodyPivot.add(fuelBarFill);

  return {
    group,
    bodyPivot,
    paintMaterials: [paintMat],
    stripeMaterials: [stripeMat],
    wheelsSpin,
    frontSteerPivots,
    steeringWheel,
    sirenRedMat,
    sirenBlueMat,
    sirenLightRed,
    sirenLightBlue,
    sirenSpotPoolMat,
    sirenBeaconHaloMat,
    sirenBeaconHaloMesh,
    leftBlinkMat,
    rightBlinkMat,
    brakeLightMat,
    reverseLightMat,
    headlightMat,
    headlightBeams,
    fuelBarFill,
    fuelBarMat,
  };
}

function createVariantAmbulance(
  vehicleId: VehicleId,
  bodyColorHex: string,
  accentHex: string,
  shadowTex: THREE.CanvasTexture
): AmbulanceRig {
  const group = new THREE.Group();
  const bodyPivot = new THREE.Group();
  group.add(bodyPivot);

  const paintMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(bodyColorHex),
    roughness: 0.18,
    metalness: 0.16,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
    envMapIntensity: 1.35,
  });
  const stripeMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(accentHex),
    roughness: 0.28,
    metalness: 0.16,
  });
  const claddingMat = new THREE.MeshStandardMaterial({
    color: 0x161b22,
    roughness: 0.85,
    metalness: 0.14,
  });
  const chromeMat = new THREE.MeshStandardMaterial({
    color: vehicleId === 'ambulance_vip' ? 0xfacc15 : 0xd8dee6,
    roughness: 0.14,
    metalness: 0.92,
    envMapIntensity: 1.35,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x071d36,
    roughness: 0.06,
    metalness: 0.48,
    transparent: true,
    opacity: 0.86,
    side: THREE.FrontSide,
  });
  const sideGlassMat = new THREE.MeshStandardMaterial({
    color: 0x0a1c2e,
    roughness: 0.08,
    metalness: 0.35,
    side: THREE.DoubleSide,
  });
  const tireMat = new THREE.MeshStandardMaterial({
    color: 0x14171c,
    roughness: 0.94,
    metalness: 0.04,
  });
  const rimMat = new THREE.MeshStandardMaterial({
    color: vehicleId === 'ambulance_vip' ? 0xfde047 : 0xd5dce4,
    roughness: 0.2,
    metalness: 0.88,
  });

  const isHeavyRig = vehicleId === 'ambulance_10w' || vehicleId === 'ambulance_6x6' || vehicleId === 'ambulance_box';
  const shadowLen = vehicleId === 'ambulance_10w' ? 7.6 : vehicleId === 'ambulance_6x6' ? 7.1 : 6.4;
  const shadowPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, shadowLen),
    new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.68,
    })
  );
  shadowPlane.rotation.x = -Math.PI / 2;
  shadowPlane.position.y = 0.035;
  group.add(shadowPlane);

  const sideTexL = makeSprinterSideDecalTexture(false);
  const sideTexR = makeSprinterSideDecalTexture(true);
  const hoodTex = makeHoodAmbulanceDecalTexture();
  const rearTex = makeRearDoorDecalTexture();

  let roofY = 2.66;
  let roofZ = -0.7;
  let frontZ = -2.65;
  let rearZ = 2.6;
  let bodyHalfW = 1.06;
  let windshieldY = 1.9;
  let windshieldZ = -1.65;
  let wsAngle = 0.66;
  let wsW = 1.84;
  let wsH = 0.98;
  let headY = 0.95;

  if (vehicleId === 'ambulance_suv') {
    roofY = 2.04;
    roofZ = -0.3;
    frontZ = -2.52;
    rearZ = 2.42;
    bodyHalfW = 1.04;
    windshieldY = 1.6;
    windshieldZ = -1.16;
    wsAngle = 0.78;
    wsW = 1.76;
    wsH = 0.82;
    headY = 0.92;

    const suvShape = new THREE.Shape();
    suvShape.moveTo(2.38, 0.5);
    suvShape.lineTo(2.44, 1.24);
    suvShape.lineTo(2.04, 1.94);
    suvShape.quadraticCurveTo(1.94, 2.04, 1.72, 2.04);
    suvShape.lineTo(-0.72, 2.04);
    suvShape.quadraticCurveTo(-0.92, 2.04, -1.04, 1.88);
    suvShape.lineTo(-1.58, 1.32);
    suvShape.lineTo(-2.38, 1.12);
    suvShape.quadraticCurveTo(-2.54, 1.02, -2.52, 0.72);
    suvShape.lineTo(-2.46, 0.5);
    suvShape.closePath();

    const w = 1.88;
    const geo = new THREE.ExtrudeGeometry(suvShape, {
      depth: w,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    geo.translate(0, 0, -w / 2);
    geo.rotateY(-Math.PI / 2);
    const body = new THREE.Mesh(geo, paintMat);
    body.castShadow = true;
    body.receiveShadow = true;
    bodyPivot.add(body);

    // Sporty wrap-around bull-bar
    const bullCenter = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.28, 10), chromeMat);
    bullCenter.rotation.z = Math.PI / 2;
    bullCenter.position.set(0, 0.92, -2.68);
    bodyPivot.add(bullCenter);
    [-0.58, 0.58].forEach((bx) => {
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, 0.48, 8), chromeMat);
      post.position.set(bx, 0.72, -2.64);
      bodyPivot.add(post);
    });
    // Rear tailgate med-pod spare carrier
    const rearPod = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.24, 16), claddingMat);
    rearPod.rotation.x = Math.PI / 2;
    rearPod.position.set(0, 1.12, 2.52);
    bodyPivot.add(rearPod);
    const podCap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.26, 16), stripeMat);
    podCap.rotation.x = Math.PI / 2;
    podCap.position.set(0, 1.12, 2.53);
    bodyPivot.add(podCap);
  } else if (vehicleId === 'ambulance_box') {
    roofY = 2.86;
    roofZ = 0.25;
    frontZ = -2.76;
    rearZ = 2.78;
    bodyHalfW = 1.22;
    windshieldY = 1.78;
    windshieldZ = -1.62;
    wsAngle = 0.56;
    wsW = 1.84;
    wsH = 0.76;
    headY = 0.92;

    // Separate forward pickup truck cab
    const cabShape = new THREE.Shape();
    cabShape.moveTo(-0.52, 0.56);
    cabShape.lineTo(-0.52, 2.18);
    cabShape.quadraticCurveTo(-0.62, 2.28, -0.78, 2.28);
    cabShape.lineTo(-1.26, 2.28);
    cabShape.lineTo(-1.82, 1.46);
    cabShape.lineTo(-2.64, 1.3);
    cabShape.quadraticCurveTo(-2.78, 1.2, -2.76, 0.88);
    cabShape.lineTo(-2.72, 0.56);
    cabShape.closePath();

    const cabGeo = new THREE.ExtrudeGeometry(cabShape, {
      depth: 1.94,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    cabGeo.translate(0, 0, -0.97);
    cabGeo.rotateY(-Math.PI / 2);
    const cabMesh = new THREE.Mesh(cabGeo, paintMat);
    cabMesh.castShadow = true;
    bodyPivot.add(cabMesh);

    // Modular tall ICU Box Body behind cab
    const icuBox = new THREE.Mesh(new THREE.BoxGeometry(2.44, 2.24, 3.36), paintMat);
    icuBox.position.set(0, 1.74, 1.12);
    icuBox.castShadow = true;
    icuBox.receiveShadow = true;
    bodyPivot.add(icuBox);

    // Chrome top corner framing & diamond-plate side trim
    const roofTrim = new THREE.Mesh(new THREE.BoxGeometry(2.48, 0.12, 3.4), chromeMat);
    roofTrim.position.set(0, 2.86, 1.12);
    bodyPivot.add(roofTrim);
    [-1.23, 1.23].forEach((sx) => {
      const rubRail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.24, 3.32), stripeMat);
      rubRail.position.set(sx, 0.88, 1.12);
      bodyPivot.add(rubRail);
    });
    // Secondary cab roof mini lightbar
    const cabBar = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.16, 0.28), claddingMat);
    cabBar.position.set(0, 2.38, -1.04);
    bodyPivot.add(cabBar);
  } else if (vehicleId === 'ambulance_pickup') {
    roofY = 2.48;
    roofZ = -0.65;
    frontZ = -2.74;
    rearZ = 2.68;
    bodyHalfW = 1.08;
    windshieldY = 1.94;
    windshieldZ = -1.48;
    wsAngle = 0.54;
    wsW = 1.8;
    wsH = 0.74;
    headY = 1.06;

    // Lifted crew-cab 4x4 truck
    const truckShape = new THREE.Shape();
    truckShape.moveTo(2.64, 0.74);
    truckShape.lineTo(2.64, 1.54);
    truckShape.lineTo(0.28, 1.54);
    truckShape.lineTo(0.28, 2.38);
    truckShape.quadraticCurveTo(0.18, 2.48, 0.0, 2.48);
    truckShape.lineTo(-1.12, 2.48);
    truckShape.lineTo(-1.68, 1.66);
    truckShape.lineTo(-2.62, 1.48);
    truckShape.quadraticCurveTo(-2.76, 1.38, -2.74, 1.02);
    truckShape.lineTo(-2.68, 0.74);
    truckShape.closePath();

    const tGeo = new THREE.ExtrudeGeometry(truckShape, {
      depth: 1.98,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 2,
    });
    tGeo.translate(0, 0, -0.99);
    tGeo.rotateY(-Math.PI / 2);
    const truckBody = new THREE.Mesh(tGeo, paintMat);
    truckBody.castShadow = true;
    bodyPivot.add(truckBody);

    // Off-road canopy frame & rescue oxygen tanks in rear bed
    [-0.96, 0.96].forEach((rx) => {
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.92, 8), chromeMat);
      rail.position.set(rx, 1.98, 0.56);
      bodyPivot.add(rail);
      const topBar = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.1, 8), chromeMat);
      topBar.rotation.x = Math.PI / 2;
      topBar.position.set(rx, 2.42, 1.54);
      bodyPivot.add(topBar);
    });
    const rearRack = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.98, 8), chromeMat);
    rearRack.rotation.z = Math.PI / 2;
    rearRack.position.set(0, 2.42, 2.52);
    bodyPivot.add(rearRack);
    // Rescue canopy roof panel
    const canopy = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.14, 2.15), stripeMat);
    canopy.position.set(0, 2.46, 1.52);
    bodyPivot.add(canopy);
    // Twin orange oxygen tanks visible in bed
    [-0.42, 0.42].forEach((ox) => {
      const tank = new THREE.Mesh(
        new THREE.CylinderGeometry(0.16, 0.16, 1.4, 10),
        new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.35, metalness: 0.5 })
      );
      tank.rotation.x = Math.PI / 2;
      tank.position.set(ox, 1.72, 1.65);
      bodyPivot.add(tank);
    });
    // Snorkel intake on passenger A-pillar
    const snorkel = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.15, 0.14), claddingMat);
    snorkel.position.set(1.09, 1.95, -1.35);
    bodyPivot.add(snorkel);
  } else if (vehicleId === 'ambulance_6x6') {
    roofY = 2.74;
    roofZ = -0.75;
    frontZ = -2.92;
    rearZ = 2.86;
    bodyHalfW = 1.16;
    windshieldY = 2.08;
    windshieldZ = -1.78;
    wsAngle = 0.52;
    wsW = 2.02;
    wsH = 0.88;
    headY = 1.08;

    const armShape = new THREE.Shape();
    armShape.moveTo(2.85, 0.66);
    armShape.lineTo(2.85, 2.66);
    armShape.lineTo(2.58, 2.74);
    armShape.lineTo(-1.1, 2.74);
    armShape.lineTo(-1.42, 2.52);
    armShape.lineTo(-2.05, 1.68);
    armShape.lineTo(-2.85, 1.46);
    armShape.lineTo(-2.92, 0.92);
    armShape.lineTo(-2.82, 0.66);
    armShape.closePath();

    const aGeo = new THREE.ExtrudeGeometry(armShape, {
      depth: 2.18,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.04,
      bevelSegments: 2,
    });
    aGeo.translate(0, 0, -1.09);
    aGeo.rotateY(-Math.PI / 2);
    const armBody = new THREE.Mesh(aGeo, paintMat);
    armBody.castShadow = true;
    armBody.receiveShadow = true;
    bodyPivot.add(armBody);

    // Armored side plating & angled steel bash plate
    [-1.18, 1.18].forEach((sx) => {
      const armorSkirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 5.4), claddingMat);
      armorSkirt.position.set(sx, 0.84, 0.04);
      bodyPivot.add(armorSkirt);
    });
    const bashPlate = new THREE.Mesh(new THREE.BoxGeometry(1.65, 0.34, 0.14), chromeMat);
    bashPlate.position.set(0, 0.62, -2.92);
    bashPlate.rotation.x = 0.35;
    bodyPivot.add(bashPlate);
  } else if (vehicleId === 'ambulance_aero') {
    roofY = 1.96;
    roofZ = -0.25;
    frontZ = -2.74;
    rearZ = 2.54;
    bodyHalfW = 1.08;
    windshieldY = 1.48;
    windshieldZ = -1.24;
    wsAngle = 0.92;
    wsW = 1.82;
    wsH = 0.92;
    headY = 0.78;

    const aeroShape = new THREE.Shape();
    aeroShape.moveTo(2.48, 0.36);
    aeroShape.lineTo(2.54, 1.02);
    aeroShape.quadraticCurveTo(2.42, 1.66, 1.66, 1.92);
    aeroShape.lineTo(-0.56, 1.96);
    aeroShape.quadraticCurveTo(-0.98, 1.94, -1.34, 1.62);
    aeroShape.lineTo(-2.12, 1.04);
    aeroShape.lineTo(-2.68, 0.82);
    aeroShape.quadraticCurveTo(-2.78, 0.66, -2.72, 0.36);
    aeroShape.closePath();

    const aeroGeo = new THREE.ExtrudeGeometry(aeroShape, {
      depth: 1.98,
      bevelEnabled: true,
      bevelThickness: 0.09,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    aeroGeo.translate(0, 0, -0.99);
    aeroGeo.rotateY(-Math.PI / 2);
    const aeroBody = new THREE.Mesh(aeroGeo, paintMat);
    aeroBody.castShadow = true;
    bodyPivot.add(aeroBody);

    // Sculpted rear GT emergency wing spoiler + twin exhausts
    const wing = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.09, 0.38), stripeMat);
    wing.position.set(0, 2.08, 2.28);
    wing.rotation.x = 0.14;
    bodyPivot.add(wing);
    [-0.72, 0.72].forEach((wx) => {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.24, 0.22), claddingMat);
      pylon.position.set(wx, 1.94, 2.26);
      bodyPivot.add(pylon);
      const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.24, 10), chromeMat);
      ex.rotation.x = Math.PI / 2;
      ex.position.set(wx * 0.85, 0.42, 2.58);
      bodyPivot.add(ex);
    });
    // Carbon front aero splitter
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.08, 0.36), claddingMat);
    splitter.position.set(0, 0.34, -2.78);
    bodyPivot.add(splitter);
  } else if (vehicleId === 'ambulance_10w') {
    roofY = 3.12;
    roofZ = -1.68;
    frontZ = -2.74;
    rearZ = 3.18;
    bodyHalfW = 1.24;
    windshieldY = 2.28;
    windshieldZ = -2.72;
    wsAngle = 0.16;
    wsW = 2.18;
    wsH = 0.94;
    headY = 0.86;

    // Flat-nose Cab-Over Engine heavy mobile command truck
    const cab = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.38, 1.78), paintMat);
    cab.position.set(0, 1.82, -1.86);
    cab.castShadow = true;
    bodyPivot.add(cab);

    const module = new THREE.Mesh(new THREE.BoxGeometry(2.48, 2.66, 4.18), paintMat);
    module.position.set(0, 1.98, 1.12);
    module.castShadow = true;
    module.receiveShadow = true;
    bodyPivot.add(module);

    // Twin vertical chrome exhaust stacks behind cab
    [-1.18, 1.18].forEach((ex) => {
      const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.085, 2.35, 10), chromeMat);
      stack.position.set(ex, 2.15, -0.96);
      bodyPivot.add(stack);
    });
    // Twin roof HVAC medical units
    [-0.45, 0.65].forEach((hz) => {
      const ac = new THREE.Mesh(new THREE.BoxGeometry(1.32, 0.28, 0.92), claddingMat);
      ac.position.set(0, 3.44, hz + 0.9);
      bodyPivot.add(ac);
    });
  } else {
    // 'ambulance_vip' — Royal Apex Flagship Widebody
    roofY = 2.52;
    roofZ = -0.62;
    frontZ = -2.78;
    rearZ = 2.72;
    bodyHalfW = 1.14;
    windshieldY = 1.94;
    windshieldZ = -1.68;
    wsAngle = 0.72;
    wsW = 1.98;
    wsH = 1.04;
    headY = 0.96;

    const vipShape = new THREE.Shape();
    vipShape.moveTo(2.68, 0.48);
    vipShape.lineTo(2.68, 2.36);
    vipShape.quadraticCurveTo(2.62, 2.52, 2.36, 2.52);
    vipShape.lineTo(-0.82, 2.52);
    vipShape.quadraticCurveTo(-1.12, 2.52, -1.28, 2.28);
    vipShape.lineTo(-2.06, 1.44);
    vipShape.lineTo(-2.68, 1.14);
    vipShape.quadraticCurveTo(-2.82, 1.02, -2.78, 0.64);
    vipShape.lineTo(-2.72, 0.48);
    vipShape.closePath();

    const vGeo = new THREE.ExtrudeGeometry(vipShape, {
      depth: 2.12,
      bevelEnabled: true,
      bevelThickness: 0.1,
      bevelSize: 0.06,
      bevelSegments: 3,
    });
    vGeo.translate(0, 0, -1.06);
    vGeo.rotateY(-Math.PI / 2);
    const vBody = new THREE.Mesh(vGeo, paintMat);
    vBody.castShadow = true;
    bodyPivot.add(vBody);

    // Panoramic tinted glass skylight roof strip & gold/chrome side accents
    const skylight = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 2.65), glassMat);
    skylight.position.set(0, 2.54, 0.68);
    bodyPivot.add(skylight);
    [-1.16, 1.16].forEach((sx) => {
      const goldTrim = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.12, 4.95), chromeMat);
      goldTrim.position.set(sx, 0.96, 0.05);
      bodyPivot.add(goldTrim);
    });
  }

  // Lower rocker cladding, front/rear bumpers & chrome grille
  const rocker = new THREE.Mesh(new THREE.BoxGeometry(bodyHalfW * 2.02, 0.24, rearZ - frontZ - 0.35), claddingMat);
  rocker.position.set(0, 0.54, (frontZ + rearZ) * 0.5);
  bodyPivot.add(rocker);

  const frontBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyHalfW * 2.06, 0.38, 0.46), claddingMat);
  frontBumper.position.set(0, 0.58, frontZ + 0.16);
  bodyPivot.add(frontBumper);
  const rearBumper = new THREE.Mesh(new THREE.BoxGeometry(bodyHalfW * 2.06, 0.32, 0.36), claddingMat);
  rearBumper.position.set(0, 0.54, rearZ + 0.08);
  bodyPivot.add(rearBumper);

  const grille = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.32, 0.08), chromeMat);
  grille.position.set(0, headY, frontZ - 0.06);
  bodyPivot.add(grille);
  const grilleCore = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.1), tireMat);
  grilleCore.position.set(0, headY, frontZ - 0.07);
  bodyPivot.add(grilleCore);

  // Side ambulance decals & bold accent stripes
  const decalLen = isHeavyRig ? 4.4 : 3.8;
  const decalZ = vehicleId === 'ambulance_10w' || vehicleId === 'ambulance_box' ? 0.95 : 0.35;
  const leftDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(decalLen, 1.45),
    new THREE.MeshBasicMaterial({ map: sideTexL, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  leftDecal.position.set(-bodyHalfW - 0.025, 1.42, decalZ);
  leftDecal.rotation.y = -Math.PI / 2;
  bodyPivot.add(leftDecal);

  const rightDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(decalLen, 1.45),
    new THREE.MeshBasicMaterial({ map: sideTexR, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  rightDecal.position.set(bodyHalfW + 0.025, 1.42, decalZ);
  rightDecal.rotation.y = Math.PI / 2;
  bodyPivot.add(rightDecal);

  [-bodyHalfW - 0.02, bodyHalfW + 0.02].forEach((sx) => {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.16, decalLen + 0.3), stripeMat);
    stripe.position.set(sx, 1.06, decalZ);
    bodyPivot.add(stripe);
  });

  if (vehicleId !== 'ambulance_10w') {
    const hoodDecal = new THREE.Mesh(
      new THREE.PlaneGeometry(1.42, 0.38),
      new THREE.MeshBasicMaterial({ map: hoodTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 })
    );
    hoodDecal.rotation.order = 'YXZ';
    hoodDecal.position.set(0, headY + 0.38, frontZ + 0.45);
    hoodDecal.rotation.y = Math.PI;
    hoodDecal.rotation.x = -Math.PI / 2 + 0.38;
    bodyPivot.add(hoodDecal);
  }

  const rearDecal = new THREE.Mesh(
    new THREE.PlaneGeometry(1.86, 1.48),
    new THREE.MeshBasicMaterial({ map: rearTex, transparent: true, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  rearDecal.position.set(0, 1.54, rearZ + 0.06);
  bodyPivot.add(rearDecal);

  // Front Windshield group (hidden cleanly in Driver view)
  const frontGlassGroup = new THREE.Group();
  bodyPivot.add(frontGlassGroup);
  group.userData.frontGlassGroup = frontGlassGroup;

  const windshield = new THREE.Mesh(new THREE.PlaneGeometry(wsW, wsH), glassMat);
  windshield.rotation.order = 'YXZ';
  windshield.position.set(0, windshieldY, windshieldZ);
  windshield.rotation.y = Math.PI;
  windshield.rotation.x = -wsAngle;
  frontGlassGroup.add(windshield);

  // Wing mirrors
  [-1, 1].forEach((side) => {
    const mBody = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.12), claddingMat);
    mBody.position.set(side * (bodyHalfW + 0.22), windshieldY - 0.18, windshieldZ + 0.15);
    bodyPivot.add(mBody);
  });

  // Interior dash & steering wheel
  const dash = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.26, 0.38), claddingMat);
  dash.position.set(0, windshieldY - 0.46, windshieldZ + 0.08);
  bodyPivot.add(dash);

  const steeringWheel = new THREE.Group();
  steeringWheel.position.set(-0.44, windshieldY - 0.25, windshieldZ + 0.32);
  steeringWheel.rotation.x = -0.45;
  steeringWheel.add(new THREE.Mesh(new THREE.TorusGeometry(0.17, 0.026, 8, 20), claddingMat));
  steeringWheel.add(new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.03, 0.03), chromeMat));
  bodyPivot.add(steeringWheel);

  // Crimson Siren Lightbar & Aviation Strobe Halo
  const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.08, 0.34), claddingMat);
  barBase.position.set(0, roofY + 0.06, roofZ);
  bodyPivot.add(barBase);

  const sirenRedMat = new THREE.MeshBasicMaterial({ color: 0x3b0202, toneMapped: false });
  const sirenBlueMat = new THREE.MeshBasicMaterial({ color: 0x3b0202, toneMapped: false });
  const centerBarMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, toneMapped: false });

  const leftBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.28), sirenRedMat);
  leftBar.position.set(-0.46, roofY + 0.19, roofZ);
  bodyPivot.add(leftBar);
  const centerBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.18, 0.28), centerBarMat);
  centerBar.position.set(0, roofY + 0.19, roofZ);
  bodyPivot.add(centerBar);
  const rightBar = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.18, 0.28), sirenBlueMat);
  rightBar.position.set(0.46, roofY + 0.19, roofZ);
  bodyPivot.add(rightBar);

  const beaconDome = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.65),
    sirenRedMat
  );
  beaconDome.position.set(0, roofY + 0.36, roofZ);
  bodyPivot.add(beaconDome);

  const redHaloCanvas = document.createElement('canvas');
  redHaloCanvas.width = 128;
  redHaloCanvas.height = 128;
  const rhCtx = redHaloCanvas.getContext('2d')!;
  const rhGrad = rhCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  rhGrad.addColorStop(0.0, 'rgba(255, 0, 0, 1.0)');
  rhGrad.addColorStop(0.35, 'rgba(220, 0, 0, 0.68)');
  rhGrad.addColorStop(1.0, 'rgba(160, 0, 0, 0.0)');
  rhCtx.fillStyle = rhGrad;
  rhCtx.fillRect(0, 0, 128, 128);
  const redHaloTex = new THREE.CanvasTexture(redHaloCanvas);
  redHaloTex.colorSpace = THREE.SRGBColorSpace;

  const sirenBeaconHaloMat = new THREE.MeshBasicMaterial({
    map: redHaloTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const sirenBeaconHaloMesh = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 4.4), sirenBeaconHaloMat);
  sirenBeaconHaloMesh.position.set(0, roofY + 0.44, roofZ);
  bodyPivot.add(sirenBeaconHaloMesh);

  const spotCanvas = document.createElement('canvas');
  spotCanvas.width = 256;
  spotCanvas.height = 256;
  const spCtx = spotCanvas.getContext('2d')!;
  const spGrad = spCtx.createRadialGradient(128, 138, 10, 128, 128, 122);
  spGrad.addColorStop(0.0, 'rgba(255, 0, 0, 0.92)');
  spGrad.addColorStop(0.35, 'rgba(215, 0, 0, 0.62)');
  spGrad.addColorStop(1.0, 'rgba(120, 0, 0, 0.0)');
  spCtx.fillStyle = spGrad;
  spCtx.fillRect(0, 0, 256, 256);
  const redSpotTex = new THREE.CanvasTexture(spotCanvas);
  redSpotTex.colorSpace = THREE.SRGBColorSpace;

  const sirenSpotPoolMat = new THREE.MeshBasicMaterial({
    map: redSpotTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    toneMapped: false,
  });
  const redSpotPool = new THREE.Mesh(new THREE.PlaneGeometry(24, 28), sirenSpotPoolMat);
  redSpotPool.rotation.x = -Math.PI / 2;
  redSpotPool.position.set(0, 0.072, -2.5);
  group.add(redSpotPool);

  const sirenLightRed = new THREE.PointLight(0xff0000, 0, 38, 1.15);
  sirenLightRed.position.set(0, roofY + 0.85, roofZ);
  bodyPivot.add(sirenLightRed);
  const sirenLightBlue = new THREE.PointLight(0xdd0000, 0, 32, 1.2);
  sirenLightBlue.position.set(0, roofY + 0.65, rearZ - 0.3);
  bodyPivot.add(sirenLightBlue);

  const rearBar = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.14, 0.16), sirenRedMat);
  rearBar.position.set(0, roofY + 0.05, rearZ - 0.25);
  bodyPivot.add(rearBar);

  // Headlights, Taillights, Blinkers & DRLs
  const headlightMat = new THREE.MeshStandardMaterial({
    color: 0xfefce8,
    emissive: 0xfef08a,
    emissiveIntensity: 1.25,
    roughness: 0.18,
  });
  const brakeLightMat = new THREE.MeshStandardMaterial({
    color: 0xb91c1c,
    emissive: 0xef4444,
    emissiveIntensity: 0.45,
    roughness: 0.25,
  });
  const reverseLightMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0xffffff,
    emissiveIntensity: 0.0,
    roughness: 0.25,
  });
  const leftBlinkMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });
  const rightBlinkMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xf59e0b,
    emissiveIntensity: 0.0,
    roughness: 0.2,
  });

  const drlMat = new THREE.MeshBasicMaterial({ color: 0xe0f2fe, toneMapped: false });
  [-0.78, 0.78].forEach((hx) => {
    const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.06), headlightMat);
    bulb.position.set(hx, headY, frontZ - 0.07);
    bodyPivot.add(bulb);
    const drl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.03, 0.04), drlMat);
    drl.position.set(hx, headY - 0.1, frontZ - 0.09);
    bodyPivot.add(drl);
  });

  const flBlink = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), leftBlinkMat);
  flBlink.position.set(-0.92, headY - 0.04, frontZ - 0.06);
  bodyPivot.add(flBlink);
  const frBlink = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.06), rightBlinkMat);
  frBlink.position.set(0.92, headY - 0.04, frontZ - 0.06);
  bodyPivot.add(frBlink);

  [-bodyHalfW + 0.04, bodyHalfW - 0.04].forEach((rx) => {
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.62, 0.1), brakeLightMat);
    tail.position.set(rx, 1.05, rearZ + 0.05);
    bodyPivot.add(tail);
  });
  [-bodyHalfW + 0.12, bodyHalfW - 0.12].forEach((rx) => {
    const rv = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.14, 0.06), reverseLightMat);
    rv.position.set(rx, 0.82, rearZ + 0.09);
    bodyPivot.add(rv);
  });
  const rlBlink = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.08), leftBlinkMat);
  rlBlink.position.set(-bodyHalfW + 0.04, 1.24, rearZ + 0.07);
  bodyPivot.add(rlBlink);
  const rrBlink = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.08), rightBlinkMat);
  rrBlink.position.set(bodyHalfW - 0.04, 1.24, rearZ + 0.07);
  bodyPivot.add(rrBlink);

  // Wheels (supports 4-wheel, 6x6 triple-axle, and 8-wheel heavy truck configurations!)
  const wheelR = vehicleId === 'ambulance_pickup' || vehicleId === 'ambulance_6x6' ? 0.5 : 0.43;
  const wheelTrackX = bodyHalfW - 0.02;
  const axleZList: Array<{ z: number; front: boolean }> =
    vehicleId === 'ambulance_6x6'
      ? [
          { z: -1.88, front: true },
          { z: 0.72, front: false },
          { z: 1.94, front: false },
        ]
      : vehicleId === 'ambulance_10w'
      ? [
          { z: -1.96, front: true },
          { z: -0.35, front: false },
          { z: 1.15, front: false },
          { z: 2.38, front: false },
        ]
      : [
          { z: -1.68, front: true },
          { z: 1.56, front: false },
        ];

  const wheelsSpin: THREE.Object3D[] = [];
  const frontSteerPivots: THREE.Object3D[] = [];
  const tireGeo = new THREE.CylinderGeometry(wheelR, wheelR, 0.3, 20);
  tireGeo.rotateZ(Math.PI / 2);
  const rimRingGeo = new THREE.CylinderGeometry(wheelR * 0.64, wheelR * 0.64, 0.31, 16);
  rimRingGeo.rotateZ(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.33, 0.055, wheelR * 1.04);

  for (const ax of axleZList) {
    for (const side of [-1, 1]) {
      const steerPivot = new THREE.Group();
      steerPivot.position.set(side * wheelTrackX, wheelR, ax.z);
      const spinPivot = new THREE.Group();
      const tire = new THREE.Mesh(tireGeo, tireMat);
      tire.castShadow = true;
      spinPivot.add(tire);
      spinPivot.add(new THREE.Mesh(rimRingGeo, claddingMat));
      for (let s = 0; s < 3; s++) {
        const sp = new THREE.Mesh(spokeGeo, rimMat);
        sp.rotation.x = (s * Math.PI) / 3;
        spinPivot.add(sp);
      }
      steerPivot.add(spinPivot);
      group.add(steerPivot);
      wheelsSpin.push(spinPivot);
      if (ax.front) frontSteerPivots.push(steerPivot);
    }
  }

  // Headlight Spot & Ground Pool
  const headlightBeams = new THREE.Group();
  const hlPoolCanvas = document.createElement('canvas');
  hlPoolCanvas.width = 256;
  hlPoolCanvas.height = 256;
  const hCtx = hlPoolCanvas.getContext('2d')!;
  const hGrad = hCtx.createRadialGradient(128, 178, 8, 128, 130, 122);
  hGrad.addColorStop(0.0, 'rgba(255, 248, 220, 0.92)');
  hGrad.addColorStop(0.28, 'rgba(255, 244, 198, 0.56)');
  hGrad.addColorStop(1.0, 'rgba(255, 236, 170, 0.0)');
  hCtx.fillStyle = hGrad;
  hCtx.fillRect(0, 0, 256, 256);
  const hlPoolTex = new THREE.CanvasTexture(hlPoolCanvas);
  hlPoolTex.colorSpace = THREE.SRGBColorSpace;
  const beamMat = new THREE.MeshBasicMaterial({
    map: hlPoolTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const roadPool = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 24.0), beamMat);
  roadPool.rotation.x = -Math.PI / 2;
  roadPool.position.set(0, 0.055, -13.2);
  headlightBeams.add(roadPool);

  const headSpot = new THREE.SpotLight(0xfff4d6, 0, 42, 0.56, 0.94, 1.05);
  headSpot.position.set(0, 1.08, frontZ);
  headSpot.target.position.set(0, 0.05, -20.0);
  headlightBeams.add(headSpot);
  headlightBeams.add(headSpot.target);

  const headFill = new THREE.PointLight(0xfff2cc, 0, 16, 1.6);
  headFill.position.set(0, 1.15, frontZ - 2.6);
  headlightBeams.add(headFill);

  headlightBeams.userData.beamMat = beamMat;
  headlightBeams.userData.headSpot = headSpot;
  headlightBeams.userData.headFill = headFill;
  headlightBeams.visible = false;
  group.add(headlightBeams);

  // Rear diegetic LED fuel bar
  const fuelHousing = new THREE.Mesh(
    new THREE.BoxGeometry(1.52, 0.2, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x0b1220, roughness: 0.45, metalness: 0.6 })
  );
  fuelHousing.position.set(0, Math.min(2.45, roofY - 0.14), rearZ + 0.06);
  bodyPivot.add(fuelHousing);
  const fuelBarMat = new THREE.MeshBasicMaterial({ color: 0x10b981, toneMapped: false });
  const fuelBarFill = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.11, 0.06), fuelBarMat);
  fuelBarFill.position.set(0, Math.min(2.45, roofY - 0.14), rearZ + 0.09);
  bodyPivot.add(fuelBarFill);

  return {
    group,
    bodyPivot,
    paintMaterials: [paintMat],
    stripeMaterials: [stripeMat],
    wheelsSpin,
    frontSteerPivots,
    steeringWheel,
    sirenRedMat,
    sirenBlueMat,
    sirenLightRed,
    sirenLightBlue,
    sirenSpotPoolMat,
    sirenBeaconHaloMat,
    sirenBeaconHaloMesh,
    leftBlinkMat,
    rightBlinkMat,
    brakeLightMat,
    reverseLightMat,
    headlightMat,
    headlightBeams,
    fuelBarFill,
    fuelBarMat,
  };
}

export function createAmbulanceByType(
  vehicleId: VehicleId,
  bodyColorHex: string,
  accentHex: string,
  shadowTex: THREE.CanvasTexture
): AmbulanceRig {
  if (vehicleId === 'ambulance_4w') {
    return createAmbulance4W(bodyColorHex, accentHex, shadowTex);
  }
  return createVariantAmbulance(vehicleId, bodyColorHex, accentHex, shadowTex);
}

// Shared soft radial texture for traffic headlight ground pools at night (zero hard edges)
let _sharedTrafficHeadPoolTex: THREE.CanvasTexture | null = null;
function getTrafficHeadPoolTex(): THREE.CanvasTexture {
  if (_sharedTrafficHeadPoolTex) return _sharedTrafficHeadPoolTex;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 92, 4, 64, 66, 60);
  grad.addColorStop(0.0, 'rgba(255, 246, 208, 0.9)');
  grad.addColorStop(0.35, 'rgba(255, 238, 175, 0.42)');
  grad.addColorStop(0.7, 'rgba(255, 230, 150, 0.1)');
  grad.addColorStop(1.0, 'rgba(255, 230, 150, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
  _sharedTrafficHeadPoolTex = new THREE.CanvasTexture(c);
  _sharedTrafficHeadPoolTex.colorSpace = THREE.SRGBColorSpace;
  return _sharedTrafficHeadPoolTex;
}

// Shared procedural alloy wheel rim face texture (replaces 14 meshes per wheel with 1 crisp disc)
let _sharedAlloyRimTex: THREE.CanvasTexture | null = null;
function getAlloyRimTex(): THREE.CanvasTexture {
  if (_sharedAlloyRimTex) return _sharedAlloyRimTex;
  const s = 128;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d')!;
  const cx = s / 2;
  const cy = s / 2;

  // Dark inner wheel barrel & brake disc background
  ctx.fillStyle = '#11151d';
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.49, 0, Math.PI * 2);
  ctx.fill();

  // Metallic slotted brake rotor
  const rotorGrad = ctx.createRadialGradient(cx, cy, s * 0.14, cx, cy, s * 0.38);
  rotorGrad.addColorStop(0, '#475569');
  rotorGrad.addColorStop(0.65, '#94a3b8');
  rotorGrad.addColorStop(1, '#334155');
  ctx.fillStyle = rotorGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.37, 0, Math.PI * 2);
  ctx.fill();

  // Dark 5-spoke inner barrel cutouts (high contrast while spinning!)
  ctx.fillStyle = '#05080f';
  const spokes = 5;
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.moveTo(s * 0.15, -s * 0.055);
    ctx.lineTo(s * 0.42, -s * 0.14);
    ctx.lineTo(s * 0.42, s * 0.14);
    ctx.lineTo(s * 0.15, s * 0.055);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Polished alloy outer lip ring
  ctx.strokeStyle = '#f8fafc';
  ctx.lineWidth = s * 0.095;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.45, 0, Math.PI * 2);
  ctx.stroke();

  // Crisp bright metallic 5-spokes
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2 + Math.PI / spokes;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(a);
    const spGrad = ctx.createLinearGradient(0, -6, 0, 6);
    spGrad.addColorStop(0, '#ffffff');
    spGrad.addColorStop(0.5, '#e2e8f0');
    spGrad.addColorStop(1, '#64748b');
    ctx.fillStyle = spGrad;
    ctx.fillRect(s * 0.06, -s * 0.044, s * 0.38, s * 0.088);
    ctx.restore();
  }

  // Center alloy hub cap & 5 chrome lug nuts
  ctx.fillStyle = '#e2e8f0';
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.135, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1e293b';
  for (let i = 0; i < spokes; i++) {
    const a = (i / spokes) * Math.PI * 2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * s * 0.082, cy + Math.sin(a) * s * 0.082, s * 0.022, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.045, 0, Math.PI * 2);
  ctx.fill();

  _sharedAlloyRimTex = new THREE.CanvasTexture(c);
  _sharedAlloyRimTex.colorSpace = THREE.SRGBColorSpace;
  return _sharedAlloyRimTex;
}

export interface SharedTrafficMaterials {
  glassMat: THREE.MeshStandardMaterial;
  darkMat: THREE.MeshStandardMaterial;
  tireMat: THREE.MeshStandardMaterial;
  rimMat: THREE.MeshStandardMaterial;
  chromeMat: THREE.MeshStandardMaterial;
  headMat: THREE.MeshStandardMaterial;
  tailNormalMat: THREE.MeshStandardMaterial;
  tailBrakeMat: THREE.MeshStandardMaterial;
  amberMat: THREE.MeshStandardMaterial;
  plateMat: THREE.MeshStandardMaterial;
  skirtMat: THREE.MeshStandardMaterial;
  acMat: THREE.MeshStandardMaterial;
  cargoMat: THREE.MeshStandardMaterial;
  railMat: THREE.MeshStandardMaterial;
  redReflectMat: THREE.MeshStandardMaterial;
  whiteReflectMat: THREE.MeshStandardMaterial;
  whiteRoofMat: THREE.MeshStandardMaterial;
  taxiSignMat: THREE.MeshStandardMaterial;
  jacketMat: THREE.MeshStandardMaterial;
  pantsMat: THREE.MeshStandardMaterial;
  helmetMat: THREE.MeshStandardMaterial;
  policeRedMat: THREE.MeshBasicMaterial;
  policeBlueMat: THREE.MeshBasicMaterial;
  policeWhiteMat: THREE.MeshBasicMaterial;
  headPoolMat: THREE.MeshBasicMaterial;
  bodyMats: Map<string, THREE.MeshStandardMaterial>;
  shadowMats: Map<number, THREE.MeshBasicMaterial>;
  destMat: THREE.MeshStandardMaterial | null;
  policeDecalMat: THREE.MeshBasicMaterial | null;
  taxiTopperMat: THREE.MeshBasicMaterial | null;
}

interface TrafficWheelSpec {
  x: number;
  y: number;
  z: number;
  radius: number;
  width: number;
  hubColor?: string;
}

interface SharedWheelGeoPair {
  tireGeo: THREE.BufferGeometry;
  rimsGeo: THREE.BufferGeometry;
  spokeGeo: THREE.BufferGeometry;
}

let _sharedTrafficMats: SharedTrafficMaterials | null = null;
const _trafficWheelGeoCache = new Map<string, SharedWheelGeoPair>();
const _trafficProtoCache = new Map<
  string,
  {
    parts: Array<{ geometry: THREE.BufferGeometry; material: THREE.Material; tag?: 'tail' | 'headPool' }>;
    wheels: TrafficWheelSpec[];
  }
>();

export function getSharedTrafficMaterials(): SharedTrafficMaterials {
  if (_sharedTrafficMats) return _sharedTrafficMats;
  _sharedTrafficMats = {
    glassMat: new THREE.MeshStandardMaterial({
      color: 0x070e1a,
      roughness: 0.08,
      metalness: 0.38,
    }),
    darkMat: new THREE.MeshStandardMaterial({
      color: 0x11151d,
      roughness: 0.82,
      metalness: 0.12,
    }),
    tireMat: new THREE.MeshStandardMaterial({
      color: 0x14171c,
      roughness: 0.92,
      metalness: 0.04,
    }),
    rimMat: new THREE.MeshStandardMaterial({
      map: getAlloyRimTex(),
      roughness: 0.24,
      metalness: 0.35,
    }),
    chromeMat: new THREE.MeshStandardMaterial({
      color: 0xdce4ee,
      roughness: 0.2,
      metalness: 0.88,
    }),
    headMat: new THREE.MeshStandardMaterial({
      color: 0xfefce8,
      emissive: 0xfef08a,
      emissiveIntensity: 1.4,
      roughness: 0.12,
    }),
    tailNormalMat: new THREE.MeshStandardMaterial({
      color: 0xdc2626,
      emissive: 0xef4444,
      emissiveIntensity: 0.85,
      roughness: 0.18,
    }),
    tailBrakeMat: new THREE.MeshStandardMaterial({
      color: 0xff2222,
      emissive: 0xff1111,
      emissiveIntensity: 4.5,
      roughness: 0.15,
    }),
    amberMat: new THREE.MeshStandardMaterial({
      color: 0xf59e0b,
      emissive: 0xf59e0b,
      emissiveIntensity: 0.75,
      roughness: 0.25,
    }),
    plateMat: new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.5 }),
    skirtMat: new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.48, metalness: 0.18 }),
    acMat: new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.52, metalness: 0.15 }),
    cargoMat: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.48, metalness: 0.25 }),
    railMat: new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.38, metalness: 0.72 }),
    redReflectMat: new THREE.MeshStandardMaterial({ color: 0xdc2626, emissive: 0x991b1b, emissiveIntensity: 0.45 }),
    whiteReflectMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.3 }),
    whiteRoofMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.26, metalness: 0.2 }),
    taxiSignMat: new THREE.MeshStandardMaterial({ color: 0xfef08a, emissive: 0xfacc15, emissiveIntensity: 0.75 }),
    jacketMat: new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.75 }),
    pantsMat: new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 }),
    helmetMat: new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.2, metalness: 0.28 }),
    policeRedMat: new THREE.MeshBasicMaterial({ color: 0xff0022, toneMapped: false }),
    policeBlueMat: new THREE.MeshBasicMaterial({ color: 0x0066ff, toneMapped: false }),
    policeWhiteMat: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
    headPoolMat: new THREE.MeshBasicMaterial({
      map: getTrafficHeadPoolTex(),
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    }),
    bodyMats: new Map(),
    shadowMats: new Map(),
    destMat: null,
    policeDecalMat: null,
    taxiTopperMat: null,
  };
  return _sharedTrafficMats;
}

function getSharedTaxiTopperMat(): THREE.MeshBasicMaterial {
  const mats = getSharedTrafficMaterials();
  if (mats.taxiTopperMat) return mats.taxiTopperMat;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 48;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(0, 0, 128, 48);
  ctx.strokeStyle = '#0f172a';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, 122, 42);
  ctx.fillStyle = '#0f172a';
  ctx.font = 'bold 28px sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('TAXI', 64, 25);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  mats.taxiTopperMat = new THREE.MeshBasicMaterial({ map: tex });
  return mats.taxiTopperMat;
}

export function clearTrafficPrototypeCache(): void {
  _trafficProtoCache.forEach((proto) => {
    proto.parts.forEach((p) => p.geometry.dispose());
  });
  _trafficProtoCache.clear();
  _trafficWheelGeoCache.forEach((w) => {
    w.tireGeo.dispose();
    w.rimsGeo.dispose();
    w.spokeGeo.dispose();
  });
  _trafficWheelGeoCache.clear();
  _sharedTrafficMats = null;
  _sharedAlloyRimTex = null;
  _sharedTrafficHeadPoolTex = null;
}

function getSharedWheelGeometries(radius: number, width: number): SharedWheelGeoPair {
  const key = `${radius.toFixed(3)}_${width.toFixed(3)}`;
  const cached = _trafficWheelGeoCache.get(key);
  if (cached) return cached;

  const tireGeo = new THREE.CylinderGeometry(radius, radius, width, 14);
  tireGeo.rotateZ(Math.PI / 2);

  const rimL = new THREE.CircleGeometry(radius * 0.72, 14);
  rimL.rotateY(-Math.PI / 2);
  rimL.translate(-width / 2 - 0.008, 0, 0);

  const rimR = new THREE.CircleGeometry(radius * 0.72, 14);
  rimR.rotateY(Math.PI / 2);
  rimR.translate(width / 2 + 0.008, 0, 0);

  const rimsGeo = mergeGeometries([rimL, rimR], false) ?? rimL.clone();
  rimL.dispose();
  rimR.dispose();

  const spokeParts: THREE.BufferGeometry[] = [];
  for (let s = 0; s < 3; s++) {
    const bar = new THREE.BoxGeometry(width + 0.028, radius * 0.14, radius * 1.32);
    bar.rotateX((s * Math.PI) / 3);
    spokeParts.push(bar);
  }
  const hub = new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width + 0.04, 10);
  hub.rotateZ(Math.PI / 2);
  spokeParts.push(hub);
  const spokeGeo = mergeGeometries(spokeParts, false) ?? hub.clone();
  spokeParts.forEach((p) => p.dispose());

  const entry: SharedWheelGeoPair = { tireGeo, rimsGeo, spokeGeo };
  _trafficWheelGeoCache.set(key, entry);
  return entry;
}

function getTrafficBodyMat(colorHex: string): THREE.MeshStandardMaterial {
  const mats = getSharedTrafficMaterials();
  let m = mats.bodyMats.get(colorHex);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({
      color: new THREE.Color(colorHex),
      roughness: 0.24,
      metalness: 0.18,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12,
    });
    mats.bodyMats.set(colorHex, m);
  }
  return m;
}

function getShadowMat(shadowTex: THREE.CanvasTexture, opacity: number): THREE.MeshBasicMaterial {
  const mats = getSharedTrafficMaterials();
  const key = Math.round(opacity * 100);
  let m = mats.shadowMats.get(key);
  if (!m) {
    m = new THREE.MeshBasicMaterial({
      map: shadowTex,
      transparent: true,
      depthWrite: false,
      opacity,
    });
    mats.shadowMats.set(key, m);
  }
  return m;
}

function bakeTrafficPrototype(
  group: THREE.Group,
  mats: SharedTrafficMaterials,
  wheels: TrafficWheelSpec[]
): {
  parts: Array<{ geometry: THREE.BufferGeometry; material: THREE.Material; tag?: 'tail' | 'headPool' }>;
  wheels: TrafficWheelSpec[];
} {
  group.updateMatrixWorld(true);

  const buckets = new Map<
    THREE.Material,
    { geos: THREE.BufferGeometry[]; tag?: 'tail' | 'headPool' }
  >();

  group.traverse((obj) => {
    if (!(obj as THREE.Mesh).isMesh) return;
    const mesh = obj as THREE.Mesh;
    const mat = mesh.material as THREE.Material;
    let bucket = buckets.get(mat);
    if (!bucket) {
      const tag: 'tail' | 'headPool' | undefined =
        mat === mats.tailNormalMat ? 'tail' : mat === mats.headPoolMat ? 'headPool' : undefined;
      bucket = { geos: [], tag };
      buckets.set(mat, bucket);
    }
    const raw = mesh.geometry;
    const g = raw.index ? raw.toNonIndexed() : raw.clone();
    g.applyMatrix4(mesh.matrixWorld);
    if (!g.attributes.normal) {
      g.computeVertexNormals();
    }
    bucket.geos.push(g);
  });

  const parts: Array<{ geometry: THREE.BufferGeometry; material: THREE.Material; tag?: 'tail' | 'headPool' }> = [];

  buckets.forEach((bucket, mat) => {
    const { geos, tag } = bucket;
    if (geos.length === 0) return;

    if (geos.length === 1) {
      parts.push({ geometry: geos[0], material: mat, tag });
      return;
    }

    // Only retain uv attribute if EVERY geometry in this material batch has it
    const allHaveUv = geos.every((g) => Boolean(g.attributes.uv));
    const normalized = geos.map((g) => {
      for (const attrName of Object.keys(g.attributes)) {
        if (attrName === 'position' || attrName === 'normal') continue;
        if (attrName === 'uv' && allHaveUv) continue;
        g.deleteAttribute(attrName);
      }
      return g;
    });

    const merged = mergeGeometries(normalized, false);
    normalized.forEach((g) => g.dispose());
    if (merged) {
      merged.computeBoundingSphere();
      parts.push({ geometry: merged, material: mat, tag });
    }
  });

  // Dispose unmerged source geometries immediately (we keep shared materials)
  group.traverse((obj) => {
    if ((obj as THREE.Mesh).isMesh) {
      (obj as THREE.Mesh).geometry.dispose();
    }
  });

  return { parts, wheels };
}

export function createTrafficVehicle(
  kind: 'car' | 'bus' | 'truck' | 'bike' | 'police' | 'taxi' | 'hydra' | 'farana',
  colorHex: string,
  shadowTex: THREE.CanvasTexture,
  busDestSign?: THREE.CanvasTexture,
  policeSideDecal?: THREE.CanvasTexture
): THREE.Group {
  const mats = getSharedTrafficMaterials();
  const isPolice = kind === 'police';
  const isTaxi = kind === 'taxi';
  const effectiveColor = isPolice ? '#0f172a' : isTaxi ? '#facc15' : colorHex;
  const cacheKey = `${kind}:${effectiveColor}`;

  let proto = _trafficProtoCache.get(cacheKey);
  if (!proto) {
    const src = new THREE.Group();
    const wheels: TrafficWheelSpec[] = [];
    const bodyMat = getTrafficBodyMat(effectiveColor);
    const { glassMat, darkMat, chromeMat, headMat, amberMat, plateMat } = mats;
    const tailMat = mats.tailNormalMat;

    if (kind === 'car' || kind === 'police' || kind === 'taxi') {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(2.6, 5.2),
        getShadowMat(shadowTex, 0.55)
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.03;
      src.add(sh);

      // Sculpted aerodynamic sedan profile (-X maps to front -Z after rotateY(-PI/2))
      const profile = new THREE.Shape();
      profile.moveTo(-2.12, 0.28);
      profile.lineTo(-2.06, 0.62);
      profile.quadraticCurveTo(-1.95, 0.78, -1.62, 0.84);
      profile.lineTo(-0.98, 0.92);
      profile.lineTo(-0.42, 1.38);
      profile.quadraticCurveTo(0.18, 1.48, 0.78, 1.38);
      profile.lineTo(1.38, 0.96);
      profile.lineTo(1.94, 0.92);
      profile.quadraticCurveTo(2.12, 0.84, 2.12, 0.64);
      profile.lineTo(2.08, 0.3);
      profile.closePath();

      const bodyDepth = 1.66;
      const bodyGeo = new THREE.ExtrudeGeometry(profile, {
        depth: bodyDepth,
        bevelEnabled: true,
        bevelThickness: 0.1,
        bevelSize: 0.05,
        bevelSegments: 1,
      });
      bodyGeo.translate(0, 0, -bodyDepth / 2);
      bodyGeo.rotateY(-Math.PI / 2);
      src.add(new THREE.Mesh(bodyGeo, bodyMat));

      // Dark lower skirts & bumpers
      const lowerSkirt = new THREE.Mesh(new THREE.BoxGeometry(1.86, 0.18, 4.18), darkMat);
      lowerSkirt.position.set(0, 0.3, 0);
      src.add(lowerSkirt);
      const frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(1.9, 0.16, 0.28), darkMat);
      frontSplitter.position.set(0, 0.36, -2.06);
      src.add(frontSplitter);
      const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.2, 0.24), darkMat);
      rearDiffuser.position.set(0, 0.38, 2.06);
      src.add(rearDiffuser);

      // Front radiator grille + chrome slat & badge
      const grille = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.24, 0.06), darkMat);
      grille.position.set(0, 0.56, -2.14);
      src.add(grille);
      const grilleBar = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.04, 0.08), chromeMat);
      grilleBar.position.set(0, 0.59, -2.145);
      src.add(grilleBar);
      const badge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.11, 0.085), chromeMat);
      badge.position.set(0, 0.59, -2.15);
      src.add(badge);

      // Raked front windshield & rear glass
      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.62, 0.06), glassMat);
      ws.position.set(0, 1.15, -0.71);
      ws.rotation.x = -0.84;
      src.add(ws);
      const rw = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.62, 0.06), glassMat);
      rw.position.set(0, 1.17, 1.09);
      rw.rotation.x = 0.88;
      src.add(rw);

      // Recessed side greenhouse glass band + B-pillar
      const sideWinShape = new THREE.Shape();
      sideWinShape.moveTo(-0.84, 0.94);
      sideWinShape.lineTo(-0.36, 1.33);
      sideWinShape.quadraticCurveTo(0.18, 1.4, 0.68, 1.32);
      sideWinShape.lineTo(1.22, 0.96);
      sideWinShape.closePath();
      const winGeo = new THREE.ExtrudeGeometry(sideWinShape, { depth: 1.92, bevelEnabled: false });
      winGeo.translate(0, 0, -0.96);
      winGeo.rotateY(-Math.PI / 2);
      src.add(new THREE.Mesh(winGeo, glassMat));

      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(1.94, 0.42, 0.11), darkMat);
      bPillar.position.set(0, 1.15, 0.14);
      src.add(bPillar);

      // Wing mirrors & chrome door handles
      [-0.99, 0.99].forEach((sx) => {
        const mStem = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.08, 0.08), darkMat);
        mStem.position.set(sx * 0.94, 0.96, -0.62);
        src.add(mStem);
        const mCap = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.13, 0.15), bodyMat);
        mCap.position.set(sx * 1.01, 0.99, -0.6);
        src.add(mCap);

        [-0.12, 0.66].forEach((hz) => {
          const handle = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.16), chromeMat);
          handle.position.set(sx * 0.96, 0.84, hz);
          src.add(handle);
        });
      });

      const lowerIntake = new THREE.Mesh(new THREE.BoxGeometry(1.12, 0.11, 0.06), darkMat);
      lowerIntake.position.set(0, 0.4, -2.14);
      src.add(lowerIntake);

      // Swept LED headlights inside dark projector bezels + amber corners
      [-0.66, 0.66].forEach((x) => {
        const hBezel = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.17, 0.06), darkMat);
        hBezel.position.set(x, 0.64, -2.11);
        src.add(hBezel);
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.1, 0.075), headMat);
        hl.position.set(x, 0.64, -2.125);
        src.add(hl);
        const amb = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.08), amberMat);
        amb.position.set(x + Math.sign(x) * 0.2, 0.64, -2.115);
        src.add(amb);
        const ex = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 6), chromeMat);
        ex.rotation.x = Math.PI / 2;
        ex.position.set(x * 0.78, 0.3, 2.16);
        src.add(ex);
      });

      // Full-width modern LED taillight bar inside dark smoked housing
      const tailHousing = new THREE.Mesh(new THREE.BoxGeometry(1.78, 0.18, 0.06), darkMat);
      tailHousing.position.set(0, 0.76, 2.13);
      src.add(tailHousing);
      const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.075, 0.075), tailMat);
      tailBar.position.set(0, 0.76, 2.145);
      src.add(tailBar);
      [-0.68, 0.68].forEach((x) => {
        const tPod = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.13, 0.08), tailMat);
        tPod.position.set(x, 0.76, 2.145);
        src.add(tPod);
      });

      // License plates
      const pf = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.04), plateMat);
      pf.position.set(0, 0.4, -2.17);
      src.add(pf);
      const pr = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.04), plateMat);
      pr.position.set(0, 0.52, 2.17);
      src.add(pr);

      // Sunroof + shark-fin antenna + chrome beltline trim + lip spoiler
      const sunroof = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.05, 1.05), glassMat);
      sunroof.position.set(0, 1.47, 0.08);
      src.add(sunroof);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.11, 0.22), bodyMat);
      fin.position.set(0, 1.48, 0.68);
      src.add(fin);
      [-0.96, 0.96].forEach((sx) => {
        const belt = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.04, 2.08), chromeMat);
        belt.position.set(sx, 0.95, 0.18);
        src.add(belt);
      });
      const spoiler = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.06, 0.18), darkMat);
      spoiler.position.set(0, 0.98, 1.98);
      src.add(spoiler);

      // 4 spinning alloy wheels
      [[-0.9, -1.28], [0.9, -1.28], [-0.9, 1.28], [0.9, 1.28]].forEach(([x, z]) => {
        wheels.push({ x, y: 0.35, z, radius: 0.35, width: 0.25 });
      });

      if (isTaxi) {
        const topper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.22, 0.28), getSharedTaxiTopperMat());
        topper.position.set(0, 1.56, 0.08);
        src.add(topper);
        const sideStripe = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.12, 2.5), darkMat);
        sideStripe.position.set(0, 0.72, 0);
        src.add(sideStripe);
      }

      if (isPolice) {
        const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.42, 0.14), darkMat);
        pushBar.position.set(0, 0.54, -2.26);
        src.add(pushBar);
        [-0.42, 0.42].forEach((px) => {
          const upright = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 0.18), darkMat);
          upright.position.set(px, 0.56, -2.2);
          src.add(upright);
        });

        const whiteRoof = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.05, 1.56), mats.whiteRoofMat);
        whiteRoof.position.set(0, 1.485, 0.12);
        src.add(whiteRoof);

        if (policeSideDecal) {
          if (!mats.policeDecalMat) {
            mats.policeDecalMat = new THREE.MeshBasicMaterial({
              map: policeSideDecal,
              polygonOffset: true,
              polygonOffsetFactor: -1,
            });
          }
          const pLeft = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 0.48), mats.policeDecalMat);
          pLeft.position.set(-0.965, 0.68, 0.14);
          pLeft.rotation.y = -Math.PI / 2;
          src.add(pLeft);
          const pRight = new THREE.Mesh(new THREE.PlaneGeometry(1.98, 0.48), mats.policeDecalMat);
          pRight.position.set(0.965, 0.68, 0.14);
          pRight.rotation.y = Math.PI / 2;
          src.add(pRight);
        }

        const barMount = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.08, 0.28), darkMat);
        barMount.position.set(0, 1.54, 0.04);
        src.add(barMount);

        const redPod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.24), mats.policeRedMat);
        redPod.position.set(-0.38, 1.62, 0.04);
        src.add(redPod);
        const midPod = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.24), mats.policeWhiteMat);
        midPod.position.set(0, 1.62, 0.04);
        src.add(midPod);
        const bluePod = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.14, 0.24), mats.policeBlueMat);
        bluePod.position.set(0.38, 1.62, 0.04);
        src.add(bluePod);

        const ant = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.85, 5), chromeMat);
        ant.position.set(0.58, 1.32, 1.82);
        src.add(ant);
      } else if (colorHex === '#f59e0b' || colorHex === '#d97706') {
        const taxiSign = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.18, 0.28), mats.taxiSignMat);
        taxiSign.position.set(0, 1.56, 0.08);
        src.add(taxiSign);
      } else if (
        colorHex === '#10b981' ||
        colorHex === '#475569' ||
        colorHex === '#0ea5e9' ||
        colorHex === '#047857' ||
        colorHex === '#334155' ||
        colorHex === '#0369a1'
      ) {
        [-0.64, 0.64].forEach((rx) => {
          const rail = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.06, 1.52), chromeMat);
          rail.position.set(rx, 1.51, 0.14);
          src.add(rail);
        });
      }
    } else if (kind === 'bus') {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.3, 9.8),
        getShadowMat(shadowTex, 0.58)
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.03;
      src.add(sh);

      const busProf = new THREE.Shape();
      busProf.moveTo(-4.35, 0.42);
      busProf.lineTo(-4.42, 2.65);
      busProf.quadraticCurveTo(-4.38, 2.98, -3.95, 3.0);
      busProf.lineTo(4.05, 3.0);
      busProf.quadraticCurveTo(4.38, 2.95, 4.38, 2.62);
      busProf.lineTo(4.38, 0.42);
      busProf.closePath();

      const busDepth = 2.28;
      const hullGeo = new THREE.ExtrudeGeometry(busProf, {
        depth: busDepth,
        bevelEnabled: true,
        bevelThickness: 0.08,
        bevelSize: 0.04,
        bevelSegments: 1,
      });
      hullGeo.translate(0, 0, -busDepth / 2);
      hullGeo.rotateY(-Math.PI / 2);
      src.add(new THREE.Mesh(hullGeo, bodyMat));

      const skirt = new THREE.Mesh(new THREE.BoxGeometry(2.5, 0.62, 8.76), mats.skirtMat);
      skirt.position.set(0, 0.78, 0);
      src.add(skirt);
      const trimStripe = new THREE.Mesh(new THREE.BoxGeometry(2.52, 0.14, 8.78), darkMat);
      trimStripe.position.set(0, 1.12, 0);
      src.add(trimStripe);

      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.12, 7.9), glassMat);
      sideGlass.position.set(0, 2.02, 0.08);
      src.add(sideGlass);
      for (let pz = -3.2; pz <= 3.6; pz += 1.7) {
        const mullion = new THREE.Mesh(new THREE.BoxGeometry(2.53, 1.16, 0.12), darkMat);
        mullion.position.set(0, 2.02, pz);
        src.add(mullion);
      }

      const frontGlass = new THREE.Mesh(new THREE.BoxGeometry(2.28, 1.44, 0.08), glassMat);
      frontGlass.position.set(0, 1.88, -4.44);
      src.add(frontGlass);

      if (!mats.destMat) {
        mats.destMat = busDestSign
          ? new THREE.MeshStandardMaterial({
              map: busDestSign,
              emissive: 0xd97706,
              emissiveMap: busDestSign,
              emissiveIntensity: 0.9,
              roughness: 0.2,
            })
          : new THREE.MeshStandardMaterial({
              color: 0x090d16,
              emissive: 0xfbbf24,
              emissiveIntensity: 0.65,
            });
      }
      const destSign = new THREE.Mesh(new THREE.BoxGeometry(1.75, 0.34, 0.08), mats.destMat);
      destSign.position.set(0, 2.74, -4.43);
      src.add(destSign);

      [-2.5, 1.4].forEach((dz) => {
        const doorFrame = new THREE.Mesh(new THREE.BoxGeometry(0.05, 1.98, 1.05), darkMat);
        doorFrame.position.set(1.255, 1.44, dz);
        src.add(doorFrame);
        const doorGlass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.32, 0.86), glassMat);
        doorGlass.position.set(1.26, 1.62, dz);
        src.add(doorGlass);
      });

      const fBumper = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.34, 0.22), darkMat);
      fBumper.position.set(0, 0.54, -4.44);
      src.add(fBumper);
      const rBumper = new THREE.Mesh(new THREE.BoxGeometry(2.54, 0.36, 0.2), darkMat);
      rBumper.position.set(0, 0.56, 4.44);
      src.add(rBumper);

      [-1.28, 1.28].forEach((mx) => {
        const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.38, 0.16), darkMat);
        mirror.position.set(mx + Math.sign(mx) * 0.12, 2.15, -4.22);
        src.add(mirror);
      });

      [-1.6, 1.6].forEach((az) => {
        const ac = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.28, 2.15), mats.acMat);
        ac.position.set(0, 3.16, az);
        src.add(ac);
        const acVent = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.06, 1.7), darkMat);
        acVent.position.set(0, 3.31, az);
        src.add(acVent);
      });

      [-0.9, 0.9].forEach((x) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.18, 0.085), headMat);
        hl.position.set(x, 0.86, -4.455);
        src.add(hl);
        const amb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.16, 0.08), amberMat);
        amb.position.set(x + Math.sign(x) * 0.26, 0.86, -4.445);
        src.add(amb);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.56, 0.085), tailMat);
        tl.position.set(x, 1.02, 4.455);
        src.add(tl);
      });
      const rCenterBrake = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.12, 0.08), tailMat);
      rCenterBrake.position.set(0, 2.74, 4.44);
      src.add(rCenterBrake);
      const bPlate = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.14, 0.04), plateMat);
      bPlate.position.set(0, 0.56, -4.56);
      src.add(bPlate);

      [[-1.16, -2.75], [1.16, -2.75], [-1.16, 2.6], [1.16, 2.6]].forEach(([x, z]) => {
        wheels.push({ x, y: 0.48, z, radius: 0.48, width: 0.34 });
      });
    } else if (kind === 'truck') {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.1, 7.8),
        getShadowMat(shadowTex, 0.56)
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.03;
      src.add(sh);

      const frame = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.24, 6.2), darkMat);
      frame.position.set(0, 0.58, 0.05);
      src.add(frame);
      [-0.95, 0.95].forEach((tx) => {
        const tank = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.05, 8), chromeMat);
        tank.rotation.x = Math.PI / 2;
        tank.position.set(tx, 0.62, -0.95);
        src.add(tank);
      });

      const cabProf = new THREE.Shape();
      cabProf.moveTo(-3.26, 0.5);
      cabProf.lineTo(-3.3, 1.48);
      cabProf.lineTo(-2.98, 2.28);
      cabProf.lineTo(-1.42, 2.34);
      cabProf.lineTo(-1.42, 0.5);
      cabProf.closePath();

      const cabDepth = 1.98;
      const cabGeo = new THREE.ExtrudeGeometry(cabProf, {
        depth: cabDepth,
        bevelEnabled: true,
        bevelThickness: 0.07,
        bevelSize: 0.04,
        bevelSegments: 1,
      });
      cabGeo.translate(0, 0, -cabDepth / 2);
      cabGeo.rotateY(-Math.PI / 2);
      src.add(new THREE.Mesh(cabGeo, bodyMat));

      const fairingProf = new THREE.Shape();
      fairingProf.moveTo(-2.85, 2.34);
      fairingProf.quadraticCurveTo(-2.25, 2.95, -1.42, 3.06);
      fairingProf.lineTo(-1.42, 2.34);
      fairingProf.closePath();
      const fGeo = new THREE.ExtrudeGeometry(fairingProf, { depth: 1.9, bevelEnabled: false });
      fGeo.translate(0, 0, -0.95);
      fGeo.rotateY(-Math.PI / 2);
      src.add(new THREE.Mesh(fGeo, bodyMat));

      const ws = new THREE.Mesh(new THREE.BoxGeometry(1.88, 0.72, 0.08), glassMat);
      ws.position.set(0, 1.86, -3.18);
      ws.rotation.x = -0.32;
      src.add(ws);
      const cabSideGlass = new THREE.Mesh(new THREE.BoxGeometry(2.18, 0.62, 1.0), glassMat);
      cabSideGlass.position.set(0, 1.85, -2.28);
      src.add(cabSideGlass);

      const bumper = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.34, 0.24), chromeMat);
      bumper.position.set(0, 0.62, -3.28);
      src.add(bumper);
      const grille = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.56, 0.08), darkMat);
      grille.position.set(0, 1.12, -3.33);
      src.add(grille);

      const cargo = new THREE.Mesh(new THREE.BoxGeometry(2.38, 2.38, 4.78), mats.cargoMat);
      cargo.position.set(0, 1.94, 1.02);
      src.add(cargo);

      [-1.2, 1.2].forEach((rx) => {
        for (let rz = -1.0; rz <= 3.0; rz += 1.0) {
          const rib = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.26, 0.09), mats.railMat);
          rib.position.set(rx, 1.94, rz);
          src.add(rib);
        }
        const topRail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.12, 4.82), mats.railMat);
        topRail.position.set(rx, 3.12, 1.02);
        src.add(topRail);
        const botRail = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.14, 4.82), mats.railMat);
        botRail.position.set(rx, 0.76, 1.02);
        src.add(botRail);
      });

      const doorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.28, 0.05), darkMat);
      doorSeam.position.set(0, 1.94, 3.42);
      src.add(doorSeam);
      for (let i = 0; i < 6; i++) {
        const seg = new THREE.Mesh(
          new THREE.BoxGeometry(0.36, 0.11, 0.06),
          i % 2 === 0 ? mats.redReflectMat : mats.whiteReflectMat
        );
        seg.position.set(-0.92 + i * 0.368, 0.78, 3.43);
        src.add(seg);
      }
      const underride = new THREE.Mesh(new THREE.BoxGeometry(2.15, 0.18, 0.12), darkMat);
      underride.position.set(0, 0.42, 3.36);
      src.add(underride);

      [-0.82, 0.82].forEach((x) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.16, 0.085), headMat);
        hl.position.set(x, 0.96, -3.345);
        src.add(hl);
        const amb = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.08), amberMat);
        amb.position.set(x + Math.sign(x) * 0.22, 0.96, -3.335);
        src.add(amb);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.085), tailMat);
        tl.position.set(x, 0.62, 3.435);
        src.add(tl);
      });
      const tPlate = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.14, 0.04), plateMat);
      tPlate.position.set(0, 0.62, -3.41);
      src.add(tPlate);

      [
        [-1.08, -2.3], [1.08, -2.3],
        [-1.1, 0.82], [1.1, 0.82],
        [-1.1, 2.22], [1.1, 2.22],
      ].forEach(([x, z]) => {
        wheels.push({ x, y: 0.46, z, radius: 0.46, width: 0.34 });
      });
    } else if (kind === 'bike') {
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(1.15, 2.55),
        getShadowMat(shadowTex, 0.5)
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.y = 0.03;
      src.add(sh);

      const bikeShape = new THREE.Shape();
      bikeShape.moveTo(-0.84, 0.62);
      bikeShape.lineTo(-0.62, 1.06);
      bikeShape.lineTo(-0.2, 0.98);
      bikeShape.lineTo(0.24, 0.78);
      bikeShape.lineTo(0.82, 0.96);
      bikeShape.lineTo(0.86, 0.76);
      bikeShape.lineTo(0.3, 0.52);
      bikeShape.lineTo(-0.55, 0.48);
      bikeShape.closePath();

      const fairingGeo = new THREE.ExtrudeGeometry(bikeShape, {
        depth: 0.34,
        bevelEnabled: true,
        bevelThickness: 0.05,
        bevelSize: 0.03,
        bevelSegments: 1,
      });
      fairingGeo.translate(0, 0, -0.17);
      fairingGeo.rotateY(-Math.PI / 2);
      src.add(new THREE.Mesh(fairingGeo, bodyMat));

      const shield = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.28, 0.06), glassMat);
      shield.position.set(0, 1.12, -0.58);
      shield.rotation.x = -0.68;
      src.add(shield);

      const exhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.75, 6), chromeMat);
      exhaust.rotation.x = Math.PI / 2 - 0.18;
      exhaust.position.set(0.24, 0.46, 0.45);
      src.add(exhaust);

      const handle = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.055, 0.07), darkMat);
      handle.position.set(0, 1.08, -0.45);
      src.add(handle);

      [-0.76, 0.74].forEach((z) => {
        wheels.push({ x: 0, y: 0.33, z, radius: 0.33, width: 0.17 });
      });

      [-0.2, 0.2].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.46, 0.38), mats.pantsMat);
        leg.position.set(lx, 0.68, 0.06);
        src.add(leg);
      });
      const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.34), mats.jacketMat);
      torso.position.set(0, 1.24, 0.06);
      torso.rotation.x = -0.44;
      src.add(torso);
      [-0.24, 0.24].forEach((ax) => {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 0.52), mats.jacketMat);
        arm.position.set(ax, 1.22, -0.22);
        arm.rotation.x = 0.38;
        src.add(arm);
      });
      const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.21, 10, 8), mats.helmetMat);
      helmet.position.set(0, 1.66, -0.14);
      src.add(helmet);
      const visor = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.12, 0.12), glassMat);
      visor.position.set(0, 1.65, -0.3);
      src.add(visor);

      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.14, 0.06), headMat);
      hl.position.set(0, 0.88, -0.84);
      src.add(hl);
      const tl = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.09, 0.06), tailMat);
      tl.position.set(0, 0.9, 0.86);
      src.add(tl);
    }

    if (kind === 'hydra') {
      // Iconic yellow mobile Hydra pick-and-carry crane (compact rear tractor + angled steel jib boom + hook)
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.2, 7.6),
        getShadowMat(shadowTex, 0.62)
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(0, 0.03, -0.35);
      src.add(sh);

      // Rear tractor body & heavy matte-black counterweight
      const chassis = new THREE.Mesh(new THREE.BoxGeometry(2.05, 0.72, 4.4), darkMat);
      chassis.position.set(0, 0.86, 0.4);
      src.add(chassis);
      const hood = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.95, 1.95), bodyMat);
      hood.position.set(0, 1.48, 1.55);
      src.add(hood);
      const counterWt = new THREE.Mesh(new THREE.BoxGeometry(2.12, 0.98, 0.65), darkMat);
      counterWt.position.set(0, 1.38, 2.55);
      src.add(counterWt);
      const hazardStrip = new THREE.Mesh(new THREE.BoxGeometry(2.14, 0.24, 0.08), amberMat);
      hazardStrip.position.set(0, 1.1, 2.89);
      src.add(hazardStrip);

      // Tall yellow operator cab with tinted windows
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.72, 1.52, 1.45), bodyMat);
      cab.position.set(0, 1.98, 0.02);
      src.add(cab);
      const cabFrontGlass = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.72, 0.08), glassMat);
      cabFrontGlass.position.set(0, 2.18, -0.71);
      src.add(cabFrontGlass);
      const cabSideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.66, 0.98), glassMat);
      cabSideGlass.position.set(0, 2.18, 0.02);
      src.add(cabSideGlass);

      // Oversized rugged front tractor drive tires + smaller rear steering tires
      [-1.06, 1.06].forEach((wx) => {
        wheels.push({ x: wx, y: 0.76, z: -1.05, radius: 0.76, width: 0.44, hubColor: effectiveColor });
        wheels.push({ x: wx * 0.94, y: 0.56, z: 1.85, radius: 0.56, width: 0.34, hubColor: effectiveColor });
      });

      // Angled steel telescopic/box jib boom rising forward from pivot turret
      const turret = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.05, 1.2), bodyMat);
      turret.position.set(0, 1.85, -0.82);
      src.add(turret);
      const boomOuter = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.62, 5.2), bodyMat);
      boomOuter.position.set(0, 3.25, -2.15);
      boomOuter.rotation.x = 0.56;
      src.add(boomOuter);
      const boomTip = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.44, 2.2), darkMat);
      boomTip.position.set(0, 4.78, -4.1);
      boomTip.rotation.x = 0.56;
      src.add(boomTip);

      // Twin chrome hydraulic lift pistons
      [-0.36, 0.36].forEach((px) => {
        const ram = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.35, 6), chromeMat);
        ram.position.set(px, 2.35, -1.65);
        ram.rotation.x = 0.42;
        src.add(ram);
      });

      // Pulley cables & suspended yellow/black lifting hook block
      [-0.08, 0.08].forEach((cx) => {
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 2.2, 5), darkMat);
        cable.position.set(cx, 4.08, -4.85);
        src.add(cable);
      });
      const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.48, 0.34), amberMat);
      hookBlock.position.set(0, 2.86, -4.85);
      src.add(hookBlock);
      const hookBar = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.28, 0.16), darkMat);
      hookBar.position.set(0, 2.52, -4.85);
      src.add(hookBar);

      // Roof amber warning beacon + headlights + taillights
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 0.2, 8), amberMat);
      beacon.position.set(0, 2.84, 0.02);
      src.add(beacon);
      [-0.78, 0.78].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.16, 0.08), headMat);
        hl.position.set(hx, 1.04, -1.82);
        src.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.16, 0.08), tailMat);
        tl.position.set(hx, 1.02, 2.88);
        src.add(tl);
      });
    } else if (kind === 'farana') {
      // Iconic heavy articulated Farana F15/F20 pick-and-carry crane (longer twin-chassis + massive boxed boom)
      const sh = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 9.2),
        getShadowMat(shadowTex, 0.65)
      );
      sh.rotation.x = -Math.PI / 2;
      sh.position.set(0, 0.03, -0.4);
      src.add(sh);

      // Articulated rear engine deck + heavy front ballast frame
      const rearFrame = new THREE.Mesh(new THREE.BoxGeometry(2.3, 1.05, 3.15), bodyMat);
      rearFrame.position.set(0, 1.24, 1.55);
      src.add(rearFrame);
      const rearGrill = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.72, 0.25), darkMat);
      rearGrill.position.set(0, 1.28, 3.12);
      src.add(rearGrill);
      const counterWeight = new THREE.Mesh(new THREE.BoxGeometry(2.38, 1.12, 0.78), darkMat);
      counterWeight.position.set(0, 1.48, 3.25);
      src.add(counterWeight);
      const counterStripe = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.26, 0.1), amberMat);
      counterStripe.position.set(0, 1.16, 3.65);
      src.add(counterStripe);

      const frontDeck = new THREE.Mesh(new THREE.BoxGeometry(2.36, 0.85, 2.8), darkMat);
      frontDeck.position.set(0, 1.02, -1.25);
      src.add(frontDeck);
      const noseFender = new THREE.Mesh(new THREE.BoxGeometry(2.42, 0.56, 1.25), bodyMat);
      noseFender.position.set(0, 1.25, -2.05);
      src.add(noseFender);

      // High panoramic glass operator cab
      const cab = new THREE.Mesh(new THREE.BoxGeometry(1.92, 1.65, 1.68), bodyMat);
      cab.position.set(0, 2.25, 0.42);
      src.add(cab);
      const cabWin = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.86, 0.08), glassMat);
      cabWin.position.set(0, 2.46, -0.42);
      src.add(cabWin);
      const cabSides = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.78, 1.22), glassMat);
      cabSides.position.set(0, 2.46, 0.42);
      src.add(cabSides);

      // Oversized dual-style front ballast tires + heavy rear wheels
      [-1.18, 1.18].forEach((wx) => {
        wheels.push({ x: wx, y: 0.84, z: -1.42, radius: 0.84, width: 0.56, hubColor: '#334155' });
        wheels.push({ x: wx * 0.96, y: 0.68, z: 1.98, radius: 0.68, width: 0.44, hubColor: effectiveColor });
      });

      // Heavy wide boxed telescopic Farana boom extending steeply forward
      const boomBase = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.86, 5.8), bodyMat);
      boomBase.position.set(0, 3.65, -2.35);
      boomBase.rotation.x = 0.54;
      src.add(boomBase);
      const boomInner = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.64, 2.95), darkMat);
      boomInner.position.set(0, 5.28, -4.75);
      boomInner.rotation.x = 0.54;
      src.add(boomInner);
      const boomNose = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.45), amberMat);
      boomNose.position.set(0, 5.95, -5.85);
      boomNose.rotation.x = 0.54;
      src.add(boomNose);

      // Twin heavy chrome hydraulic lift rams
      [-0.48, 0.48].forEach((px) => {
        const ram = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 2.9, 6), chromeMat);
        ram.position.set(px, 2.55, -1.65);
        ram.rotation.x = 0.42;
        src.add(ram);
      });

      // Dual crane hoist cables + massive yellow-black hook block
      [-0.12, 0.12].forEach((cx) => {
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 2.8, 5), darkMat);
        cable.position.set(cx, 4.48, -5.88);
        src.add(cable);
      });
      const hookBlock = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.62, 0.42), amberMat);
      hookBlock.position.set(0, 2.94, -5.88);
      src.add(hookBlock);
      const hookMetal = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.34, 0.2), darkMat);
      hookMetal.position.set(0, 2.5, -5.88);
      src.add(hookMetal);

      // Warning beacon + headlights + taillights
      const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.18, 0.22, 8), amberMat);
      beacon.position.set(0, 3.18, 0.42);
      src.add(beacon);
      [-0.86, 0.86].forEach((hx) => {
        const hl = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.18, 0.08), headMat);
        hl.position.set(hx, 1.18, -2.68);
        src.add(hl);
        const tl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.08), tailMat);
        tl.position.set(hx, 1.2, 3.66);
        src.add(tl);
      });
    }

    // Soft radial headlight ground pool for night driving (zero hard edges!)
    const poolW = kind === 'bike' ? 2.4 : kind === 'car' || kind === 'police' ? 4.4 : 5.6;
    const poolL = kind === 'bike' ? 7.2 : kind === 'car' || kind === 'police' ? 10.2 : 12.6;
    const poolZ =
      kind === 'bike'
        ? -4.2
        : kind === 'bus'
        ? -9.6
        : kind === 'truck' || kind === 'farana'
        ? -8.6
        : kind === 'hydra'
        ? -7.6
        : -6.6;
    const vPool = new THREE.Mesh(new THREE.PlaneGeometry(poolW, poolL), mats.headPoolMat);
    vPool.rotation.x = -Math.PI / 2;
    vPool.position.set(0, 0.052, poolZ);
    src.add(vPool);

    proto = bakeTrafficPrototype(src, mats, wheels);
    _trafficProtoCache.set(cacheKey, proto);
  }

  const g = new THREE.Group();
  for (let i = 0; i < proto.parts.length; i++) {
    const p = proto.parts[i];
    const mesh = new THREE.Mesh(p.geometry, p.material);
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    g.add(mesh);
    if (p.tag === 'tail') {
      g.userData.tailMesh = mesh;
    } else if (p.tag === 'headPool') {
      mesh.visible = false;
      g.userData.headPoolMesh = mesh;
    }
  }

  const wheelRigs: Array<{ mesh: THREE.Object3D; radius: number }> = [];
  for (let i = 0; i < proto.wheels.length; i++) {
    const ws = proto.wheels[i];
    const wg = new THREE.Group();
    wg.position.set(ws.x, ws.y, ws.z);
    const geos = getSharedWheelGeometries(ws.radius, ws.width);
    const tireMesh = new THREE.Mesh(geos.tireGeo, mats.tireMat);
    const rimsMesh = new THREE.Mesh(geos.rimsGeo, mats.rimMat);
    wg.add(tireMesh, rimsMesh);
    if (ws.hubColor) {
      const spokeMesh = new THREE.Mesh(geos.spokeGeo, getTrafficBodyMat(ws.hubColor));
      wg.add(spokeMesh);
    }
    g.add(wg);
    wheelRigs.push({ mesh: wg, radius: ws.radius });
  }
  g.userData.wheels = wheelRigs;

  if (isPolice) {
    g.userData.policeRedMat = mats.policeRedMat;
    g.userData.policeBlueMat = mats.policeBlueMat;
  }
  return g;
}

export interface SignalLightRig {
  redMat: THREE.MeshBasicMaterial;
  yellowMat: THREE.MeshBasicMaterial;
  greenMat: THREE.MeshBasicMaterial;
  stopHalo?: THREE.Mesh;
  stopHaloOuter?: THREE.Mesh;
  yellowHalo?: THREE.Mesh;
  greenHalo?: THREE.Mesh;
}

export function createSignalPole(faceYaw: number): { group: THREE.Group; rig: SignalLightRig } {
  const group = new THREE.Group();
  group.rotation.y = faceYaw;

  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.45,
    metalness: 0.72,
  });
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x0b0f17,
    roughness: 0.55,
    metalness: 0.4,
  });
  const backMat = new THREE.MeshStandardMaterial({
    color: 0x05070c,
    roughness: 0.65,
    metalness: 0.25,
  });

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.19, 6.2, 10), poleMat);
  mast.position.y = 3.1;
  mast.castShadow = true;
  group.add(mast);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.18, 0.18), poleMat);
  arm.position.set(1.9, 5.95, 0);
  group.add(arm);

  const backplate = new THREE.Mesh(new THREE.BoxGeometry(0.92, 1.96, 0.1), backMat);
  backplate.position.set(3.2, 5.75, 0.04);
  group.add(backplate);

  const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1.72, 0.42), housingMat);
  box.position.set(3.2, 5.75, 0.18);
  group.add(box);

  // Deep saturated tone-unmapped Red / Yellow / Green lenses (never whitewashed by ACES!)
  const redMat = new THREE.MeshBasicMaterial({
    color: 0x2a0404,
    toneMapped: false,
  });
  const yellowMat = new THREE.MeshBasicMaterial({
    color: 0x291c02,
    toneMapped: false,
  });
  const greenMat = new THREE.MeshBasicMaterial({
    color: 0x032610,
    toneMapped: false,
  });

  const lensGeo = new THREE.CircleGeometry(0.24, 18);
  const rLens = new THREE.Mesh(lensGeo, redMat);
  rLens.position.set(3.2, 6.28, 0.4);
  group.add(rLens);

  const stopHalo = new THREE.Mesh(
    new THREE.CircleGeometry(0.46, 20),
    new THREE.MeshBasicMaterial({
      color: 0xff0a0a,
      transparent: true,
      opacity: 0.48,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  stopHalo.position.set(3.2, 6.28, 0.41);
  group.add(stopHalo);

  const yLens = new THREE.Mesh(lensGeo, yellowMat);
  yLens.position.set(3.2, 5.75, 0.4);
  group.add(yLens);

  const gLens = new THREE.Mesh(lensGeo, greenMat);
  gLens.position.set(3.2, 5.22, 0.4);
  group.add(gLens);

  return {
    group,
    rig: { redMat, yellowMat, greenMat, stopHalo },
  };
}

export interface PatientMarkerRig {
  group: THREE.Group;
  ringMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
  armL: THREE.Object3D;
  armR: THREE.Object3D;
}

export function createPatientMarker(): PatientMarkerRig {
  const group = new THREE.Group();

  // Glowing ground ring
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.78,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const ringMesh = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.4, 36), ringMat);
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.y = 0.09;
  group.add(ringMesh);

  // Soft translucent vertical beacon pillar visible over city blocks
  const beaconMat = new THREE.MeshBasicMaterial({
    color: 0x22c55e,
    transparent: true,
    opacity: 0.22,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const beaconMesh = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 3.6, 26, 20, 1, true), beaconMat);
  beaconMesh.position.y = 13;
  group.add(beaconMesh);

  // Patient figure sitting/lying near a helper waving
  const patientMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.75 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xf4c29f, roughness: 0.7 });
  const helperMat = new THREE.MeshStandardMaterial({ color: 0x38bdf8, roughness: 0.75 });

  // Stretcher / blanket on ground
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.14, 2.1),
    new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.85 })
  );
  mat.position.set(0.85, 0.08, 0);
  group.add(mat);

  const pBody = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.36, 1.3), patientMat);
  pBody.position.set(0.85, 0.32, 0.15);
  group.add(pBody);
  const pHead = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), skinMat);
  pHead.position.set(0.85, 0.42, -0.68);
  group.add(pHead);

  // Waving bystander next to patient
  const hLegs = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.76, 0.28),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.88 })
  );
  hLegs.position.set(-0.55, 0.38, 0);
  group.add(hLegs);
  const hTorso = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.68, 0.32), helperMat);
  hTorso.position.set(-0.55, 1.1, 0);
  group.add(hTorso);
  const hHead = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), skinMat);
  hHead.position.set(-0.55, 1.66, 0);
  group.add(hHead);

  const armL = new THREE.Group();
  armL.position.set(-0.92, 1.38, 0);
  const armLMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), helperMat);
  armLMesh.position.y = 0.24;
  armL.add(armLMesh);
  group.add(armL);

  const armR = new THREE.Group();
  armR.position.set(-0.18, 1.38, 0);
  const armRMesh = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.62, 0.18), helperMat);
  armRMesh.position.y = 0.24;
  armR.add(armRMesh);
  group.add(armR);

  return { group, ringMesh, beaconMesh, armL, armR };
}

export interface HospitalMarkerRig {
  ringMesh: THREE.Mesh;
  beaconMesh: THREE.Mesh;
}

export interface IntersectionSignalRigs {
  nsRigs: SignalLightRig[];
  ewRigs: SignalLightRig[];
}

export interface NightLightRig {
  streetLampMat: THREE.MeshStandardMaterial;
  streetConeMat: THREE.MeshBasicMaterial;
  streetPoolMat: THREE.MeshBasicMaterial;
  windowMats: THREE.MeshStandardMaterial[];
}

export interface RailGateRig {
  x: number;
  z: number;
  side: 'N' | 'S';
  armPivot: THREE.Group;
  lightL: THREE.MeshBasicMaterial;
  lightR: THREE.MeshBasicMaterial;
}

export interface RailwayRig {
  trainGroup: THREE.Group;
  trainLength: number;
  gates: RailGateRig[];
  trainWindowMat: THREE.MeshStandardMaterial;
  trainHeadMat: THREE.MeshBasicMaterial;
  trainTailMat: THREE.MeshBasicMaterial;
}

export interface PoliceCheckpointRig {
  redMats: THREE.MeshBasicMaterial[];
  blueMats: THREE.MeshBasicMaterial[];
  officerArms: THREE.Object3D[];
}

export interface StandAmbulanceRig {
  redMatA: THREE.MeshBasicMaterial;
  redMatB: THREE.MeshBasicMaterial;
  haloMatA: THREE.MeshBasicMaterial;
  haloMatB: THREE.MeshBasicMaterial;
  halosA: THREE.Mesh[];
  halosB: THREE.Mesh[];
}

export interface BuiltCityWorld {
  cityGroup: THREE.Group;
  signalMap: Map<string, IntersectionSignalRigs>;
  hospitalMarker: HospitalMarkerRig;
  patientMarker: PatientMarkerRig;
  nightRig: NightLightRig;
  railRig: RailwayRig;
  policeRig: PoliceCheckpointRig;
  fuelZoneRings: THREE.Mesh[];
  standZoneRing: THREE.Mesh;
  standAmbulanceRig: StandAmbulanceRig;
}

function buildHospital(b: BuildingPlacement, textures: ProceduralTextureSet): {
  group: THREE.Group;
  marker: HospitalMarkerRig;
} {
  const g = new THREE.Group();

  const facadeMat = new THREE.MeshStandardMaterial({
    map: textures.hospitalFacade,
    roughness: 0.62,
    metalness: 0.08,
  });
  const whiteTrimMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.5,
    metalness: 0.1,
  });
  const redCrossMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    emissiveIntensity: 0.35,
    roughness: 0.35,
  });

  // Main hospital tower
  const main = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), facadeMat);
  main.position.set(b.x, b.h / 2, b.z);
  main.castShadow = true;
  main.receiveShadow = true;
  g.add(main);

  // Rooftop parapet trim
  const roofRim = new THREE.Mesh(new THREE.BoxGeometry(b.w + 0.6, 1.0, b.d + 0.6), whiteTrimMat);
  roofRim.position.set(b.x, b.h + 0.5, b.z);
  g.add(roofRim);

  // Rooftop Helipad for Stage 3 Air Ambulance
  const helipadMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 18),
    new THREE.MeshStandardMaterial({ map: textures.helipad, roughness: 0.78 })
  );
  helipadMesh.rotation.x = -Math.PI / 2;
  helipadMesh.position.set(b.x, b.h + 1.08, b.z);
  g.add(helipadMesh);

  // Huge Hospital Sign facing West (toward road x=32) & South (toward road z=-32)
  const signMat = new THREE.MeshStandardMaterial({
    map: textures.hospitalSign,
    roughness: 0.38,
    metalness: 0.1,
  });
  const signWest = new THREE.Mesh(new THREE.BoxGeometry(0.4, 5.8, 12.2), signMat);
  signWest.position.set(b.x - b.w / 2 - 0.3, b.h - 4.2, b.z);
  g.add(signWest);

  const signSouth = new THREE.Mesh(new THREE.BoxGeometry(12.2, 5.8, 0.4), signMat);
  signSouth.position.set(b.x, b.h - 4.2, b.z + b.d / 2 + 0.3);
  g.add(signSouth);

  // Glowing 3D red cross crown on west side
  const cv = new THREE.Mesh(new THREE.BoxGeometry(0.8, 5.5, 1.6), redCrossMat);
  cv.position.set(b.x - b.w / 2 - 0.5, b.h + 4.0, b.z + 8);
  g.add(cv);
  const ch = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.6, 5.5), redCrossMat);
  ch.position.set(b.x - b.w / 2 - 0.5, b.h + 4.0, b.z + 8);
  g.add(ch);

  // Emergency Canopy overhanging west side toward Ambulance Bay
  const canopy = new THREE.Mesh(new THREE.BoxGeometry(12, 0.65, 16), whiteTrimMat);
  canopy.position.set(b.x - b.w / 2 - 6, 5.6, b.z + 6);
  canopy.castShadow = true;
  g.add(canopy);
  const canopyStripe = new THREE.Mesh(new THREE.BoxGeometry(12.2, 0.5, 16.2), redCrossMat);
  canopyStripe.position.set(b.x - b.w / 2 - 6, 5.95, b.z + 6);
  g.add(canopyStripe);

  // Support pillars positioned outside the drop-off driveway apron
  [b.z - 1.2, b.z + 13.2].forEach((pz) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 5.6, 10), whiteTrimMat);
    col.position.set(b.x - b.w / 2 - 11.2, 2.8, pz);
    col.castShadow = true;
    g.add(col);
  });

  // Paved Ambulance Bay Drop-off Zone at HOSPITAL_DROPOFF (84, -112)
  const bayApron = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 38),
    new THREE.MeshStandardMaterial({ map: textures.roadAsphalt, roughness: 0.9 })
  );
  bayApron.rotation.x = -Math.PI / 2;
  bayApron.position.set(HOSPITAL_DROPOFF.x, 0.05, HOSPITAL_DROPOFF.z);
  bayApron.receiveShadow = true;
  g.add(bayApron);

  const bayPad = new THREE.Mesh(
    new THREE.PlaneGeometry(12.5, 6.4),
    new THREE.MeshBasicMaterial({ map: textures.dropoffBay, polygonOffset: true, polygonOffsetFactor: -1 })
  );
  bayPad.rotation.x = -Math.PI / 2;
  bayPad.rotation.z = Math.PI / 2;
  bayPad.position.set(HOSPITAL_DROPOFF.x, 0.07, HOSPITAL_DROPOFF.z);
  g.add(bayPad);

  // Active Hospital Objective Beacon (toggled visible when carrying patient)
  const ringMesh = new THREE.Mesh(
    new THREE.RingGeometry(5.6, 7.0, 36),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.85,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  ringMesh.rotation.x = -Math.PI / 2;
  ringMesh.position.set(HOSPITAL_DROPOFF.x, 0.12, HOSPITAL_DROPOFF.z);
  ringMesh.visible = false;
  g.add(ringMesh);

  const beaconMesh = new THREE.Mesh(
    new THREE.CylinderGeometry(1.6, 4.8, 44, 20, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xef4444,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  beaconMesh.position.set(HOSPITAL_DROPOFF.x, 22, HOSPITAL_DROPOFF.z);
  beaconMesh.visible = false;
  g.add(beaconMesh);

  return { group: g, marker: { ringMesh, beaconMesh } };
}

export function buildCityWorld(textures: ProceduralTextureSet): BuiltCityWorld {
  const cityGroup = new THREE.Group();
  const windowMats: THREE.MeshStandardMaterial[] = [];

  // Vast ground terrain extending far beyond the 1.64 km highways
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(2400, 3200),
    new THREE.MeshStandardMaterial({
      map: textures.grass,
      roughness: 0.96,
      metalness: 0.0,
    })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = 0;
  ground.receiveShadow = true;
  cityGroup.add(ground);

  // Sidewalk slab pads beneath the two spacious central superblocks
  const sidewalkMat = new THREE.MeshStandardMaterial({
    map: textures.sidewalk,
    bumpMap: textures.roadBump,
    bumpScale: 0.03,
    roughness: 0.88,
    metalness: 0.02,
  });
  for (const bx of BLOCK_X_CENTERS) {
    for (const bz of BLOCK_Z_CENTERS) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(BLOCK_WIDTH, 0.16, BLOCK_DEPTH), sidewalkMat);
      slab.position.set(bx, 0.08, bz);
      slab.receiveShadow = true;
      cityGroup.add(slab);
    }
  }

  // Raised chamfered curb borders around the central superblocks
  const curbEdgeMat = new THREE.MeshStandardMaterial({
    map: textures.curbStone,
    roughness: 0.72,
    metalness: 0.05,
  });
  const blockCurbH = 0.26;
  const curbHalfW = BLOCK_WIDTH / 2;
  const curbHalfD = BLOCK_DEPTH / 2;
  for (const bx of BLOCK_X_CENTERS) {
    for (const bz of BLOCK_Z_CENTERS) {
      const curbN = new THREE.Mesh(new THREE.BoxGeometry(BLOCK_WIDTH + 0.4, blockCurbH, 0.4), curbEdgeMat);
      curbN.position.set(bx, blockCurbH / 2, bz - curbHalfD);
      curbN.receiveShadow = true;
      cityGroup.add(curbN);
      const curbS = curbN.clone();
      curbS.position.set(bx, blockCurbH / 2, bz + curbHalfD);
      cityGroup.add(curbS);
      const curbW = new THREE.Mesh(new THREE.BoxGeometry(0.4, blockCurbH, BLOCK_DEPTH + 0.4), curbEdgeMat);
      curbW.position.set(bx - curbHalfW, blockCurbH / 2, bz);
      curbW.receiveShadow = true;
      cityGroup.add(curbW);
      const curbE = curbW.clone();
      curbE.position.set(bx + curbHalfW, blockCurbH / 2, bz);
      cityGroup.add(curbE);
    }
  }

  // Distinct surface texture material for each road type (with subtle bump relief)
  const makeRoadMat = (tex: THREE.CanvasTexture, repeatY: number, roughness = 0.9, bumpScale = 0.045) => {
    const cloned = tex.clone();
    cloned.needsUpdate = true;
    cloned.wrapS = THREE.RepeatWrapping;
    cloned.wrapT = THREE.RepeatWrapping;
    cloned.repeat.set(1, repeatY);
    return new THREE.MeshStandardMaterial({
      map: cloned,
      bumpMap: textures.roadBump,
      bumpScale,
      roughness,
      metalness: 0.05,
    });
  };
  const roadMat = makeRoadMat(textures.roadAsphalt, 18, 0.86);
  const roadMaterialsNS: Record<RoadSurfaceStyle, THREE.MeshStandardMaterial> = {
    express_blacktop: makeRoadMat(textures.roadAsphalt, 44, 0.8, 0.045),
    concrete_highway: makeRoadMat(textures.roadConcrete, 44, 0.9, 0.06),
    city_boulevard: makeRoadMat(textures.roadBoulevard, 40, 0.82, 0.045),
    urban_asphalt: makeRoadMat(textures.roadAsphalt, 38, 0.86, 0.045),
    ring_tarmac: makeRoadMat(textures.roadRingTarmac, 42, 0.78, 0.04),
  };
  const roadMaterialsEW: Record<RoadSurfaceStyle, THREE.MeshStandardMaterial> = {
    express_blacktop: makeRoadMat(textures.roadAsphalt, 18, 0.8, 0.045),
    concrete_highway: makeRoadMat(textures.roadConcrete, 18, 0.9, 0.06),
    city_boulevard: makeRoadMat(textures.roadBoulevard, 18, 0.82, 0.045),
    urban_asphalt: makeRoadMat(textures.roadAsphalt, 18, 0.86, 0.045),
    ring_tarmac: makeRoadMat(textures.roadRingTarmac, 18, 0.78, 0.04),
  };
  const dashMat = new THREE.MeshBasicMaterial({
    color: 0xf1f5f9,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const yellowMat = new THREE.MeshBasicMaterial({
    color: 0xfacc15,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const cyanLineMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const crosswalkMat = new THREE.MeshBasicMaterial({
    map: textures.crosswalk,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    depthWrite: false,
  });

  // Dynamic road line segments breaking cleanly at every E-W intersection
  const sortedZ = [...ROAD_Z_LINES].sort((a, b) => a - b);
  const nsIntervals: Array<[number, number]> = [];
  let prevZ = -ROAD_EXTENT_Z;
  for (const rz of sortedZ) {
    if (rz - 11 > prevZ) nsIntervals.push([prevZ, rz - 11]);
    prevZ = rz + 11;
  }
  if (ROAD_EXTENT_Z > prevZ) nsIntervals.push([prevZ, ROAD_EXTENT_Z]);

  // Long continuous North-South highways (x = -140 concrete, +140 express blacktop, 1,800m!)
  for (const rx of ROAD_X_LINES) {
    const style = getRoadStyle('z', rx);
    const roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_EXTENT_Z * 2),
      roadMaterialsNS[style]
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.position.set(rx, 0.03, 0);
    roadMesh.receiveShadow = true;
    cityGroup.add(roadMesh);

    const centerLineMat = style === 'concrete_highway' ? dashMat : yellowMat;
    nsIntervals.forEach(([z0, z1]) => {
      const len = z1 - z0;
      const sc = (z0 + z1) / 2;
      [-0.24, 0.24].forEach((off) => {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(0.18, len), centerLineMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(rx + off, 0.05, sc);
        cityGroup.add(line);
      });
      [-(ROAD_HALF - 0.34), ROAD_HALF - 0.34].forEach((off) => {
        const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.24, len), dashMat);
        edge.rotation.x = -Math.PI / 2;
        edge.position.set(rx + off, 0.05, sc);
        cityGroup.add(edge);
      });
    });
  }

  // 5 East-West expressways & cross avenues — each road style visually distinct!
  const sortedX = [...ROAD_X_LINES].sort((a, b) => a - b);
  const ewIntervals: Array<[number, number]> = [];
  let prevX = -ROAD_EXTENT_X;
  for (const rx of sortedX) {
    if (rx - 11 > prevX) ewIntervals.push([prevX, rx - 11]);
    prevX = rx + 11;
  }
  if (ROAD_EXTENT_X > prevX) ewIntervals.push([prevX, ROAD_EXTENT_X]);

  for (const rz of ROAD_Z_LINES) {
    const style = getRoadStyle('x', rz);
    const roadMesh = new THREE.Mesh(
      new THREE.PlaneGeometry(ROAD_WIDTH, ROAD_EXTENT_X * 2),
      roadMaterialsEW[style]
    );
    roadMesh.rotation.x = -Math.PI / 2;
    roadMesh.rotation.z = Math.PI / 2;
    roadMesh.position.set(0, 0.035, rz);
    roadMesh.receiveShadow = true;
    cityGroup.add(roadMesh);

    const centerMat = style === 'ring_tarmac' ? cyanLineMat : style === 'city_boulevard' ? dashMat : yellowMat;
    ewIntervals.forEach(([x0, x1]) => {
      const len = x1 - x0;
      const sc = (x0 + x1) / 2;
      [-0.24, 0.24].forEach((off) => {
        const line = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.18), centerMat);
        line.rotation.x = -Math.PI / 2;
        line.position.set(sc, 0.052, rz + off);
        cityGroup.add(line);
      });
      [-(ROAD_HALF - 0.34), ROAD_HALF - 0.34].forEach((off) => {
        const edge = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.22), dashMat);
        edge.rotation.x = -Math.PI / 2;
        edge.position.set(sc, 0.052, rz + off);
        cityGroup.add(edge);
      });
    });
  }

  // Crisp dashed white lane dividers (±3.85m) separating left/fast & right/slow lanes on every carriageway
  const laneDashTransforms: Array<{ x: number; y: number; z: number; rotY: number }> = [];
  for (const rx of ROAD_X_LINES) {
    for (const [z0, z1] of nsIntervals) {
      for (let z = z0 + 6; z <= z1 - 6; z += 11) {
        laneDashTransforms.push({ x: rx - 3.85, y: 0.051, z, rotY: 0 });
        laneDashTransforms.push({ x: rx + 3.85, y: 0.051, z, rotY: 0 });
      }
    }
  }
  for (const rz of ROAD_Z_LINES) {
    for (const [x0, x1] of ewIntervals) {
      for (let x = x0 + 6; x <= x1 - 6; x += 11) {
        laneDashTransforms.push({ x, y: 0.053, z: rz - 3.85, rotY: Math.PI / 2 });
        laneDashTransforms.push({ x, y: 0.053, z: rz + 3.85, rotY: Math.PI / 2 });
      }
    }
  }
  if (laneDashTransforms.length > 0) {
    const dashGeo = new THREE.PlaneGeometry(0.16, 4.4);
    dashGeo.rotateX(-Math.PI / 2);
    const dashInst = new THREE.InstancedMesh(dashGeo, dashMat, laneDashTransforms.length);
    const dObj = new THREE.Object3D();
    for (let i = 0; i < laneDashTransforms.length; i++) {
      const t = laneDashTransforms[i];
      dObj.position.set(t.x, t.y, t.z);
      dObj.rotation.set(0, t.rotY, 0);
      dObj.updateMatrix();
      dashInst.setMatrixAt(i, dObj.matrix);
    }
    dashInst.instanceMatrix.needsUpdate = true;
    cityGroup.add(dashInst);
  }

  // Crosswalks & Traffic Signals at every intersection
  const signalMap = new Map<string, IntersectionSignalRigs>();
  for (const node of INTERSECTIONS) {
    // 4 crosswalk strips
    const cwOffsets: Array<[number, number, number]> = [
      [0, -ROAD_HALF - 1.2, 0],
      [0, ROAD_HALF + 1.2, 0],
      [-ROAD_HALF - 1.2, 0, Math.PI / 2],
      [ROAD_HALF + 1.2, 0, Math.PI / 2],
    ];
    cwOffsets.forEach(([ox, oz, rot]) => {
      const cw = new THREE.Mesh(new THREE.PlaneGeometry(ROAD_WIDTH - 1.4, 2.2), crosswalkMat);
      cw.rotation.x = -Math.PI / 2;
      cw.rotation.z = rot;
      cw.position.set(node.x + ox, 0.056, node.z + oz);
      cityGroup.add(cw);
    });

    // Stop lines for right-hand traffic
    const stopN = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.45), dashMat);
    stopN.rotation.x = -Math.PI / 2;
    stopN.position.set(node.x + 3.8, 0.058, node.z + ROAD_HALF + 2.6);
    cityGroup.add(stopN);

    const stopS = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.45), dashMat);
    stopS.rotation.x = -Math.PI / 2;
    stopS.position.set(node.x - 3.8, 0.058, node.z - ROAD_HALF - 2.6);
    cityGroup.add(stopS);

    const stopE = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 7.2), dashMat);
    stopE.rotation.x = -Math.PI / 2;
    stopE.position.set(node.x - ROAD_HALF - 2.6, 0.058, node.z + 3.8);
    cityGroup.add(stopE);

    const stopW = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 7.2), dashMat);
    stopW.rotation.x = -Math.PI / 2;
    stopW.position.set(node.x + ROAD_HALF + 2.6, 0.058, node.z - 3.8);
    cityGroup.add(stopW);

    // Clean corner-mounted poles extending over their respective traffic lane:
    // Pole at NE corner (+x, -z) reaches West (-X) over Northbound lane, lenses face South (+Z)
    const sigNB = createCornerSignal(node.x + ROAD_HALF + 1.0, node.z - ROAD_HALF - 1.0, 'NB');
    cityGroup.add(sigNB.group);
    // Pole at SW corner (-x, +z) reaches East (+X) over Southbound lane, lenses face North (-Z)
    const sigSB = createCornerSignal(node.x - ROAD_HALF - 1.0, node.z + ROAD_HALF + 1.0, 'SB');
    cityGroup.add(sigSB.group);
    // Pole at SE corner (+x, +z) reaches North (-Z) over Eastbound lane, lenses face West (-X)
    const sigEB = createCornerSignal(node.x + ROAD_HALF + 1.0, node.z + ROAD_HALF + 1.0, 'EB');
    cityGroup.add(sigEB.group);
    // Pole at NW corner (-x, -z) reaches South (+Z) over Westbound lane, lenses face East (+X)
    const sigWB = createCornerSignal(node.x - ROAD_HALF - 1.0, node.z - ROAD_HALF - 1.0, 'WB');
    cityGroup.add(sigWB.group);

    signalMap.set(node.id, {
      nsRigs: [sigNB.rig, sigSB.rig],
      ewRigs: [sigEB.rig, sigWB.rig],
    });
  }

  // Buildings & Landmarks
  let hospitalMarker: HospitalMarkerRig = {
    ringMesh: new THREE.Mesh(),
    beaconMesh: new THREE.Mesh(),
  };

  for (const b of BUILDINGS) {
    if (b.kind === 'hospital') {
      const h = buildHospital(b, textures);
      cityGroup.add(h.group);
      hospitalMarker = h.marker;
    } else if (b.kind === 'park') {
      const parkGrass = new THREE.Mesh(
        new THREE.BoxGeometry(b.w, 0.24, b.d),
        new THREE.MeshStandardMaterial({ color: 0x1b521f, roughness: 0.94 })
      );
      parkGrass.position.set(b.x, 0.12, b.z);
      parkGrass.receiveShadow = true;
      cityGroup.add(parkGrass);
      // Decorative fountain pond in center
      const pondRim = new THREE.Mesh(
        new THREE.CylinderGeometry(5.6, 5.9, 0.55, 24),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 })
      );
      pondRim.position.set(b.x, 0.35, b.z);
      cityGroup.add(pondRim);
      const water = new THREE.Mesh(
        new THREE.CylinderGeometry(4.9, 4.9, 0.58, 24),
        new THREE.MeshStandardMaterial({ color: 0x0369a1, roughness: 0.12, metalness: 0.28 })
      );
      water.position.set(b.x, 0.36, b.z);
      cityGroup.add(water);
    } else if (b.kind === 'skyscraper') {
      const mat = new THREE.MeshStandardMaterial({
        map: textures.officeBlue,
        bumpMap: textures.facadeBump,
        bumpScale: 0.08,
        emissive: 0x3b82f6,
        emissiveMap: textures.officeBlue,
        emissiveIntensity: 0.0,
        roughness: 0.3,
        metalness: 0.44,
      });
      windowMats.push(mat);
      const tower = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
      tower.position.set(b.x, b.h / 2, b.z);
      tower.castShadow = true;
      tower.receiveShadow = true;
      cityGroup.add(tower);
      // Crown setback + rooftop HVAC unit
      const crown = new THREE.Mesh(
        new THREE.BoxGeometry(b.w * 0.72, 4.2, b.d * 0.72),
        new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 })
      );
      crown.position.set(b.x, b.h + 2.1, b.z);
      cityGroup.add(crown);
      const hvac = new THREE.Mesh(
        new THREE.BoxGeometry(b.w * 0.24, 1.4, b.d * 0.22),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.6, metalness: 0.4 })
      );
      hvac.position.set(b.x + b.w * 0.14, b.h + 4.9, b.z - b.d * 0.12);
      cityGroup.add(hvac);
      const spire = new THREE.Mesh(
        new THREE.CylinderGeometry(0.18, 0.35, 6.5, 8),
        new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.85, roughness: 0.25 })
      );
      spire.position.set(b.x, b.h + 7.2, b.z);
      cityGroup.add(spire);
      if (b.h > 48) {
        const beacon = new THREE.Mesh(
          new THREE.SphereGeometry(0.42, 8, 6),
          new THREE.MeshBasicMaterial({ color: 0xff2424, toneMapped: false })
        );
        beacon.position.set(b.x, b.h + 10.6, b.z);
        cityGroup.add(beacon);
      }
    } else if (b.kind === 'office') {
      const mat = new THREE.MeshStandardMaterial({
        map: textures.officeWarm,
        bumpMap: textures.facadeBump,
        bumpScale: 0.075,
        emissive: 0xfde68a,
        emissiveMap: textures.officeWarm,
        emissiveIntensity: 0.0,
        roughness: 0.56,
        metalness: 0.16,
      });
      windowMats.push(mat);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
      mesh.position.set(b.x, b.h / 2, b.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      cityGroup.add(mesh);
      const roof = new THREE.Mesh(
        new THREE.BoxGeometry(b.w + 0.5, 0.8, b.d + 0.5),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
      );
      roof.position.set(b.x, b.h + 0.4, b.z);
      cityGroup.add(roof);
      const roofBox = new THREE.Mesh(
        new THREE.BoxGeometry(b.w * 0.28, 1.1, b.d * 0.24),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.3 })
      );
      roofBox.position.set(b.x - b.w * 0.18, b.h + 1.35, b.z + b.d * 0.12);
      cityGroup.add(roofBox);
    } else if (b.kind === 'shop') {
      const mat = new THREE.MeshStandardMaterial({
        map: textures.shopFacade,
        emissive: 0xfef3c7,
        emissiveMap: textures.shopFacade,
        emissiveIntensity: 0.0,
        roughness: 0.74,
        metalness: 0.04,
      });
      windowMats.push(mat);
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
      mesh.position.set(b.x, b.h / 2, b.z);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      cityGroup.add(mesh);
      // Colorful storefront awning
      const awning = new THREE.Mesh(
        new THREE.BoxGeometry(b.w + 0.8, 0.55, b.d + 0.8),
        new THREE.MeshStandardMaterial({ color: b.awningColor ?? '#dc2626', roughness: 0.65 })
      );
      awning.position.set(b.x, 3.6, b.z);
      cityGroup.add(awning);
    } else if (b.kind === 'factory') {
      const mat = new THREE.MeshStandardMaterial({
        map: textures.factoryFacade,
        roughness: 0.78,
        metalness: 0.25,
      });
      const hall = new THREE.Mesh(new THREE.BoxGeometry(b.w, b.h, b.d), mat);
      hall.position.set(b.x, b.h / 2, b.z);
      hall.castShadow = true;
      hall.receiveShadow = true;
      cityGroup.add(hall);
      // Smokestacks
      const stackMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.65, metalness: 0.45 });
      const stripeMat = new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.6 });
      [-b.w * 0.26, b.w * 0.14].forEach((ox) => {
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.3, 12, 12), stackMat);
        stack.position.set(b.x + ox, b.h + 5.8, b.z - b.d * 0.22);
        stack.castShadow = true;
        cityGroup.add(stack);
        const band = new THREE.Mesh(new THREE.CylinderGeometry(1.02, 1.06, 1.4, 12), stripeMat);
        band.position.set(b.x + ox, b.h + 10.2, b.z - b.d * 0.22);
        cityGroup.add(band);
      });
      // Storage silo
      const silo = new THREE.Mesh(
        new THREE.CylinderGeometry(2.6, 2.6, b.h * 0.85, 14),
        new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.4, metalness: 0.55 })
      );
      silo.position.set(b.x + b.w * 0.28, b.h * 0.425, b.z + b.d * 0.22);
      cityGroup.add(silo);
    }
  }

  // ── INSTANCED HIGHWAY CAT-EYE REFLECTOR STUDS (1 draw call) ───────────
  const studPoints: Array<{ x: number; z: number; amber: boolean }> = [];
  for (const rx of ROAD_X_LINES) {
    for (const [z0, z1] of nsIntervals) {
      for (let z = z0 + 14; z < z1 - 14; z += 32) {
        if (Math.abs(z - RIVER_Z) < 65 || Math.abs(z - RAIL_TRACK_Z) < 18) continue;
        studPoints.push({ x: rx, z, amber: true });
        studPoints.push({ x: rx - (ROAD_HALF - 0.65), z, amber: false });
        studPoints.push({ x: rx + (ROAD_HALF - 0.65), z, amber: false });
      }
    }
  }
  if (studPoints.length > 0) {
    const studGeo = new THREE.BoxGeometry(0.18, 0.045, 0.24);
    const studMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const studInst = new THREE.InstancedMesh(studGeo, studMat, studPoints.length);
    const studMat4 = new THREE.Matrix4();
    const amberCol = new THREE.Color(0xfbbf24);
    const whiteCol = new THREE.Color(0xe2e8f0);
    studPoints.forEach((pt, idx) => {
      studMat4.makeTranslation(pt.x, 0.068, pt.z);
      studInst.setMatrixAt(idx, studMat4);
      studInst.setColorAt(idx, pt.amber ? amberCol : whiteCol);
    });
    studInst.instanceMatrix.needsUpdate = true;
    if (studInst.instanceColor) studInst.instanceColor.needsUpdate = true;
    cityGroup.add(studInst);
  }

  // ── LUSH REALISTIC BROADLEAF TREES & ROLLING SUNLIT MEADOW HILLS ───────
  // Helper: normalize non-indexed geometries for clean mergeGeometries()
  const normGeo = (g: THREE.BufferGeometry): THREE.BufferGeometry => {
    const out = g.index ? g.toNonIndexed() : g.clone();
    if (!out.getAttribute('normal')) out.computeVertexNormals();
    if (!out.getAttribute('uv')) {
      const cnt = out.getAttribute('position').count;
      out.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
    }
    return out;
  };

  // Build forked natural bark trunk geometry (main curved stem + 3 spreading limbs)
  const buildForkedTrunkGeo = (height: number, baseR: number, spread: number): THREE.BufferGeometry => {
    const parts: THREE.BufferGeometry[] = [];
    const main = new THREE.CylinderGeometry(baseR * 0.56, baseR, height, 7);
    main.translate(0, height * 0.5, 0);
    parts.push(normGeo(main));
    main.dispose();
    for (let k = 0; k < 3; k++) {
      const ang = (k / 3) * Math.PI * 2 + 0.4;
      const limbLen = height * 0.58;
      const limb = new THREE.CylinderGeometry(baseR * 0.2, baseR * 0.38, limbLen, 5);
      limb.translate(0, limbLen * 0.5, 0);
      limb.rotateZ(0.46 + spread * 0.22);
      limb.rotateY(ang);
      limb.translate(0, height * 0.72, 0);
      parts.push(normGeo(limb));
      limb.dispose();
    }
    const merged = mergeGeometries(parts, false);
    parts.forEach((p) => p.dispose());
    return merged!;
  };

  // Build lush feathery broadleaf canopy from angled intersecting leaf-cluster alpha cards
  const buildLeafyCrownGeo = (
    centerY: number,
    radX: number,
    radY: number,
    cardSize: number,
    cardCount: number,
    seedInit: number
  ): THREE.BufferGeometry => {
    let seed = seedInit;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const cards: THREE.BufferGeometry[] = [];
    const base = new THREE.PlaneGeometry(cardSize, cardSize);
    const euler = new THREE.Euler();
    const quat = new THREE.Quaternion();
    const mat4 = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const scl = new THREE.Vector3();

    for (let cIdx = 0; cIdx < cardCount; cIdx++) {
      const card = normGeo(base);
      const golden = Math.acos(1 - 2 * ((cIdx + 0.5) / cardCount));
      const theta = Math.PI * (1 + Math.sqrt(5)) * cIdx + rand() * 0.4;
      const rFrac = 0.28 + 0.68 * rand();
      pos.set(
        Math.sin(golden) * Math.cos(theta) * radX * rFrac,
        centerY + Math.cos(golden) * radY * rFrac,
        Math.sin(golden) * Math.sin(theta) * radX * rFrac
      );
      // Tilt cards outward and skyward for soft billowing layered silhouette from every angle
      euler.set((rand() - 0.5) * 1.15, theta + rand() * Math.PI, (rand() - 0.5) * 0.9);
      quat.setFromEuler(euler);
      const s = 0.78 + rand() * 0.46;
      scl.set(s, s, 1);
      mat4.compose(pos, quat, scl);
      card.applyMatrix4(mat4);
      cards.push(card);
    }
    base.dispose();
    const merged = mergeGeometries(cards, false);
    cards.forEach((p) => p.dispose());
    return merged!;
  };

  // Sculpted gentle rolling meadow hills surrounding the outer perimeter (leaving river channel open!)
  const sampleHillHeight = (x: number, z: number): number => {
    const dx = Math.max(0, Math.abs(x) - (WORLD_BOUND_X + 24));
    const dz = Math.max(0, Math.abs(z) - (WORLD_BOUND_Z + 38));
    const edgeDist = Math.hypot(dx, dz);
    if (edgeDist <= 0.1) return 0;
    const ramp = Math.min(1, edgeDist / 135);
    const smoothRamp = ramp * ramp * (3 - 2 * ramp);
    const riverDist = Math.abs(z - RIVER_Z);
    const riverCut = riverDist < 48 ? Math.max(0, (riverDist - 24) / 24) : 1;
    const waves =
      26 +
      Math.sin(x * 0.0095 + z * 0.006) * 16 +
      Math.cos(z * 0.0085 - x * 0.005) * 14 +
      Math.sin((x + z) * 0.017) * 6;
    return Math.max(0, waves * smoothRamp * riverCut);
  };

  const hillSegX = 56;
  const hillSegZ = 72;
  const hillGeo = new THREE.PlaneGeometry(1950, 2750, hillSegX, hillSegZ);
  hillGeo.rotateX(-Math.PI / 2);
  const hPos = hillGeo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < hPos.count; i++) {
    const vx = hPos.getX(i);
    const vz = hPos.getZ(i);
    const vy = sampleHillHeight(vx, vz);
    hPos.setY(i, vy > 0.05 ? vy : -0.45); // tuck gently beneath city ground slab
  }
  hillGeo.computeVertexNormals();
  const hillMat = new THREE.MeshStandardMaterial({
    map: textures.grass,
    color: 0x457d2c,
    roughness: 0.94,
    metalness: 0.0,
  });
  const hillMesh = new THREE.Mesh(hillGeo, hillMat);
  hillMesh.receiveShadow = false;
  hillMesh.castShadow = false;
  cityGroup.add(hillMesh);

  // Collect city roadside/park trees + rolling hillside forest groves
  interface RichTreeItem {
    x: number;
    y: number;
    z: number;
    scale: number;
    variant: 'tall' | 'wide';
    rotY: number;
    tint: number;
  }
  const tallPalette = [0x2d6e26, 0x387d2c, 0x225a21, 0x438a33, 0x296326];
  const widePalette = [0x184d1b, 0x1e5c22, 0x143e16, 0x266b25, 0x1a541f];

  const tallTrees: RichTreeItem[] = [];
  const wideTrees: RichTreeItem[] = [];

  const cityTrees = getTreePlacements();
  cityTrees.forEach((t, i) => {
    const variant: 'tall' | 'wide' = i % 3 === 0 ? 'tall' : 'wide';
    const item: RichTreeItem = {
      x: t.x,
      y: 0,
      z: t.z,
      scale: t.scale * (variant === 'tall' ? 1.05 : 1.0),
      variant,
      rotY: (i * 2.13) % (Math.PI * 2),
      tint:
        variant === 'tall'
          ? tallPalette[i % tallPalette.length]
          : widePalette[i % widePalette.length],
    };
    if (variant === 'tall') tallTrees.push(item);
    else wideTrees.push(item);
  });

  // Scatter lush forested groves across the surrounding rolling sunlit hills
  let hSeed = 9007;
  const hRand = () => {
    hSeed = (hSeed * 16807) % 2147483647;
    return (hSeed - 1) / 2147483646;
  };
  for (let i = 0; i < 230; i++) {
    const band = i % 4;
    let hx = 0;
    let hz = 0;
    if (band === 0) {
      hx = WORLD_BOUND_X + 58 + hRand() * 290;
      hz = (hRand() - 0.5) * 1850;
    } else if (band === 1) {
      hx = -(WORLD_BOUND_X + 58 + hRand() * 290);
      hz = (hRand() - 0.5) * 1850;
    } else if (band === 2) {
      hx = (hRand() - 0.5) * 980;
      hz = -(WORLD_BOUND_Z + 70 + hRand() * 240);
    } else {
      hx = (hRand() - 0.5) * 980;
      hz = WORLD_BOUND_Z + 70 + hRand() * 240;
    }
    if (Math.abs(hz - RIVER_Z) < 42) continue;
    const hy = sampleHillHeight(hx, hz);
    if (hy < 1.2) continue;
    const variant: 'tall' | 'wide' = hRand() > 0.48 ? 'tall' : 'wide';
    const item: RichTreeItem = {
      x: hx,
      y: hy - 0.35,
      z: hz,
      scale: 1.5 + hRand() * 1.35,
      variant,
      rotY: hRand() * Math.PI * 2,
      tint:
        variant === 'tall'
          ? tallPalette[Math.floor(hRand() * tallPalette.length)]
          : widePalette[Math.floor(hRand() * widePalette.length)],
    };
    if (variant === 'tall') tallTrees.push(item);
    else wideTrees.push(item);
  }

  const barkMat = new THREE.MeshStandardMaterial({ color: 0x5c422c, roughness: 0.94 });
  const leafMat = new THREE.MeshStandardMaterial({
    map: textures.leafCluster,
    color: 0xffffff,
    alphaTest: 0.4,
    side: THREE.DoubleSide,
    roughness: 0.84,
    metalness: 0.0,
  });

  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();

  // Variant 1: Tall sunlit poplar/lime-green leafy trees
  if (tallTrees.length > 0) {
    const tTrunkGeo = buildForkedTrunkGeo(3.6, 0.34, 0.3);
    const tCrownGeo = buildLeafyCrownGeo(5.6, 2.35, 3.6, 3.2, 22, 101);
    const tTrunks = new THREE.InstancedMesh(tTrunkGeo, barkMat, tallTrees.length);
    const tCrowns = new THREE.InstancedMesh(tCrownGeo, leafMat, tallTrees.length);
    tTrunks.castShadow = false;
    tTrunks.receiveShadow = true;
    tCrowns.castShadow = false;
    tCrowns.receiveShadow = false;
    tallTrees.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      tTrunks.setMatrixAt(i, dummy.matrix);
      tCrowns.setMatrixAt(i, dummy.matrix);
      colorTmp.setHex(t.tint);
      tCrowns.setColorAt(i, colorTmp);
    });
    tTrunks.computeBoundingSphere();
    tCrowns.computeBoundingSphere();
    cityGroup.add(tTrunks);
    cityGroup.add(tCrowns);
  }

  // Variant 2: Wide billowing emerald/forest shade dome trees
  if (wideTrees.length > 0) {
    const wTrunkGeo = buildForkedTrunkGeo(2.8, 0.42, 0.95);
    const wCrownGeo = buildLeafyCrownGeo(4.4, 3.55, 2.25, 3.5, 24, 202);
    const wTrunks = new THREE.InstancedMesh(wTrunkGeo, barkMat, wideTrees.length);
    const wCrowns = new THREE.InstancedMesh(wCrownGeo, leafMat, wideTrees.length);
    wTrunks.castShadow = false;
    wTrunks.receiveShadow = true;
    wCrowns.castShadow = false;
    wCrowns.receiveShadow = false;
    wideTrees.forEach((t, i) => {
      dummy.position.set(t.x, t.y, t.z);
      dummy.rotation.set(0, t.rotY, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      wTrunks.setMatrixAt(i, dummy.matrix);
      wCrowns.setMatrixAt(i, dummy.matrix);
      colorTmp.setHex(t.tint);
      wCrowns.setColorAt(i, colorTmp);
    });
    wTrunks.computeBoundingSphere();
    wCrowns.computeBoundingSphere();
    cityGroup.add(wTrunks);
    cityGroup.add(wCrowns);
  }

  // Soft dark ground contact shadow discs under all city trees (1 draw call, zero shadow-map stall!)
  if (cityTrees.length > 0) {
    const treeAoGeo = new THREE.PlaneGeometry(7.2, 7.2);
    treeAoGeo.rotateX(-Math.PI / 2);
    const treeAoMat = new THREE.MeshBasicMaterial({
      map: textures.contactShadow,
      transparent: true,
      opacity: 0.46,
      depthWrite: false,
    });
    const treeAos = new THREE.InstancedMesh(treeAoGeo, treeAoMat, cityTrees.length);
    cityTrees.forEach((t, i) => {
      dummy.position.set(t.x + 0.6, 0.04, t.z + 0.5);
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(t.scale);
      dummy.updateMatrix();
      treeAos.setMatrixAt(i, dummy.matrix);
    });
    treeAos.computeBoundingSphere();
    cityGroup.add(treeAos);
  }


  // Standard Road Blocks, Striped Concrete Jersey Side Barricades & Steel Guardrails (instanced for speed!)
  const rwMat = new THREE.MeshStandardMaterial({ map: textures.barrierRedWhite, roughness: 0.78, metalness: 0.06 });
  const ybMat = new THREE.MeshStandardMaterial({ map: textures.barrierYellowBlack, roughness: 0.78, metalness: 0.06 });
  const medianMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85, metalness: 0.08 });
  const railMetalMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.36, metalness: 0.78 });
  const railPostMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.65 });
  const reflectorMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, emissive: 0xf59e0b, emissiveIntensity: 0.85, roughness: 0.2 });

  const rwItems = ROAD_BARRICADES.filter((b) => b.style === 'jersey_rw');
  const ybItems = ROAD_BARRICADES.filter((b) => b.style === 'jersey_yb');
  const medItems = ROAD_BARRICADES.filter((b) => b.style === 'median');
  const grItems = ROAD_BARRICADES.filter((b) => b.style === 'guardrail');

  // Shared Jersey barrier profile extruded along length (width 0.62, tapered top)
  const jShape = new THREE.Shape();
  jShape.moveTo(-0.31, 0);
  jShape.lineTo(0.31, 0);
  jShape.lineTo(0.24, 0.34);
  jShape.lineTo(0.14, 0.96);
  jShape.lineTo(-0.14, 0.96);
  jShape.lineTo(-0.24, 0.34);
  jShape.closePath();
  const baseJerseyGeo = new THREE.ExtrudeGeometry(jShape, { depth: 1, bevelEnabled: false });
  baseJerseyGeo.translate(0, 0, -0.5);

  if (rwItems.length > 0) {
    const rwInst = new THREE.InstancedMesh(baseJerseyGeo, rwMat, rwItems.length);
    rwInst.castShadow = true;
    rwInst.receiveShadow = true;
    rwItems.forEach((b, i) => {
      dummy.position.set(b.x, 0.04, b.z);
      dummy.rotation.set(0, b.axis === 'x' ? Math.PI / 2 : 0, 0);
      dummy.scale.set(1, 1, b.axis === 'x' ? b.w : b.d);
      dummy.updateMatrix();
      rwInst.setMatrixAt(i, dummy.matrix);
    });
    rwInst.computeBoundingSphere();
    cityGroup.add(rwInst);
  }

  if (ybItems.length > 0) {
    const ybInst = new THREE.InstancedMesh(baseJerseyGeo, ybMat, ybItems.length);
    ybInst.castShadow = true;
    ybInst.receiveShadow = true;
    ybItems.forEach((b, i) => {
      dummy.position.set(b.x, 0.04, b.z);
      dummy.rotation.set(0, b.axis === 'x' ? Math.PI / 2 : 0, 0);
      dummy.scale.set(1, 1, b.axis === 'x' ? b.w : b.d);
      dummy.updateMatrix();
      ybInst.setMatrixAt(i, dummy.matrix);
    });
    ybInst.computeBoundingSphere();
    cityGroup.add(ybInst);
  }

  if (medItems.length > 0) {
    const medBoxGeo = new THREE.BoxGeometry(0.68, 0.6, 1);
    const medInst = new THREE.InstancedMesh(medBoxGeo, medianMat, medItems.length);
    medInst.castShadow = true;
    medInst.receiveShadow = true;

    const studGeo = new THREE.BoxGeometry(0.26, 0.1, 0.34);
    const studInst = new THREE.InstancedMesh(studGeo, reflectorMat, medItems.length * 3);

    const coneGeo = new THREE.ConeGeometry(0.22, 0.56, 10);
    const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
    const coneInst = new THREE.InstancedMesh(coneGeo, coneMat, medItems.length * 2);

    medItems.forEach((b, i) => {
      const len = b.axis === 'x' ? b.w : b.d;
      dummy.position.set(b.x, 0.32, b.z);
      dummy.rotation.set(0, b.axis === 'x' ? Math.PI / 2 : 0, 0);
      dummy.scale.set(1, 1, len);
      dummy.updateMatrix();
      medInst.setMatrixAt(i, dummy.matrix);

      // Amber reflector studs along top of median divider
      [-len * 0.35, 0, len * 0.35].forEach((off, k) => {
        dummy.position.set(b.axis === 'x' ? b.x + off : b.x, 0.67, b.axis === 'z' ? b.z + off : b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        studInst.setMatrixAt(i * 3 + k, dummy.matrix);
      });

      // Safety hazard cones framing both ends of median blocks
      [-len / 2 - 0.85, len / 2 + 0.85].forEach((off, k) => {
        dummy.position.set(b.axis === 'x' ? b.x + off : b.x, 0.3, b.axis === 'z' ? b.z + off : b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        coneInst.setMatrixAt(i * 2 + k, dummy.matrix);
      });
    });
    medInst.computeBoundingSphere();
    studInst.computeBoundingSphere();
    coneInst.computeBoundingSphere();
    cityGroup.add(medInst, studInst, coneInst);
  }

  if (grItems.length > 0) {
    // Metal W-beam guardrails + steel posts
    const beamGeo = new THREE.BoxGeometry(0.14, 0.34, 1);
    const beamInst = new THREE.InstancedMesh(beamGeo, railMetalMat, grItems.length);
    beamInst.castShadow = true;

    const postGeo = new THREE.BoxGeometry(0.12, 0.9, 0.12);
    const postInst = new THREE.InstancedMesh(postGeo, railPostMat, grItems.length * 4);
    postInst.castShadow = true;

    grItems.forEach((b, i) => {
      const len = b.axis === 'x' ? b.w : b.d;
      dummy.position.set(b.x, 0.66, b.z);
      dummy.rotation.set(0, b.axis === 'x' ? Math.PI / 2 : 0, 0);
      dummy.scale.set(1, 1, len);
      dummy.updateMatrix();
      beamInst.setMatrixAt(i, dummy.matrix);

      for (let p = 0; p < 4; p++) {
        const off = -len * 0.44 + p * (len * 0.293);
        dummy.position.set(b.axis === 'x' ? b.x + off : b.x, 0.46, b.axis === 'z' ? b.z + off : b.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        postInst.setMatrixAt(i * 4 + p, dummy.matrix);
      }
    });
    beamInst.computeBoundingSphere();
    postInst.computeBoundingSphere();
    cityGroup.add(beamInst, postInst);
  }

  // Modern instanced city streetlights/lampposts with ultra-soft glowing pools (NO harsh triangle cones!)
  const streetLights = getStreetlightPlacements();
  const streetLampMat = new THREE.MeshStandardMaterial({
    color: 0xfffbeb,
    emissive: 0xfde047,
    emissiveIntensity: 0.2,
    roughness: 0.18,
  });

  // Soft radial light pool texture so warm circular pools glow cleanly in the middle of dark roads
  const poolCanvas = document.createElement('canvas');
  poolCanvas.width = 256;
  poolCanvas.height = 256;
  const pCtx = poolCanvas.getContext('2d')!;
  const pGrad = pCtx.createRadialGradient(128, 128, 6, 128, 128, 124);
  pGrad.addColorStop(0.0, 'rgba(255, 248, 210, 0.96)');
  pGrad.addColorStop(0.25, 'rgba(254, 232, 138, 0.62)');
  pGrad.addColorStop(0.55, 'rgba(253, 210, 90, 0.22)');
  pGrad.addColorStop(0.85, 'rgba(245, 190, 66, 0.04)');
  pGrad.addColorStop(1.0, 'rgba(245, 190, 66, 0.0)');
  pCtx.fillStyle = pGrad;
  pCtx.fillRect(0, 0, 256, 256);
  const poolTex = new THREE.CanvasTexture(poolCanvas);
  poolTex.colorSpace = THREE.SRGBColorSpace;

  // Ultra-soft radial halo placed right beneath the lamp head (no triangular beam!)
  const haloCanvas = document.createElement('canvas');
  haloCanvas.width = 128;
  haloCanvas.height = 128;
  const lhCtx = haloCanvas.getContext('2d')!;
  const lhGrad = lhCtx.createRadialGradient(64, 64, 4, 64, 64, 60);
  lhGrad.addColorStop(0.0, 'rgba(255, 252, 224, 0.95)');
  lhGrad.addColorStop(0.32, 'rgba(254, 234, 140, 0.45)');
  lhGrad.addColorStop(1.0, 'rgba(254, 234, 140, 0.0)');
  lhCtx.fillStyle = lhGrad;
  lhCtx.fillRect(0, 0, 128, 128);
  const lampHaloTex = new THREE.CanvasTexture(haloCanvas);
  lampHaloTex.colorSpace = THREE.SRGBColorSpace;

  const streetConeMat = new THREE.MeshBasicMaterial({
    map: lampHaloTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const streetPoolMat = new THREE.MeshBasicMaterial({
    map: poolTex,
    transparent: true,
    opacity: 0.0,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });

  if (streetLights.length > 0) {
    const slPoleGeo = new THREE.CylinderGeometry(0.11, 0.16, 7.2, 8);
    slPoleGeo.translate(0, 3.6, 0);
    const slArmGeo = new THREE.BoxGeometry(2.5, 0.13, 0.14);
    slArmGeo.translate(1.2, 7.12, 0);
    const slHeadGeo = new THREE.BoxGeometry(0.86, 0.16, 0.42);
    slHeadGeo.translate(2.35, 7.02, 0);
    // Horizontal soft glow halo right under the LED head (zero triangle cone!)
    const slHaloGeo = new THREE.PlaneGeometry(3.2, 3.2);
    slHaloGeo.rotateX(-Math.PI / 2);
    slHaloGeo.translate(2.35, 6.86, 0);
    // Large soft warm pool illuminating the center of the dark road
    const slPoolGeo = new THREE.PlaneGeometry(20.5, 20.5);
    slPoolGeo.rotateX(-Math.PI / 2);
    slPoolGeo.translate(3.0, 0.062, 0);

    const slMetalMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.42, metalness: 0.78 });

    const slPoles = new THREE.InstancedMesh(slPoleGeo, slMetalMat, streetLights.length);
    const slArms = new THREE.InstancedMesh(slArmGeo, slMetalMat, streetLights.length);
    const slHeads = new THREE.InstancedMesh(slHeadGeo, streetLampMat, streetLights.length);
    const slHalos = new THREE.InstancedMesh(slHaloGeo, streetConeMat, streetLights.length);
    const slPools = new THREE.InstancedMesh(slPoolGeo, streetPoolMat, streetLights.length);
    slPoles.castShadow = true;

    streetLights.forEach((p, i) => {
      dummy.position.set(p.x, 0, p.z);
      dummy.rotation.set(0, p.rotY, 0);
      dummy.scale.setScalar(1);
      dummy.updateMatrix();
      slPoles.setMatrixAt(i, dummy.matrix);
      slArms.setMatrixAt(i, dummy.matrix);
      slHeads.setMatrixAt(i, dummy.matrix);
      slHalos.setMatrixAt(i, dummy.matrix);
      slPools.setMatrixAt(i, dummy.matrix);
    });
    slPoles.computeBoundingSphere();
    slArms.computeBoundingSphere();
    slHeads.computeBoundingSphere();
    slHalos.computeBoundingSphere();
    slPools.computeBoundingSphere();
    cityGroup.add(slPoles, slArms, slHeads, slHalos, slPools);
  }

  // Guard rail/concrete walls around rectangular outer world bounds (±WORLD_BOUND_X, ±WORLD_BOUND_Z)
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 });
  const wallN = new THREE.Mesh(new THREE.BoxGeometry(WORLD_BOUND_X * 2 + 12, 1.5, 1.6), curbMat);
  wallN.position.set(0, 0.75, -WORLD_BOUND_Z);
  cityGroup.add(wallN);
  const wallS = wallN.clone();
  wallS.position.set(0, 0.75, WORLD_BOUND_Z);
  cityGroup.add(wallS);
  const wallW = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.5, WORLD_BOUND_Z * 2 + 12), curbMat);
  wallW.position.set(-WORLD_BOUND_X, 0.75, 0);
  cityGroup.add(wallW);
  const wallE = wallW.clone();
  wallE.position.set(WORLD_BOUND_X, 0.75, 0);
  cityGroup.add(wallE);

  // East-West Railway Line, Level Crossings, Boom Gates & Express Passenger Train
  const railRig = buildRailwaySystem(cityGroup);

  // Scenic River Corridor & Twin Steel-Arch Highway Bridges
  buildRiverAndArchBridges(cityGroup);

  // Monumental Elevated Express Flyover Overpass crossing high above both highways
  buildExpressFlyover(cityGroup);

  // Sweeping Curved J-Turn Slip Ramps & Marked Highway U-Turn Bays
  buildJTurnRampsAndUTurns(cityGroup, roadMat);

  // Prominent Striped Road Blockers with hazard cones & amber beacons
  buildRoadBlockers(cityGroup, textures);

  // Roadside Traffic Police Checkpoints (flashing cruisers + waving officers)
  const policeRig = buildPoliceCheckpoints(cityGroup, textures);

  // Roadside Diesel Petrol Pump Stations (open pull-in bays + glowing canopy & dispensers)
  const fuelZoneRings = buildFuelStations(cityGroup);

  // Main Taxi & Ambulance 101 Stand beside East Highway South
  const { standZoneRing, standAmbulanceRig } = buildTaxiAndAmbulanceStand(cityGroup, textures);

  // High-Contrast Roadside Traffic Signboards (Speed Limit, Road Block, School Bus, U-Turn, Flyover, Rail)
  buildRoadSignboards(cityGroup, textures);

  // Patient Marker
  const patientMarker = createPatientMarker();
  cityGroup.add(patientMarker.group);

  void BUILDING_COLLIDERS;

  return {
    cityGroup,
    signalMap,
    hospitalMarker,
    patientMarker,
    nightRig: {
      streetLampMat,
      streetConeMat,
      streetPoolMat,
      windowMats,
    },
    railRig,
    policeRig,
    fuelZoneRings,
    standZoneRing,
    standAmbulanceRig,
  };
}

// ── ROADSIDE DIESEL PETROL PUMP STATIONS ─────────────────────────────────
function buildFuelStations(cityGroup: THREE.Group): THREE.Mesh[] {
  const rings: THREE.Mesh[] = [];

  // Crisp glowing canopy fascia texture
  const fCanvas = document.createElement('canvas');
  fCanvas.width = 512;
  fCanvas.height = 128;
  const fctx = fCanvas.getContext('2d')!;
  fctx.fillStyle = '#047857';
  fctx.fillRect(0, 0, 512, 128);
  fctx.fillStyle = '#facc15';
  fctx.fillRect(0, 102, 512, 26);
  fctx.fillRect(0, 0, 512, 12);
  fctx.fillStyle = '#ffffff';
  fctx.font = 'bold 54px sans-serif';
  fctx.textAlign = 'center';
  fctx.textBaseline = 'middle';
  fctx.fillText('DIESEL · PUMP', 256, 58);
  const fasciaTex = new THREE.CanvasTexture(fCanvas);
  fasciaTex.colorSpace = THREE.SRGBColorSpace;

  // Roadside totem sign texture
  const tCanvas = document.createElement('canvas');
  tCanvas.width = 192;
  tCanvas.height = 384;
  const tctx = tCanvas.getContext('2d')!;
  tctx.fillStyle = '#064e3b';
  tctx.fillRect(0, 0, 192, 384);
  tctx.strokeStyle = '#facc15';
  tctx.lineWidth = 10;
  tctx.strokeRect(5, 5, 182, 374);
  tctx.fillStyle = '#facc15';
  tctx.font = 'bold 34px sans-serif';
  tctx.textAlign = 'center';
  tctx.fillText('DIESEL', 96, 66);
  tctx.fillStyle = '#ffffff';
  tctx.font = 'bold 30px sans-serif';
  tctx.fillText('FULL', 96, 140);
  tctx.fillStyle = '#34d399';
  tctx.font = 'bold 46px sans-serif';
  tctx.fillText('40', 96, 224);
  tctx.fillStyle = '#fef08a';
  tctx.font = 'bold 24px sans-serif';
  tctx.fillText('TOKENS', 96, 274);
  tctx.fillStyle = '#10b981';
  tctx.fillRect(28, 306, 136, 48);
  tctx.fillStyle = '#022c22';
  tctx.font = 'bold 26px sans-serif';
  tctx.fillText('OPEN', 96, 338);
  const totemTex = new THREE.CanvasTexture(tCanvas);
  totemTex.colorSpace = THREE.SRGBColorSpace;

  const apronMat = new THREE.MeshStandardMaterial({ color: 0x1b222d, roughness: 0.86, metalness: 0.08 });
  const islandMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.65 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x065f46, roughness: 0.42, metalness: 0.2 });
  const fasciaMat = new THREE.MeshBasicMaterial({ map: fasciaTex });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.35, metalness: 0.3 });
  const pumpBodyMat = new THREE.MeshStandardMaterial({ color: 0x059669, roughness: 0.38, metalness: 0.25 });
  const pumpTopMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.32 });
  const pumpScreenMat = new THREE.MeshBasicMaterial({ color: 0x34d399, toneMapped: false });
  const lightStripMat = new THREE.MeshBasicMaterial({ color: 0xfefce8, toneMapped: false });
  const ringMat = new THREE.MeshBasicMaterial({
    color: 0x10b981,
    transparent: true,
    opacity: 0.72,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const totemMat = new THREE.MeshBasicMaterial({ map: totemTex });

  for (const fs of FUEL_STATIONS) {
    const sg = new THREE.Group();

    // Concrete pull-in driveway pad connecting smoothly to highway shoulder
    const apron = new THREE.Mesh(new THREE.BoxGeometry(26, 0.06, 26), apronMat);
    apron.position.set(fs.x, 0.03, fs.z);
    apron.receiveShadow = true;
    sg.add(apron);

    // Wide high canopy sitting over BOTH pull-in lane and dispenser island
    const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(16.5, 0.75, 19.5), roofMat);
    canopyRoof.position.set(fs.x, 5.85, fs.z);
    sg.add(canopyRoof);

    // Glowing DIESEL · PUMP fascia on all 4 edges
    const fasciaLong = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 19.7), fasciaMat);
    fasciaLong.position.set(fs.x - fs.side * 8.28, 5.85, fs.z);
    sg.add(fasciaLong);
    const fasciaBack = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.05, 19.7), fasciaMat);
    fasciaBack.position.set(fs.x + fs.side * 8.28, 5.85, fs.z);
    sg.add(fasciaBack);
    [-9.8, 9.8].forEach((fz) => {
      const fasciaEnd = new THREE.Mesh(new THREE.BoxGeometry(16.7, 1.05, 0.16), fasciaMat);
      fasciaEnd.position.set(fs.x, 5.85, fs.z + fz);
      sg.add(fasciaEnd);
    });

    // Overhead bright canopy LED light strips (visible day & night)
    [-4.5, 0, 4.5].forEach((lz) => {
      const strip = new THREE.Mesh(new THREE.BoxGeometry(12.5, 0.12, 0.5), lightStripMat);
      strip.position.set(fs.x, 5.42, fs.z + lz);
      sg.add(strip);
    });

    // Support pillars tucked safely on the outer dispenser island so driving lane stays wide open
    const islandX = fs.x + fs.side * 5.8;
    [-6.6, 6.6].forEach((pz) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.68, 5.55, 0.68), pillarMat);
      col.position.set(islandX, 2.78, fs.z + pz);
      sg.add(col);
    });

    // Raised concrete pump island + 2 Diesel dispenser pumps
    const island = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 15.2), islandMat);
    island.position.set(islandX, 0.12, fs.z);
    sg.add(island);

    [-3.2, 3.2].forEach((dz) => {
      const pump = new THREE.Mesh(new THREE.BoxGeometry(1.15, 2.15, 0.92), pumpBodyMat);
      pump.position.set(islandX, 1.28, fs.z + dz);
      sg.add(pump);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.24, 1.0), pumpTopMat);
      cap.position.set(islandX, 2.42, fs.z + dz);
      sg.add(cap);
      const screen = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.42, 0.56), pumpScreenMat);
      screen.position.set(islandX, 1.75, fs.z + dz);
      sg.add(screen);
    });

    // Tall roadside DIESEL totem pylon (tucked on outer SE corner for integrated Stand pump so taxi & pump bays stay clear)
    const totem = new THREE.Mesh(new THREE.BoxGeometry(2.8, 6.2, 0.55), totemMat);
    if (fs.id === 'fuel_stand') {
      totem.position.set(fs.x + 10.2, 3.1, fs.z + 23.2);
    } else {
      totem.position.set(fs.x - fs.side * 10.6, 3.1, fs.z + 11.2);
    }
    sg.add(totem);

    // Pulsing glowing emerald ground refueling zone ring
    const ring = new THREE.Mesh(new THREE.RingGeometry(4.4, 5.2, 28), ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(fs.bayX, 0.08, fs.bayZ);
    sg.add(ring);
    rings.push(ring);

    cityGroup.add(sg);
  }

  return rings;
}

// ── AMBULANCE 101 & TAXI STAND (EAST HIGHWAY SOUTH) ───────────────────────
function buildTaxiAndAmbulanceStand(
  cityGroup: THREE.Group,
  textures: ProceduralTextureSet
): { standZoneRing: THREE.Mesh; standAmbulanceRig: StandAmbulanceRig } {
  const sg = new THREE.Group();
  const {
    x: cx,
    z: cz,
    w,
    d,
    bayX,
    bayZ,
    inGateX,
    inGateZ,
    outGateX,
    outGateZ,
    canopyX,
    ambulanceSlots,
    taxiSlots,
  } = TAXI_STAND;

  // 1. Wide concrete stand complex apron spanning highway shoulder to integrated petrol pump (x=148..206)
  const apronMat = new THREE.MeshStandardMaterial({ color: 0x1b222d, roughness: 0.86, metalness: 0.08 });
  const apron = new THREE.Mesh(new THREE.BoxGeometry(w, 0.06, d), apronMat);
  apron.position.set(cx, 0.03, cz);
  apron.receiveShadow = true;
  sg.add(apron);

  // Subtle curb border along outer east/north/south edges (IN & OUT gate openings kept wide open)
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.72 });
  const curbEast = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.18, d), curbMat);
  curbEast.position.set(cx + w / 2 - 0.24, 0.09, cz);
  sg.add(curbEast);
  const curbNorth = new THREE.Mesh(new THREE.BoxGeometry(w - 13.5, 0.18, 0.48), curbMat);
  curbNorth.position.set(cx + 6.75, 0.09, cz - d / 2 + 0.24);
  sg.add(curbNorth);
  const curbSouth = new THREE.Mesh(new THREE.BoxGeometry(w - 13.5, 0.18, 0.48), curbMat);
  curbSouth.position.set(cx + 6.75, 0.09, cz + d / 2 - 0.24);
  sg.add(curbSouth);

  // Roadside tapered SLIP-IN (south) & SLIP-OUT (north) asphalt lanes curving right off East Highway edge (x=148)
  const slipRoadMat = new THREE.MeshStandardMaterial({ color: 0x141a23, roughness: 0.88 });
  const hazardYellowMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const hazardBlackMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });

  // South IN slip-in ramp tapering smoothly from highway shoulder (x=148, z=462) into IN gate (x=153.5, z=448.5)
  const inSlip = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.055, 16.5), slipRoadMat);
  inSlip.position.set(151.0, 0.028, 455.5);
  inSlip.rotation.y = 0.34;
  inSlip.receiveShadow = true;
  sg.add(inSlip);

  // North OUT slip-out ramp tapering smoothly from OUT gate (x=153.5, z=403.5) back onto highway (x=148, z=389)
  const outSlip = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.055, 16.5), slipRoadMat);
  outSlip.position.set(151.0, 0.028, 396.5);
  outSlip.rotation.y = -0.34;
  outSlip.receiveShadow = true;
  sg.add(outSlip);

  // Painted emerald IN curve chevrons & amber OUT curve chevrons along the roadside slip ramps
  const slipGreenMat = new THREE.MeshBasicMaterial({ color: 0x34d399 });
  const slipAmberMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24 });
  for (let i = 0; i < 4; i++) {
    const t = i / 3;
    const inDash = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 2.1), slipGreenMat);
    inDash.position.set(148.6 + t * 4.6, 0.068, 461.5 - t * 11.5);
    inDash.rotation.y = 0.36;
    sg.add(inDash);

    const outDash = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 2.1), slipAmberMat);
    outDash.position.set(153.2 - t * 4.6, 0.068, 401.5 - t * 11.5);
    outDash.rotation.y = -0.36;
    sg.add(outDash);
  }

  // Landscaped raised roadside divider island separating East Highway lane from parked stand bays
  const island = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.28, 25), curbMat);
  island.position.set(148.55, 0.14, cz);
  sg.add(island);
  // Hazard yellow/black end caps on the roadside divider island
  [-12.6, 12.6].forEach((oz, idx) => {
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.3, 12), idx === 0 ? hazardYellowMat : slipGreenMat);
    cap.position.set(148.55, 0.15, cz + oz);
    sg.add(cap);
    const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.32, 12), hazardBlackMat);
    ring.position.set(148.55, 0.15, cz + oz);
    sg.add(ring);
  });

  // 4 sleek illuminated stand lamp poles lighting the roadside divider & slip lanes
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.5 });
  const bulbMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, toneMapped: false });
  [
    [148.55, cz - 9.5],
    [148.55, cz + 9.5],
    [159.4, 412.5],
    [159.4, 439.5],
  ].forEach(([lx, lz]) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.12, 5.2, 8), poleMat);
    pole.position.set(lx, 2.6, lz);
    sg.add(pole);
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 0.36), bulbMat);
    lamp.position.set(lx + 0.3, 5.22, lz);
    sg.add(lamp);
  });

  // Painted roadside "AMBULANCE 101" ground stencil right ahead of the launch bay
  const ambFloorCanvas = document.createElement('canvas');
  ambFloorCanvas.width = 256;
  ambFloorCanvas.height = 128;
  const afctx = ambFloorCanvas.getContext('2d')!;
  afctx.clearRect(0, 0, 256, 128);
  afctx.fillStyle = 'rgba(56, 189, 248, 0.9)';
  afctx.font = 'bold 34px sans-serif';
  afctx.textAlign = 'center';
  afctx.textBaseline = 'middle';
  afctx.fillText('AMBULANCE', 128, 44);
  afctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  afctx.font = 'bold 48px sans-serif';
  afctx.fillText('101', 128, 92);
  const ambFloorTex = new THREE.CanvasTexture(ambFloorCanvas);
  ambFloorTex.colorSpace = THREE.SRGBColorSpace;
  const ambFloor = new THREE.Mesh(
    new THREE.PlaneGeometry(4.8, 2.6),
    new THREE.MeshBasicMaterial({ map: ambFloorTex, transparent: true, depthWrite: false })
  );
  ambFloor.rotation.x = -Math.PI / 2;
  ambFloor.position.set(bayX, 0.079, bayZ - 7.8);
  sg.add(ambFloor);

  // 2. Painted bay markings: yellow taxi slots, cyan Ambulance 101 bay, green IN arrows & amber OUT arrows
  const yellowPaintMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  const ambPaintMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
  const greenPaintMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
  const orangePaintMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b });

  // 10 Ambulance bays (z=401..451, 5m spacing) & 5 Taxi bay dividers at east wing (x=196.5)
  for (let i = 0; i <= 10; i++) {
    const line = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.02, 0.22), ambPaintMat);
    line.position.set(165.8, 0.072, 401.0 + i * 5.0);
    sg.add(line);
  }
  [400.0, 405.0, 410.0, 415.0, 437.5, 442.5, 447.5].forEach((tz) => {
    const tLine = new THREE.Mesh(new THREE.BoxGeometry(5.6, 0.02, 0.2), yellowPaintMat);
    tLine.position.set(196.5, 0.072, tz);
    sg.add(tLine);
  });

  // Painted emerald guide stripes leading right across the stand lane to the integrated Petrol Pump bay
  [-3.8, 3.8].forEach((oz) => {
    const fuelGuide = new THREE.Mesh(new THREE.BoxGeometry(10.5, 0.02, 0.22), greenPaintMat);
    fuelGuide.position.set(179.5, 0.072, cz + oz);
    sg.add(fuelGuide);
  });

  // Ambulance 101 launch bay rectangular frame (open overhead for crystal-clear chase camera view)
  const bayHalfW = 2.9;
  const bayHalfL = 5.4;
  [-bayHalfW, bayHalfW].forEach((ox) => {
    const sideLine = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.02, bayHalfL * 2), ambPaintMat);
    sideLine.position.set(bayX + ox, 0.072, bayZ);
    sg.add(sideLine);
  });
  [-bayHalfL, bayHalfL].forEach((oz) => {
    const endLine = new THREE.Mesh(new THREE.BoxGeometry(bayHalfW * 2 + 0.24, 0.02, 0.24), ambPaintMat);
    endLine.position.set(bayX, 0.072, bayZ + oz);
    sg.add(endLine);
  });

  // Directional ground arrow decals helper (pointing straight North -Z)
  const makeArrowTex = (color: string, label: string) => {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d')!;
    ctx.clearRect(0, 0, 256, 256);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(128, 22);
    ctx.lineTo(208, 118);
    ctx.lineTo(160, 118);
    ctx.lineTo(160, 184);
    ctx.lineTo(96, 184);
    ctx.lineTo(96, 118);
    ctx.lineTo(48, 118);
    ctx.closePath();
    ctx.fill();
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(label, 128, 224);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };
  const inArrowMat = new THREE.MeshBasicMaterial({
    map: makeArrowTex('#34d399', 'IN'),
    transparent: true,
    depthWrite: false,
  });
  const outArrowMat = new THREE.MeshBasicMaterial({
    map: makeArrowTex('#fbbf24', 'OUT'),
    transparent: true,
    depthWrite: false,
  });
  const inArrow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.2), inArrowMat);
  inArrow.rotation.x = -Math.PI / 2;
  inArrow.position.set(inGateX, 0.078, inGateZ - 5.2);
  sg.add(inArrow);
  const outArrow = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 5.2), outArrowMat);
  outArrow.rotation.x = -Math.PI / 2;
  outArrow.position.set(outGateX, 0.078, outGateZ + 5.2);
  sg.add(outArrow);

  // 3. Dedicated Overhead IN & OUT Gate Gantry Arches (5.7m tall clearance so Ambulance passes effortlessly!)
  const makeGateSignTex = (bg: string, border: string, title: string, sub: string) => {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const ctx = c.getContext('2d')!;
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = border;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, 502, 118);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 54px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 256, 48);
    ctx.fillStyle = border;
    ctx.font = 'bold 28px sans-serif';
    ctx.fillText(sub, 256, 94);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  };

  const buildGateArch = (gx: number, gz: number, bg: string, accent: string, title: string, sub: string, colColor: number) => {
    const colMat = new THREE.MeshStandardMaterial({ color: colColor, roughness: 0.35, metalness: 0.35 });
    const signMat = new THREE.MeshBasicMaterial({ map: makeGateSignTex(bg, accent, title, sub) });
    const archH = 5.75;
    const span = 10.6;
    [-span / 2, span / 2].forEach((ox) => {
      const col = new THREE.Mesh(new THREE.BoxGeometry(0.55, archH, 0.55), colMat);
      col.position.set(gx + ox, archH / 2, gz);
      sg.add(col);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(span + 0.65, 1.35, 0.52), signMat);
    beam.position.set(gx, archH + 0.35, gz);
    sg.add(beam);
    const cap = new THREE.Mesh(new THREE.BoxGeometry(span + 0.8, 0.16, 0.72), colMat);
    cap.position.set(gx, archH + 1.05, gz);
    sg.add(cap);
  };

  buildGateArch(inGateX, inGateZ, '#064e3b', '#34d399', 'IN  ▲  ENTRANCE', 'TAXI & AMBULANCE STAND', 0x059669);
  buildGateArch(outGateX, outGateZ, '#7c2d12', '#fbbf24', 'OUT  ▲  EXIT', 'TO EAST HIGHWAY', 0xd97706);

  // 4. Elevated steel canopy over the 5 taxi bays with properly proportioned signboards (near 1:1 aspect ratio)
  const fasciaCanvas = document.createElement('canvas');
  fasciaCanvas.width = 1024;
  fasciaCanvas.height = 128;
  const fctx = fasciaCanvas.getContext('2d')!;
  fctx.fillStyle = '#0f172a';
  fctx.fillRect(0, 0, 1024, 128);
  fctx.fillStyle = '#facc15';
  fctx.fillRect(0, 0, 1024, 14);
  fctx.fillRect(0, 114, 1024, 14);
  fctx.fillStyle = '#facc15';
  fctx.font = 'bold 46px sans-serif';
  fctx.textAlign = 'center';
  fctx.textBaseline = 'middle';
  fctx.fillText('TAXI & AMBULANCE 101 STAND', 512, 48);
  fctx.fillStyle = '#38bdf8';
  fctx.font = 'bold 26px sans-serif';
  fctx.fillText('10 ACTIVE AMBULANCES  ·  TAXIS  ·  PETROL PUMP', 512, 90);
  const fasciaTex = new THREE.CanvasTexture(fasciaCanvas);
  fasciaTex.colorSpace = THREE.SRGBColorSpace;

  // Repeat 4x along the 50m long sides so lettering stays crisp and unstretched
  const fasciaLongTex = fasciaTex.clone();
  fasciaLongTex.needsUpdate = true;
  fasciaLongTex.wrapS = THREE.RepeatWrapping;
  fasciaLongTex.repeat.set(4, 1);

  const roofMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.35 });
  const fasciaMat = new THREE.MeshBasicMaterial({ map: fasciaTex });
  const fasciaLongMat = new THREE.MeshBasicMaterial({ map: fasciaLongTex });
  const pillarMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.38, metalness: 0.25 });
  const ledStripMat = new THREE.MeshBasicMaterial({ color: 0xfefce8, toneMapped: false });

  // Shelter covers the rear half of all 10 ambulance bays (x=166.9..173.5) while keeping all 10 flashing red roof beacons in full open sky view!
  const canopyW = 6.6;
  const canopyD = 50.0;
  const canopyY = 6.0;
  const canopyRoof = new THREE.Mesh(new THREE.BoxGeometry(canopyW, 0.72, canopyD), roofMat);
  canopyRoof.position.set(canopyX, canopyY, cz);
  sg.add(canopyRoof);

  [-canopyW / 2 - 0.08, canopyW / 2 + 0.08].forEach((ox) => {
    const fLong = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.25, canopyD + 0.16), fasciaLongMat);
    fLong.position.set(canopyX + ox, canopyY, cz);
    sg.add(fLong);
  });
  [-canopyD / 2 - 0.08, canopyD / 2 + 0.08].forEach((oz) => {
    const fEnd = new THREE.Mesh(new THREE.BoxGeometry(canopyW + 0.16, 1.25, 0.16), fasciaMat);
    fEnd.position.set(canopyX, canopyY, cz + oz);
    sg.add(fEnd);
  });

  [-18, -6, 6, 18].forEach((lz) => {
    const strip = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.12, 0.46), ledStripMat);
    strip.position.set(canopyX, canopyY - 0.42, cz + lz);
    sg.add(strip);
  });

  // Steel pillars tucked behind the 10 ambulance bays along outer east canopy edge
  [-24.0, -8.0, 8.0, 24.0].forEach((pz) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.32, canopyY - 0.25, 10), pillarMat);
    col.position.set(canopyX + canopyW / 2 - 0.55, (canopyY - 0.25) / 2, cz + pz);
    sg.add(col);
  });

  // 5. Ten parked ACTIVE Ambulance 101 Sprinter vans with brightly flashing RED roof beacons!
  const ambVanShape = new THREE.Shape();
  ambVanShape.moveTo(2.58, 0.56);
  ambVanShape.lineTo(2.58, 2.48);
  ambVanShape.quadraticCurveTo(2.58, 2.66, 2.38, 2.66);
  ambVanShape.lineTo(-0.88, 2.66);
  ambVanShape.quadraticCurveTo(-1.14, 2.66, -1.28, 2.38);
  ambVanShape.lineTo(-2.02, 1.48);
  ambVanShape.lineTo(-2.58, 1.18);
  ambVanShape.quadraticCurveTo(-2.72, 1.10, -2.72, 0.88);
  ambVanShape.lineTo(-2.68, 0.56);
  ambVanShape.lineTo(2.58, 0.56);

  const ambVanGeo = new THREE.ExtrudeGeometry(ambVanShape, {
    depth: 1.98,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.06,
    bevelSegments: 2,
    curveSegments: 10,
  });
  ambVanGeo.translate(0, 0, -0.99);
  ambVanGeo.rotateY(-Math.PI / 2);

  const ambWhiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.26, metalness: 0.12 });
  const ambTrimMat = new THREE.MeshStandardMaterial({ color: 0x222831, roughness: 0.84, metalness: 0.12 });
  const ambGlassMat = new THREE.MeshStandardMaterial({ color: 0x0f3a66, roughness: 0.08, metalness: 0.68 });
  const ambSideGlassMat = new THREE.MeshStandardMaterial({ color: 0x13283f, roughness: 0.12, metalness: 0.45 });
  const ambTireMat = new THREE.MeshStandardMaterial({ color: 0x15181c, roughness: 0.92 });
  const ambRimMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.24, metalness: 0.72 });
  const ambHeadMat = new THREE.MeshBasicMaterial({ color: 0xfefce8, toneMapped: false });
  const ambTailMat = new THREE.MeshBasicMaterial({ color: 0xef4444, toneMapped: false });
  const ambCenterMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc, toneMapped: false });

  // Deep crimson active roof lightbar materials (alternating A/B strobe so all 10 beacons visibly pulse!)
  const redMatA = new THREE.MeshBasicMaterial({ color: 0xff001a, toneMapped: false });
  const redMatB = new THREE.MeshBasicMaterial({ color: 0x99000f, toneMapped: false });

  const redHaloCanvas = document.createElement('canvas');
  redHaloCanvas.width = 128;
  redHaloCanvas.height = 128;
  const rhCtx = redHaloCanvas.getContext('2d')!;
  const rhGrad = rhCtx.createRadialGradient(64, 64, 4, 64, 64, 62);
  rhGrad.addColorStop(0.0, 'rgba(255, 10, 20, 1.0)');
  rhGrad.addColorStop(0.32, 'rgba(235, 0, 15, 0.78)');
  rhGrad.addColorStop(0.68, 'rgba(180, 0, 0, 0.28)');
  rhGrad.addColorStop(1.0, 'rgba(140, 0, 0, 0.0)');
  rhCtx.fillStyle = rhGrad;
  rhCtx.fillRect(0, 0, 128, 128);
  const standRedHaloTex = new THREE.CanvasTexture(redHaloCanvas);
  standRedHaloTex.colorSpace = THREE.SRGBColorSpace;

  const haloMatA = new THREE.MeshBasicMaterial({
    map: standRedHaloTex,
    transparent: true,
    opacity: 0.92,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });
  const haloMatB = new THREE.MeshBasicMaterial({
    map: standRedHaloTex,
    transparent: true,
    opacity: 0.42,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
    toneMapped: false,
  });

  const standSideLMat = new THREE.MeshBasicMaterial({
    map: makeSprinterSideDecalTexture(false),
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const standSideRMat = new THREE.MeshBasicMaterial({
    map: makeSprinterSideDecalTexture(true),
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const standHoodMat = new THREE.MeshBasicMaterial({
    map: makeHoodAmbulanceDecalTexture(),
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const standRearMat = new THREE.MeshBasicMaterial({
    map: makeRearDoorDecalTexture(),
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const standShadowMat = new THREE.MeshBasicMaterial({
    map: textures.contactShadow,
    transparent: true,
    depthWrite: false,
    opacity: 0.64,
  });

  // Shared geometries across all 10 parked active ambulances
  const shGeo = new THREE.PlaneGeometry(3.2, 6.4);
  const rockerGeo = new THREE.BoxGeometry(2.14, 0.28, 5.26);
  const fBumperGeo = new THREE.BoxGeometry(2.18, 0.42, 0.52);
  const rBumperGeo = new THREE.BoxGeometry(2.18, 0.3, 0.34);
  const grilleGeo = new THREE.BoxGeometry(1.04, 0.28, 0.08);
  const wsGeo = new THREE.PlaneGeometry(1.86, 1.06);
  const wsAngle = Math.atan2(0.74, 0.9);
  const sideDecalGeo = new THREE.PlaneGeometry(4.2, 1.98);
  const hoodDecalGeo = new THREE.PlaneGeometry(1.48, 0.42);
  const rearDecalGeo = new THREE.PlaneGeometry(1.94, 1.88);
  const sideWinGeo = new THREE.BoxGeometry(2.12, 0.56, 0.92);
  const wheelTireGeo = new THREE.CylinderGeometry(0.42, 0.42, 0.28, 16);
  wheelTireGeo.rotateZ(Math.PI / 2);
  const wheelRimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.29, 12);
  wheelRimGeo.rotateZ(Math.PI / 2);
  const hlGeo = new THREE.BoxGeometry(0.32, 0.14, 0.08);
  const tlGeo = new THREE.BoxGeometry(0.16, 0.72, 0.1);
  const barBaseGeo = new THREE.BoxGeometry(1.62, 0.09, 0.36);
  const barPodGeo = new THREE.BoxGeometry(0.64, 0.22, 0.3);
  const barCenterGeo = new THREE.BoxGeometry(0.26, 0.22, 0.3);
  const domePedGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.14, 12);
  const domeGeo = new THREE.SphereGeometry(0.21, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.72);
  const rearBarGeo = new THREE.BoxGeometry(1.12, 0.18, 0.2);
  const haloPlaneGeo = new THREE.PlaneGeometry(3.4, 3.4);

  const halosA: THREE.Mesh[] = [];
  const halosB: THREE.Mesh[] = [];

  ambulanceSlots.forEach((slot, idx) => {
    const amb = new THREE.Group();
    amb.position.set(slot.x, 0, slot.z);
    amb.rotation.y = slot.yaw;

    const sh = new THREE.Mesh(shGeo, standShadowMat);
    sh.rotation.x = -Math.PI / 2;
    sh.position.y = 0.036;
    amb.add(sh);

    amb.add(new THREE.Mesh(ambVanGeo, ambWhiteMat));

    const rocker = new THREE.Mesh(rockerGeo, ambTrimMat);
    rocker.position.set(0, 0.58, -0.02);
    amb.add(rocker);

    const fBumper = new THREE.Mesh(fBumperGeo, ambTrimMat);
    fBumper.position.set(0, 0.62, -2.56);
    amb.add(fBumper);

    const rBumper = new THREE.Mesh(rBumperGeo, ambTrimMat);
    rBumper.position.set(0, 0.56, 2.66);
    amb.add(rBumper);

    const grille = new THREE.Mesh(grilleGeo, ambTrimMat);
    grille.position.set(0, 0.94, -2.74);
    grille.rotation.x = 0.22;
    amb.add(grille);

    const ws = new THREE.Mesh(wsGeo, ambGlassMat);
    ws.rotation.order = 'YXZ';
    ws.position.set(0, 1.995, -1.73);
    ws.rotation.y = Math.PI;
    ws.rotation.x = -wsAngle;
    amb.add(ws);

    const cabSide = new THREE.Mesh(sideWinGeo, ambSideGlassMat);
    cabSide.position.set(0, 1.88, -1.16);
    amb.add(cabSide);

    const lDecal = new THREE.Mesh(sideDecalGeo, standSideLMat);
    lDecal.position.set(-1.085, 1.54, 0.46);
    lDecal.rotation.y = -Math.PI / 2;
    amb.add(lDecal);

    const rDecal = new THREE.Mesh(sideDecalGeo, standSideRMat);
    rDecal.position.set(1.085, 1.54, 0.46);
    rDecal.rotation.y = Math.PI / 2;
    amb.add(rDecal);

    const hDecal = new THREE.Mesh(hoodDecalGeo, standHoodMat);
    hDecal.rotation.order = 'YXZ';
    hDecal.position.set(0, 1.37, -2.3);
    hDecal.rotation.y = Math.PI;
    hDecal.rotation.x = -Math.PI / 2 + 0.49;
    amb.add(hDecal);

    const rrDecal = new THREE.Mesh(rearDecalGeo, standRearMat);
    rrDecal.position.set(0, 1.62, 2.67);
    amb.add(rrDecal);

    [[-1.03, -1.68], [1.03, -1.68], [-1.03, 1.56], [1.03, 1.56]].forEach(([wx, wz]) => {
      const tire = new THREE.Mesh(wheelTireGeo, ambTireMat);
      tire.position.set(wx, 0.42, wz);
      amb.add(tire);
      const rim = new THREE.Mesh(wheelRimGeo, ambRimMat);
      rim.position.set(wx, 0.42, wz);
      amb.add(rim);
    });

    [-0.78, 0.78].forEach((hx) => {
      const hl = new THREE.Mesh(hlGeo, ambHeadMat);
      hl.position.set(hx, 0.96, -2.79);
      amb.add(hl);
      const tl = new THREE.Mesh(tlGeo, ambTailMat);
      tl.position.set(hx * 1.3, 1.08, 2.63);
      amb.add(tl);
    });

    // Prominent Roof Red Beacon Lightbar + Elevated Dome + Crossed Glow Halos (Active Fleet Signal!)
    const isPhaseA = idx % 2 === 0;
    const primaryRedMat = isPhaseA ? redMatA : redMatB;
    const secondaryRedMat = isPhaseA ? redMatB : redMatA;
    const activeHaloMat = isPhaseA ? haloMatA : haloMatB;

    const barBase = new THREE.Mesh(barBaseGeo, ambTrimMat);
    barBase.position.set(0, 2.74, -0.82);
    amb.add(barBase);

    const leftBar = new THREE.Mesh(barPodGeo, primaryRedMat);
    leftBar.position.set(-0.47, 2.88, -0.82);
    amb.add(leftBar);

    const centerBar = new THREE.Mesh(barCenterGeo, ambCenterMat);
    centerBar.position.set(0, 2.88, -0.82);
    amb.add(centerBar);

    const rightBar = new THREE.Mesh(barPodGeo, secondaryRedMat);
    rightBar.position.set(0.47, 2.88, -0.82);
    amb.add(rightBar);

    const domePed = new THREE.Mesh(domePedGeo, ambTrimMat);
    domePed.position.set(0, 3.05, -0.82);
    amb.add(domePed);

    const dome = new THREE.Mesh(domeGeo, primaryRedMat);
    dome.position.set(0, 3.1, -0.82);
    amb.add(dome);

    const rearBar = new THREE.Mesh(rearBarGeo, primaryRedMat);
    rearBar.position.set(0, 2.76, 2.36);
    amb.add(rearBar);

    // Crossed top red glow halos visible from side, chase, driver & top views
    const haloFlat = new THREE.Mesh(haloPlaneGeo, activeHaloMat);
    haloFlat.rotation.x = -Math.PI / 2;
    haloFlat.position.set(0, 3.24, -0.82);
    amb.add(haloFlat);

    const haloVert = new THREE.Mesh(haloPlaneGeo, activeHaloMat);
    haloVert.position.set(0, 3.24, -0.82);
    amb.add(haloVert);

    if (isPhaseA) {
      halosA.push(haloFlat, haloVert);
    } else {
      halosB.push(haloFlat, haloVert);
    }

    sg.add(amb);
  });

  // 5b. Five parked bright yellow city taxis with glowing TAXI roof topper signs in east taxi bays
  for (const slot of taxiSlots) {
    const taxi = createTrafficVehicle('taxi', '#facc15', textures.contactShadow);
    taxi.position.set(slot.x, 0, slot.z);
    taxi.rotation.y = slot.yaw;
    sg.add(taxi);
  }

  // 6. Dispatch Control Cabin Booth at north-center aisle of complex
  const boothX = 182.5;
  const boothZ = 404.5;
  const boothWallMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 });
  const boothGlassMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8, transparent: true, opacity: 0.7 });
  const boothTrimMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.4 });
  const boothBody = new THREE.Mesh(new THREE.BoxGeometry(5.2, 3.2, 4.0), boothWallMat);
  boothBody.position.set(boothX, 1.6, boothZ);
  sg.add(boothBody);
  const boothWin = new THREE.Mesh(new THREE.BoxGeometry(4.2, 1.3, 4.1), boothGlassMat);
  boothWin.position.set(boothX, 2.0, boothZ);
  sg.add(boothWin);
  const boothRoof = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.42, 4.6), boothTrimMat);
  boothRoof.position.set(boothX, 3.4, boothZ);
  sg.add(boothRoof);

  // Waiting passenger bench shelter along south-center stand edge
  const benchMat = new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.75 });
  const benchLegMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.55, metalness: 0.4 });
  const seat = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.14, 0.78), benchMat);
  seat.position.set(182.5, 0.54, 448.2);
  sg.add(seat);
  const back = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.58, 0.14), benchMat);
  back.position.set(182.5, 0.86, 448.54);
  sg.add(back);
  [-1.9, 1.9].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.52, 0.65), benchLegMat);
    leg.position.set(182.5 + lx, 0.26, 448.2);
    sg.add(leg);
  });

  // Bright yellow safety bollards along entry/exit shoulders & pump corner
  const bollardMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const bollardOrangeMat = orangePaintMat;
  [
    [159.4, 403.5],
    [159.4, 448.5],
    [148.2, 415.0],
    [148.2, 437.0],
    [175.8, 399.5],
    [175.8, 452.5],
  ].forEach(([bx, bz], i) => {
    const post = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 0.95, 10),
      i < 2 ? bollardOrangeMat : bollardMat
    );
    post.position.set(bx, 0.475, bz);
    sg.add(post);
  });

  // 7. Tall illuminated roadside STAND · 101 · FUEL totem sign facing approaching highway traffic
  const tCanvas = document.createElement('canvas');
  tCanvas.width = 192;
  tCanvas.height = 384;
  const tctx = tCanvas.getContext('2d')!;
  tctx.fillStyle = '#0f172a';
  tctx.fillRect(0, 0, 192, 384);
  tctx.strokeStyle = '#facc15';
  tctx.lineWidth = 10;
  tctx.strokeRect(5, 5, 182, 374);
  tctx.fillStyle = '#facc15';
  tctx.font = 'bold 38px sans-serif';
  tctx.textAlign = 'center';
  tctx.fillText('TAXI', 96, 58);
  tctx.fillStyle = '#38bdf8';
  tctx.font = 'bold 32px sans-serif';
  tctx.fillText('STAND', 96, 108);
  tctx.fillStyle = '#ef4444';
  tctx.fillRect(28, 134, 136, 58);
  tctx.fillStyle = '#ffffff';
  tctx.font = 'bold 42px sans-serif';
  tctx.fillText('101', 96, 178);
  tctx.fillStyle = '#34d399';
  tctx.font = 'bold 28px sans-serif';
  tctx.fillText('IN / OUT', 96, 232);
  tctx.fillStyle = '#facc15';
  tctx.font = 'bold 24px sans-serif';
  tctx.fillText('PETROL', 96, 278);
  tctx.fillStyle = '#10b981';
  tctx.fillRect(28, 304, 136, 48);
  tctx.fillStyle = '#022c22';
  tctx.font = 'bold 26px sans-serif';
  tctx.fillText('OPEN', 96, 336);
  const totemTex = new THREE.CanvasTexture(tCanvas);
  totemTex.colorSpace = THREE.SRGBColorSpace;
  const totem = new THREE.Mesh(
    new THREE.BoxGeometry(2.6, 6.2, 0.52),
    new THREE.MeshBasicMaterial({ map: totemTex })
  );
  totem.position.set(161.2, 3.1, 452.5);
  sg.add(totem);

  // 8. Pulsing glowing cyan Ambulance launch bay ring
  const standRingMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.7,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
  });
  const standRing = new THREE.Mesh(new THREE.RingGeometry(3.5, 4.25, 32), standRingMat);
  standRing.rotation.x = -Math.PI / 2;
  standRing.position.set(bayX, 0.08, bayZ);
  sg.add(standRing);

  cityGroup.add(sg);
  return {
    standZoneRing: standRing,
    standAmbulanceRig: { redMatA, redMatB, haloMatA, haloMatB, halosA, halosB },
  };
}

function buildRailwaySystem(cityGroup: THREE.Group): RailwayRig {
  const railGroup = new THREE.Group();
  const trackZ = RAIL_TRACK_Z;

  // 1. Gravel ballast bed spanning across the entire East-West city corridor
  const ballastMat = new THREE.MeshStandardMaterial({
    color: 0x45413d,
    roughness: 0.96,
    metalness: 0.04,
  });
  const ballast = new THREE.Mesh(new THREE.BoxGeometry(720, 0.14, 6.4), ballastMat);
  ballast.position.set(0, 0.07, trackZ);
  ballast.receiveShadow = true;
  railGroup.add(ballast);

  // 2. Instanced wooden railway sleepers/ties
  const sleeperCount = Math.floor(680 / 1.6) + 1;
  const sleeperGeo = new THREE.BoxGeometry(0.38, 0.1, 3.2);
  const sleeperMat = new THREE.MeshStandardMaterial({
    color: 0x4a3525,
    roughness: 0.92,
  });
  const sleepers = new THREE.InstancedMesh(sleeperGeo, sleeperMat, sleeperCount);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < sleeperCount; i++) {
    const sx = -340 + i * 1.6;
    dummy.position.set(sx, 0.15, trackZ);
    dummy.rotation.set(0, 0, 0);
    dummy.scale.setScalar(1);
    dummy.updateMatrix();
    sleepers.setMatrixAt(i, dummy.matrix);
  }
  sleepers.computeBoundingSphere();
  railGroup.add(sleepers);

  // 3. Twin gleaming steel rails
  const steelMat = new THREE.MeshStandardMaterial({
    color: 0xb8c4d4,
    roughness: 0.25,
    metalness: 0.88,
  });
  [-0.95, 0.95].forEach((oz) => {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(720, 0.14, 0.14), steelMat);
    rail.position.set(0, 0.24, trackZ + oz);
    railGroup.add(rail);
  });

  // 4. Striped yellow/black crossing hazard texture for boom gates & road box
  const stripeCanvas = document.createElement('canvas');
  stripeCanvas.width = 128;
  stripeCanvas.height = 32;
  const sCtx = stripeCanvas.getContext('2d')!;
  for (let i = 0; i < 8; i++) {
    sCtx.fillStyle = i % 2 === 0 ? '#dc2626' : '#f8fafc';
    sCtx.fillRect(i * 16, 0, 16, 32);
  }
  const boomTex = new THREE.CanvasTexture(stripeCanvas);
  boomTex.wrapS = THREE.RepeatWrapping;
  boomTex.repeat.set(3, 1);
  boomTex.colorSpace = THREE.SRGBColorSpace;
  const boomMat = new THREE.MeshStandardMaterial({ map: boomTex, roughness: 0.38, metalness: 0.15 });

  // Yellow hatched level-crossing zone canvas texture
  const hatchCanvas = document.createElement('canvas');
  hatchCanvas.width = 256;
  hatchCanvas.height = 128;
  const hCtx = hatchCanvas.getContext('2d')!;
  hCtx.clearRect(0, 0, 256, 128);
  hCtx.strokeStyle = '#facc15';
  hCtx.lineWidth = 8;
  hCtx.strokeRect(4, 4, 248, 120);
  hCtx.lineWidth = 6;
  for (let x = -128; x < 384; x += 36) {
    hCtx.beginPath();
    hCtx.moveTo(x, 0);
    hCtx.lineTo(x + 128, 128);
    hCtx.stroke();
    hCtx.beginPath();
    hCtx.moveTo(x + 128, 0);
    hCtx.lineTo(x, 128);
    hCtx.stroke();
  }
  const hatchTex = new THREE.CanvasTexture(hatchCanvas);
  hatchTex.colorSpace = THREE.SRGBColorSpace;
  const hatchMat = new THREE.MeshBasicMaterial({
    map: hatchTex,
    transparent: true,
    opacity: 0.82,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    depthWrite: false,
  });

  const concretePadMat = new THREE.MeshStandardMaterial({ color: 0x6b7280, roughness: 0.86 });
  const postMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.45, metalness: 0.72 });
  const boxMat = new THREE.MeshStandardMaterial({ color: 0x0b0f17, roughness: 0.52 });
  const whiteSignMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const redTrimMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.38 });
  const stopLineMat = new THREE.MeshBasicMaterial({
    color: 0xf8fafc,
    polygonOffset: true,
    polygonOffsetFactor: -2,
  });

  const gates: RailGateRig[] = [];

  for (const rc of RAIL_CROSSINGS) {
    // Concrete road crossing apron flush with rails so cars roll smoothly across
    const pad = new THREE.Mesh(new THREE.BoxGeometry(18.6, 0.22, 5.2), concretePadMat);
    pad.position.set(rc.x, 0.12, trackZ);
    pad.receiveShadow = true;
    railGroup.add(pad);

    // Yellow cross-hatched rail danger zone on asphalt both sides of track
    [-6.6, 6.6].forEach((oz) => {
      const box = new THREE.Mesh(new THREE.PlaneGeometry(17.2, 6.6), hatchMat);
      box.rotation.x = -Math.PI / 2;
      box.position.set(rc.x, 0.06, trackZ + oz);
      railGroup.add(box);
    });

    // Crisp white road stop bars before the gates
    const stopBarS = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.55), stopLineMat);
    stopBarS.rotation.x = -Math.PI / 2;
    stopBarS.position.set(rc.x + 3.8, 0.062, trackZ + 11.2);
    railGroup.add(stopBarS);

    const stopBarN = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 0.55), stopLineMat);
    stopBarN.rotation.x = -Math.PI / 2;
    stopBarN.position.set(rc.x - 3.8, 0.062, trackZ - 11.2);
    railGroup.add(stopBarN);

    // Build opposing automatic crossing gates (S side East shoulder & N side West shoulder)
    const configs: Array<{ side: 'S' | 'N'; gx: number; gz: number; faceYaw: number }> = [
      { side: 'S', gx: rc.x + 9.2, gz: trackZ + 5.2, faceYaw: 0 },
      { side: 'N', gx: rc.x - 9.2, gz: trackZ - 5.2, faceYaw: Math.PI },
    ];

    for (const cfg of configs) {
      const post = new THREE.Group();
      post.position.set(cfg.gx, 0, cfg.gz);
      post.rotation.y = cfg.faceYaw;

      // Pedestal + mast
      const base = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.35, 0.95), postMat);
      base.position.y = 0.675;
      base.castShadow = true;
      post.add(base);

      const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.17, 5.2, 10), postMat);
      mast.position.y = 2.6;
      mast.castShadow = true;
      post.add(mast);

      // Classic X railway crossbuck warning sign
      const buckGroup = new THREE.Group();
      buckGroup.position.set(0, 4.35, 0.24);
      const bar1 = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.34, 0.06), whiteSignMat);
      bar1.rotation.z = Math.PI / 4;
      const bar2 = bar1.clone();
      bar2.rotation.z = -Math.PI / 4;
      const rEdge1 = new THREE.Mesh(new THREE.BoxGeometry(2.22, 0.12, 0.07), redTrimMat);
      rEdge1.rotation.z = Math.PI / 4;
      const rEdge2 = rEdge1.clone();
      rEdge2.rotation.z = -Math.PI / 4;
      buckGroup.add(bar1, bar2, rEdge1, rEdge2);
      post.add(buckGroup);

      // Twin alternating flashing red crossing lamps (toneMapped: false for deep crimson!)
      const lampHousing = new THREE.Mesh(new THREE.BoxGeometry(1.7, 0.72, 0.32), boxMat);
      lampHousing.position.set(0, 3.05, 0.22);
      post.add(lampHousing);

      const lightL = new THREE.MeshBasicMaterial({ color: 0x260404, toneMapped: false });
      const lightR = new THREE.MeshBasicMaterial({ color: 0x260404, toneMapped: false });
      const lampGeo = new THREE.CircleGeometry(0.28, 18);
      const lMesh = new THREE.Mesh(lampGeo, lightL);
      lMesh.position.set(-0.46, 3.05, 0.39);
      const rMesh = new THREE.Mesh(lampGeo, lightR);
      rMesh.position.set(0.46, 3.05, 0.39);
      post.add(lMesh, rMesh);

      // Hinged red-and-white striped boom gate arm (rotates cleanly from upright 0 to horizontal PI/2)
      const armPivot = new THREE.Group();
      armPivot.position.set(0, 1.38, 0.36);

      // Counterweight stub extending slightly opposite to arm
      const weight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.28), postMat);
      weight.position.set(0, -0.75, 0);
      armPivot.add(weight);

      // Main 17.5m striped arm extending UP (+Y) when open, swinging across highway when closed!
      const armLen = 17.5;
      const armBar = new THREE.Mesh(new THREE.BoxGeometry(0.24, armLen, 0.14), boomMat);
      armBar.position.set(0, armLen / 2, 0);
      armBar.castShadow = true;
      armPivot.add(armBar);

      // Glowing red tip marker lights mounted along the boom arm
      const tipMat = new THREE.MeshBasicMaterial({ color: 0xff0a0a, toneMapped: false });
      [5.5, 11.5, 17.0].forEach((ly) => {
        const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), tipMat);
        bulb.position.set(0, ly, 0.14);
        armPivot.add(bulb);
      });

      post.add(armPivot);
      railGroup.add(post);

      gates.push({
        x: cfg.gx,
        z: cfg.gz,
        side: cfg.side,
        armPivot,
        lightL,
        lightR,
      });
    }
  }

  // 5. Detailed Express Passenger Train (moves West -> East along +X at z = RAIL_TRACK_Z)
  const trainGroup = new THREE.Group();
  trainGroup.position.set(-260, 0.32, trackZ);

  const locoBodyMat = new THREE.MeshPhysicalMaterial({
    color: 0x1d4ed8,
    roughness: 0.28,
    metalness: 0.42,
    clearcoat: 0.9,
  });
  const locoRedMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.25 });
  const locoGoldMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.3, metalness: 0.5 });
  const coachSilverMat = new THREE.MeshPhysicalMaterial({
    color: 0xe2e8f0,
    roughness: 0.32,
    metalness: 0.55,
    clearcoat: 0.6,
  });
  const darkBogieMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.78, metalness: 0.45 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.65, metalness: 0.3 });
  const trainWindowMat = new THREE.MeshStandardMaterial({
    color: 0x0f172a,
    emissive: 0xfde68a,
    emissiveIntensity: 0.0,
    roughness: 0.12,
    metalness: 0.45,
  });
  const trainHeadMat = new THREE.MeshBasicMaterial({ color: 0xfffbeb, toneMapped: false });
  const trainTailMat = new THREE.MeshBasicMaterial({ color: 0xff0a0a, toneMapped: false });

  const addBogies = (parent: THREE.Group, xCenter: number, span: number) => {
    [-span / 2, span / 2].forEach((bx) => {
      const frame = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.45, 2.35), darkBogieMat);
      frame.position.set(xCenter + bx, 0.46, 0);
      parent.add(frame);
      [-1.0, 1.0].forEach((wx) => {
        const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 2.15, 14), steelMat);
        axle.rotation.x = Math.PI / 2;
        axle.position.set(xCenter + bx + wx, 0.45, 0);
        parent.add(axle);
      });
    });
  };

  // Lead Locomotive at local x = +38 (facing +X)
  const loco = new THREE.Group();
  const locoHull = new THREE.Mesh(new THREE.BoxGeometry(17.6, 3.35, 3.1), locoBodyMat);
  locoHull.position.set(38, 2.45, 0);
  locoHull.castShadow = true;
  loco.add(locoHull);

  // Sloped aerodynamic nose
  const nose = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.4, 2.95), locoRedMat);
  nose.position.set(47.2, 1.98, 0);
  nose.rotation.z = -0.22;
  loco.add(nose);

  // Bold express red & gold stripe
  const locoStripe = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.48, 3.18), locoRedMat);
  locoStripe.position.set(38.1, 1.5, 0);
  loco.add(locoStripe);
  const locoGold = new THREE.Mesh(new THREE.BoxGeometry(18.0, 0.16, 3.2), locoGoldMat);
  locoGold.position.set(38.1, 1.82, 0);
  loco.add(locoGold);

  // Cab roof, vents & windshield
  const locoRoof = new THREE.Mesh(new THREE.BoxGeometry(16.8, 0.45, 2.8), roofMat);
  locoRoof.position.set(37.6, 4.28, 0);
  loco.add(locoRoof);
  const cabGlass = new THREE.Mesh(new THREE.BoxGeometry(0.18, 1.05, 2.45), trainWindowMat);
  cabGlass.position.set(46.85, 3.35, 0);
  cabGlass.rotation.z = -0.18;
  loco.add(cabGlass);

  // Bright train headlight
  const headLamp = new THREE.Mesh(new THREE.CircleGeometry(0.36, 16), trainHeadMat);
  headLamp.rotation.y = Math.PI / 2;
  headLamp.position.set(48.35, 2.45, 0);
  loco.add(headLamp);
  [-0.9, 0.9].forEach((hz) => {
    const ditch = new THREE.Mesh(new THREE.CircleGeometry(0.2, 12), trainHeadMat);
    ditch.rotation.y = Math.PI / 2;
    ditch.position.set(48.35, 1.45, hz);
    loco.add(ditch);
  });

  addBogies(loco, 38, 11.4);
  trainGroup.add(loco);

  // 4 Express Passenger Coaches (local x = +19, 0, -19, -38)
  const coachCenters = [19, 0, -19, -38];
  coachCenters.forEach((cx, idx) => {
    const coach = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(17.2, 3.18, 3.02), coachSilverMat);
    hull.position.set(cx, 2.38, 0);
    hull.castShadow = true;
    coach.add(hull);

    // Blue & red express livery band
    const band = new THREE.Mesh(new THREE.BoxGeometry(17.28, 0.56, 3.08), locoBodyMat);
    band.position.set(cx, 1.42, 0);
    coach.add(band);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(17.28, 0.14, 3.1), locoRedMat);
    pin.position.set(cx, 1.78, 0);
    coach.add(pin);

    // Roof AC pods
    const roof = new THREE.Mesh(new THREE.BoxGeometry(16.6, 0.34, 2.7), roofMat);
    roof.position.set(cx, 4.1, 0);
    coach.add(roof);

    // Continuous panoramic passenger windows on both sides
    for (let wx = -6.8; wx <= 6.8; wx += 2.25) {
      [-1.53, 1.53].forEach((wz) => {
        const win = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.96, 0.08), trainWindowMat);
        win.position.set(cx + wx, 2.74, wz);
        coach.add(win);
      });
    }

    // Black flexible gangway bellows coupling to the car ahead
    const bellow = new THREE.Mesh(new THREE.BoxGeometry(1.85, 2.55, 1.95), darkBogieMat);
    bellow.position.set(cx + 9.5, 2.22, 0);
    coach.add(bellow);

    // Deep red tail lights on the final coach
    if (idx === coachCenters.length - 1) {
      [-0.95, 0.95].forEach((tz) => {
        const tail = new THREE.Mesh(new THREE.CircleGeometry(0.22, 12), trainTailMat);
        tail.rotation.y = -Math.PI / 2;
        tail.position.set(cx - 8.65, 2.15, tz);
        coach.add(tail);
      });
    }

    addBogies(coach, cx, 11.2);
    trainGroup.add(coach);
  });

  railGroup.add(trainGroup);
  cityGroup.add(railGroup);

  return {
    trainGroup,
    trainLength: 96,
    gates,
    trainWindowMat,
    trainHeadMat,
    trainTailMat,
  };
}

// ── SCENIC RIVER & TWIN STEEL-ARCH HIGHWAY BRIDGES (z = RIVER_Z) ──────────
function buildRiverAndArchBridges(cityGroup: THREE.Group): void {
  const g = new THREE.Group();
  const z = RIVER_Z;

  // Shimmering deep cobalt-teal river water strip
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: 0x064273,
    roughness: 0.12,
    metalness: 0.28,
    clearcoat: 1.0,
  });
  const water = new THREE.Mesh(new THREE.PlaneGeometry(820, RIVER_WIDTH), waterMat);
  water.rotation.x = -Math.PI / 2;
  water.position.set(0, 0.018, z);
  g.add(water);

  // Concrete riverbanks & seawall embankments on both banks
  const wallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.82 });
  [-1, 1].forEach((side) => {
    const bank = new THREE.Mesh(new THREE.BoxGeometry(820, 1.0, 2.2), wallMat);
    bank.position.set(0, 0.5, z + side * (RIVER_WIDTH / 2 + 1.0));
    bank.receiveShadow = true;
    g.add(bank);
  });

  // Twin monumental Steel-Arch Highway Bridges at x = -140 and x = +140
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x1f2836, roughness: 0.85 });
  const archRedMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.32, metalness: 0.5 });
  const cableMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.3, metalness: 0.8 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xff0a0a, toneMapped: false });

  for (const rx of ROAD_X_LINES) {
    // Bridge concrete deck flush above water (seamless driving with main highway!)
    const deck = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 4.4, 0.48, RIVER_WIDTH + 6), deckMat);
    deck.position.set(rx, -0.18, z);
    deck.receiveShadow = true;
    g.add(deck);

    // Side parapet guardrails framing both lanes
    [-1, 1].forEach((sx) => {
      const sideX = rx + sx * (ROAD_HALF + 1.1);
      const wall = new THREE.Mesh(new THREE.BoxGeometry(0.95, 1.45, RIVER_WIDTH + 10), wallMat);
      wall.position.set(sideX, 0.72, z);
      wall.castShadow = true;
      g.add(wall);

      // Sweeping tubular Steel Arch rising gracefully 15m above the deck!
      const archPts: THREE.Vector3[] = [];
      const halfSpan = (RIVER_WIDTH + 8) / 2;
      for (let i = 0; i <= 16; i++) {
        const t = i / 16;
        const az = z - halfSpan + t * halfSpan * 2;
        const ay = 0.6 + Math.sin(t * Math.PI) * 14.5;
        archPts.push(new THREE.Vector3(sideX, ay, az));
      }
      const archCurve = new THREE.CatmullRomCurve3(archPts);
      const archGeo = new THREE.TubeGeometry(archCurve, 24, 0.55, 8, false);
      const archMesh = new THREE.Mesh(archGeo, archRedMat);
      archMesh.castShadow = true;
      g.add(archMesh);

      // Aviation red warning light at the crown peak of every arch
      const crownLight = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), beaconMat);
      crownLight.position.set(sideX, 15.65, z);
      g.add(crownLight);

      // Vertical steel suspender cables connecting arch to deck
      for (let c = 1; c <= 7; c++) {
        const t = c / 8;
        const cz = z - halfSpan + t * halfSpan * 2;
        const h = Math.sin(t * Math.PI) * 14.5;
        const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, h, 6), cableMat);
        cable.position.set(sideX, 0.6 + h / 2, cz);
        g.add(cable);
      }
    });

    // Overhead steel cross-bracing struts linking left & right arches above highway
    [-9, 0, 9].forEach((oz) => {
      const t = (oz + (RIVER_WIDTH + 8) / 2) / (RIVER_WIDTH + 8);
      const sy = 0.6 + Math.sin(t * Math.PI) * 14.5;
      const strut = new THREE.Mesh(new THREE.BoxGeometry(ROAD_WIDTH + 2.6, 0.55, 0.65), archRedMat);
      strut.position.set(rx, sy, z + oz);
      g.add(strut);
    });
  }

  cityGroup.add(g);
}

// ── 4 ELEVATED EXPRESS FLYOVER OVERPASSES (FLYOVER_Z_LIST) ───────────────
function buildExpressFlyover(cityGroup: THREE.Group): void {
  const accentColors = [0x0369a1, 0x047857, 0xb45309, 0xb91c1c];
  const fasciaColors = [0x0ea5e9, 0xeab308, 0xf97316, 0xef4444];

  const concreteMat = new THREE.MeshStandardMaterial({ color: 0x5d6878, roughness: 0.78 });
  const deckMat = new THREE.MeshStandardMaterial({ color: 0x161d28, roughness: 0.86 });
  const railMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.55, metalness: 0.45 });
  const lampGlowMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, toneMapped: false });

  FLYOVER_Z_LIST.forEach((z, idx) => {
    const g = new THREE.Group();
    const deckY = 8.4 + (idx % 2) * 0.6;
    const stripeMat = new THREE.MeshBasicMaterial({ color: fasciaColors[idx % fasciaColors.length] });
    const signMat = new THREE.MeshBasicMaterial({ color: accentColors[idx % accentColors.length] });

    // Main elevated horizontal span bridging across BOTH East (x=140) and West (x=-140) highways
    const mainLen = 356;
    const mainDeck = new THREE.Mesh(new THREE.BoxGeometry(mainLen, 1.35, 13.4), deckMat);
    mainDeck.position.set(0, deckY, z);
    mainDeck.castShadow = true;
    mainDeck.receiveShadow = true;
    g.add(mainDeck);

    // Side concrete crash parapets + distinctive colored fascia band
    [-6.45, 6.45].forEach((oz) => {
      const parapet = new THREE.Mesh(new THREE.BoxGeometry(mainLen, 1.25, 0.55), concreteMat);
      parapet.position.set(0, deckY + 1.25, z + oz);
      g.add(parapet);
      const band = new THREE.Mesh(new THREE.BoxGeometry(mainLen, 0.28, 0.62), stripeMat);
      band.position.set(0, deckY + 0.12, z + oz);
      g.add(band);
    });

    // Crisp yellow centerline & white dashed sub-lane dividers on top of the express deck
    const centerLineMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const flyDashMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
    for (let dx = -170; dx <= 170; dx += 12) {
      const dash = new THREE.Mesh(new THREE.BoxGeometry(5.5, 0.03, 0.28), centerLineMat);
      dash.position.set(dx, deckY + 0.69, z);
      g.add(dash);
      [-3.05, 3.05].forEach((lz) => {
        const subDash = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.028, 0.14), flyDashMat);
        subDash.position.set(dx, deckY + 0.69, z + lz);
        g.add(subDash);
      });
    }

    // Approach sloped ramps dipping smoothly to ground outside the highways (x = ±178..±272)
    [-1, 1].forEach((side) => {
      const rampLen = 94;
      const deckTop = deckY + 0.675;
      const angle = Math.atan2(deckTop, rampLen);
      const ramp = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(rampLen, deckTop), 1.3, 13.4), concreteMat);
      ramp.position.set(side * (mainLen / 2 + rampLen / 2), deckTop / 2 - 0.65, z);
      ramp.rotation.z = side === 1 ? -angle : angle;
      ramp.castShadow = true;
      ramp.receiveShadow = true;
      g.add(ramp);
    });

    // Heavy cylindrical concrete support piers strictly OUTSIDE highway lanes
    const pierXs = [-164, -116, -64, 0, 64, 116, 164];
    for (const px of pierXs) {
      const cap = new THREE.Mesh(new THREE.BoxGeometry(3.2, 1.2, 13.2), concreteMat);
      cap.position.set(px, deckY - 1.1, z);
      g.add(cap);
      [-4.2, 4.2].forEach((oz) => {
        const col = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.12, deckY - 1.1, 12), concreteMat);
        col.position.set(px, (deckY - 1.1) / 2, z + oz);
        col.castShadow = true;
        g.add(col);
      });
    }

    // Color-coded overhead clearance signboards facing traffic approaching on East & West highways
    for (const rx of ROAD_X_LINES) {
      [-6.85, 6.85].forEach((oz) => {
        const board = new THREE.Mesh(new THREE.BoxGeometry(10.5, 1.65, 0.25), signMat);
        board.position.set(rx, deckY + 0.15, z + oz);
        g.add(board);
      });
    }

    // Sleek overhead flyover streetlights along both parapets
    for (let lx = -150; lx <= 150; lx += 38) {
      [-6.45, 6.45].forEach((oz) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.13, 4.6, 8), railMat);
        pole.position.set(lx, deckY + 3.6, z + oz);
        g.add(pole);
        const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.18, 0.45), lampGlowMat);
        lamp.position.set(lx, deckY + 5.95, z + oz * 0.88);
        g.add(lamp);
      });
    }

    cityGroup.add(g);
  });
}

// ── ROADSIDE TRAFFIC POLICE CHECKPOINTS (CRUISERS + WAVING OFFICERS) ─────
function buildPoliceCheckpoints(
  cityGroup: THREE.Group,
  textures: ProceduralTextureSet
): PoliceCheckpointRig {
  const redMats: THREE.MeshBasicMaterial[] = [];
  const blueMats: THREE.MeshBasicMaterial[] = [];
  const officerArms: THREE.Object3D[] = [];

  const uniformMat = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.72 });
  const vestMat = new THREE.MeshStandardMaterial({ color: 0xd9f99d, emissive: 0x84cc16, emissiveIntensity: 0.35, roughness: 0.45 });
  const skinMat = new THREE.MeshStandardMaterial({ color: 0xd69e72, roughness: 0.65 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
  const batonMat = new THREE.MeshBasicMaterial({ color: 0xff2222, toneMapped: false });
  const bootMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85 });

  for (const post of POLICE_POSTS) {
    // Parked flashing police cruiser on outer shoulder
    const cruiser = createTrafficVehicle(
      'police',
      '#0f172a',
      textures.contactShadow,
      textures.busDestSign,
      textures.policeSideDecal
    );
    cruiser.position.set(post.cruiserX, 0, post.cruiserZ);
    cruiser.rotation.y = post.cruiserRotY;
    cityGroup.add(cruiser);
    if (cruiser.userData.policeRedMat) redMats.push(cruiser.userData.policeRedMat as THREE.MeshBasicMaterial);
    if (cruiser.userData.policeBlueMat) blueMats.push(cruiser.userData.policeBlueMat as THREE.MeshBasicMaterial);

    // Standing Traffic Police Officer with neon-yellow vest & waving red baton
    const officer = new THREE.Group();
    officer.position.set(post.officerX, 0, post.officerZ);
    officer.rotation.y = post.officerRotY;

    // Legs & boots
    [-0.12, 0.12].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.82, 0.18), uniformMat);
      leg.position.set(lx, 0.44, 0);
      leg.castShadow = true;
      officer.add(leg);
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.12, 0.24), bootMat);
      boot.position.set(lx, 0.06, 0.04);
      officer.add(boot);
    });

    // Torso with high-vis reflective vest
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.62, 0.26), vestMat);
    torso.position.set(0, 1.15, 0);
    torso.castShadow = true;
    officer.add(torso);

    // Head & white traffic police peaked cap
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), skinMat);
    head.position.set(0, 1.62, 0);
    officer.add(head);
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.17, 0.12, 12), capMat);
    cap.position.set(0, 1.77, 0);
    officer.add(cap);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.03, 0.14), bootMat);
    visor.position.set(0, 1.71, 0.15);
    officer.add(visor);

    // Left resting arm
    const armL = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.52, 0.14), uniformMat);
    armL.position.set(-0.31, 1.18, 0);
    officer.add(armL);

    // Right arm pivoting with glowing red stop/go traffic baton
    const armPivot = new THREE.Group();
    armPivot.position.set(0.31, 1.38, 0);
    const armR = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.5, 0.14), uniformMat);
    armR.position.set(0, -0.22, 0);
    armPivot.add(armR);
    const baton = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.52, 8), batonMat);
    baton.position.set(0, -0.58, 0.08);
    baton.rotation.x = 0.45;
    armPivot.add(baton);
    officer.add(armPivot);
    officerArms.push(armPivot);

    cityGroup.add(officer);
  }

  return { redMats, blueMats, officerArms };
}

// ── CURVED J-TURN SLIP RAMPS & MARKED HIGHWAY U-TURN BAYS ────────────────
function buildJTurnRampsAndUTurns(cityGroup: THREE.Group, roadMat: THREE.Material): void {
  const g = new THREE.Group();
  const chevronMat = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.4 });
  const darkPostMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });

  // 1. Wide sweeping C-turn & J-turn asphalt bypass loops with edge stripes & dashed yellow centerlines
  const edgeStripeMat = new THREE.MeshBasicMaterial({ color: 0xe2e8f0 });
  const centerDashMat = new THREE.MeshBasicMaterial({ color: 0xfacc15 });
  for (const jt of JTURN_RAMPS) {
    const midZ = (jt.zStart + jt.zEnd) / 2;
    const isWideC = Math.abs(jt.zEnd - jt.zStart) >= 180;
    const pts = [
      new THREE.Vector3(jt.x + jt.side * 6.5, 0.045, jt.zStart),
      new THREE.Vector3(jt.outX * 0.72 + jt.x * 0.28, 0.045, jt.zStart + (jt.zEnd - jt.zStart) * 0.16),
      new THREE.Vector3(jt.outX, 0.045, midZ - (jt.zEnd - jt.zStart) * (isWideC ? 0.12 : 0)),
      new THREE.Vector3(jt.outX, 0.045, midZ + (jt.zEnd - jt.zStart) * (isWideC ? 0.12 : 0)),
      new THREE.Vector3(jt.outX * 0.72 + jt.x * 0.28, 0.045, jt.zEnd - (jt.zEnd - jt.zStart) * 0.16),
      new THREE.Vector3(jt.x + jt.side * 6.5, 0.045, jt.zEnd),
    ];
    const curve = new THREE.CatmullRomCurve3(pts);
    const segs = isWideC ? 32 : 24;
    const halfW = isWideC ? 6.4 : 5.6;

    for (let i = 0; i < segs; i++) {
      const p0 = curve.getPoint(i / segs);
      const p1 = curve.getPoint((i + 1) / segs);
      const len = p0.distanceTo(p1) + 0.65;
      const mid = p0.clone().add(p1).multiplyScalar(0.5);
      const yaw = Math.atan2(p1.x - p0.x, p1.z - p0.z);
      const nx = Math.cos(yaw);
      const nz = -Math.sin(yaw);

      const tile = new THREE.Mesh(new THREE.PlaneGeometry(halfW * 2, len), roadMat);
      tile.rotation.order = 'YXZ';
      tile.rotation.x = -Math.PI / 2;
      tile.rotation.y = yaw;
      tile.position.set(mid.x, 0.042, mid.z);
      tile.receiveShadow = true;
      g.add(tile);

      // Crisp white outer edge lines on both sides of the C-curve
      [-halfW + 0.45, halfW - 0.45].forEach((off) => {
        const edge = new THREE.Mesh(new THREE.PlaneGeometry(0.24, len), edgeStripeMat);
        edge.rotation.order = 'YXZ';
        edge.rotation.x = -Math.PI / 2;
        edge.rotation.y = yaw;
        edge.position.set(mid.x + nx * off, 0.056, mid.z + nz * off);
        g.add(edge);
      });

      // Dashed yellow centerline guiding smoothly around every C-turn
      if (i % 2 === 0) {
        const dash = new THREE.Mesh(new THREE.PlaneGeometry(0.26, len * 0.62), centerDashMat);
        dash.rotation.order = 'YXZ';
        dash.rotation.x = -Math.PI / 2;
        dash.rotation.y = yaw;
        dash.position.set(mid.x, 0.058, mid.z);
        g.add(dash);
      }

      // Bright yellow curve-guide chevron posts along the outer arc
      if (i % 3 === 0) {
        const px = mid.x + nx * jt.side * (halfW + 1.1);
        const pz = mid.z + nz * jt.side * (halfW + 1.1);
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 1.55, 6), darkPostMat);
        post.position.set(px, 0.775, pz);
        g.add(post);
        const chev = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.8, 0.1), chevronMat);
        chev.position.set(px, 1.28, pz);
        chev.rotation.y = yaw + Math.PI / 2;
        g.add(chev);
      }
    }
  }

  // 2. Bold painted white U-TURN bay markings on asphalt at every median gap
  const uCanvas = document.createElement('canvas');
  uCanvas.width = 128;
  uCanvas.height = 128;
  const ctx = uCanvas.getContext('2d')!;
  ctx.clearRect(0, 0, 128, 128);
  ctx.strokeStyle = 'rgba(248, 250, 252, 0.88)';
  ctx.lineWidth = 14;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(86, 108);
  ctx.lineTo(86, 52);
  ctx.arc(64, 52, 22, 0, Math.PI, true);
  ctx.lineTo(42, 84);
  ctx.stroke();
  ctx.fillStyle = 'rgba(248, 250, 252, 0.88)';
  ctx.beginPath();
  ctx.moveTo(42, 104);
  ctx.lineTo(24, 76);
  ctx.lineTo(60, 76);
  ctx.closePath();
  ctx.fill();
  const uTex = new THREE.CanvasTexture(uCanvas);
  uTex.colorSpace = THREE.SRGBColorSpace;
  const uMat = new THREE.MeshBasicMaterial({
    map: uTex,
    transparent: true,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    depthWrite: false,
  });

  for (const rx of ROAD_X_LINES) {
    for (const uz of UTURN_Z_LIST) {
      const decal = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 7.2), uMat);
      decal.rotation.x = -Math.PI / 2;
      decal.position.set(rx, 0.062, uz);
      g.add(decal);
    }
  }

  cityGroup.add(g);
}

// ── PROMINENT STRIPED ROAD BLOCKERS WITH CONES & AMBER BEACONS ───────────
function buildRoadBlockers(cityGroup: THREE.Group, textures: ProceduralTextureSet): void {
  const g = new THREE.Group();
  const barMat = new THREE.MeshStandardMaterial({ map: textures.barrierRedWhite, roughness: 0.48 });
  const footMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85 });
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.5 });
  const beaconMat = new THREE.MeshBasicMaterial({ color: 0xffaa00, toneMapped: false });

  for (const b of ROAD_BLOCKERS) {
    const unit = new THREE.Group();
    unit.position.set(b.x, 0, b.z);
    unit.rotation.y = b.rotY;

    // Lower & upper red/white striped blocker boards
    const topBoard = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.56, 0.22), barMat);
    topBoard.position.y = 1.05;
    topBoard.castShadow = true;
    unit.add(topBoard);

    const lowBoard = new THREE.Mesh(new THREE.BoxGeometry(b.w, 0.42, 0.22), barMat);
    lowBoard.position.y = 0.48;
    unit.add(lowBoard);

    // Weighted dark concrete feet on both ends
    [-b.w * 0.4, b.w * 0.4].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.38, 0.88), footMat);
      leg.position.set(lx, 0.69, 0);
      unit.add(leg);

      // Glowing amber construction warning beacons perched atop the blocker
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), beaconMat);
      lamp.position.set(lx, 1.48, 0);
      unit.add(lamp);
    });

    // Flanking bright orange safety cones
    [-b.w * 0.58, b.w * 0.58].forEach((cx) => {
      const cone = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.68, 10), coneMat);
      cone.position.set(cx, 0.34, 0.35);
      cone.castShadow = true;
      unit.add(cone);
    });

    g.add(unit);
  }

  cityGroup.add(g);
}

// ── ROADSIDE TRAFFIC SIGNBOARDS (Speed 40/60/80, Road Block, School, U-Turn, Flyover, Rail) ──
function buildRoadSignboards(cityGroup: THREE.Group, textures: ProceduralTextureSet): void {
  const g = new THREE.Group();
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.4, metalness: 0.78 });
  const backMat = new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.6 });

  for (const s of ROAD_SIGNS) {
    const post = new THREE.Group();
    post.position.set(s.x, 0, s.z);
    post.rotation.y = s.rotY;

    const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 4.4, 8), poleMat);
    mast.position.y = 2.2;
    mast.castShadow = true;
    post.add(mast);

    // Tall clearly readable reflective signboard plate (double-sided visual backing!)
    const signTex = textures.signs[s.kind];
    const plate = new THREE.Mesh(new THREE.BoxGeometry(2.15, 2.15, 0.1), [
      backMat,
      backMat,
      backMat,
      backMat,
      new THREE.MeshBasicMaterial({ map: signTex }),
      new THREE.MeshBasicMaterial({ map: signTex }),
    ]);
    plate.position.set(0, 4.55, 0);
    post.add(plate);

    g.add(post);
  }

  cityGroup.add(g);
}

// Shared soft radial halo texture for unmistakable railway-style signal glow
function makeSignalGlowTex(innerRgba: string, midRgba: string): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  grad.addColorStop(0.0, innerRgba);
  grad.addColorStop(0.45, midRgba);
  grad.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

const _sigRedHaloTex = makeSignalGlowTex('rgba(255,0,0,0.88)', 'rgba(200,0,0,0.42)');
const _sigYellowHaloTex = makeSignalGlowTex('rgba(255,165,0,0.92)', 'rgba(235,115,0,0.45)');
const _sigGreenHaloTex = makeSignalGlowTex('rgba(0,215,65,0.88)', 'rgba(0,165,45,0.42)');

function createCornerSignal(
  x: number,
  z: number,
  dir: 'NB' | 'SB' | 'EB' | 'WB'
): { group: THREE.Group; rig: SignalLightRig } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  // Classic railway / train-style dark matte steel mast & high-contrast black signal housing!
  const poleMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.44,
    metalness: 0.72,
  });
  const housingMat = new THREE.MeshStandardMaterial({
    color: 0x0b0f17,
    roughness: 0.52,
    metalness: 0.35,
  });
  const backplateMat = new THREE.MeshStandardMaterial({
    color: 0x05070c,
    roughness: 0.7,
    metalness: 0.2,
  });
  const borderMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.45,
    metalness: 0.1,
  });
  const hoodMat = new THREE.MeshStandardMaterial({
    color: 0x05070c,
    roughness: 0.7,
    side: THREE.DoubleSide,
  });

  const mast = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 7.9, 10), poleMat);
  mast.position.y = 3.95;
  mast.castShadow = true;
  group.add(mast);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.44, 0.5, 10), housingMat);
  base.position.y = 0.25;
  group.add(base);

  const armDir = dir === 'NB' ? { ax: -1, az: 0, rotY: 0 }
    : dir === 'SB' ? { ax: 1, az: 0, rotY: Math.PI }
    : dir === 'EB' ? { ax: 0, az: -1, rotY: -Math.PI / 2 }
    : { ax: 0, az: 1, rotY: Math.PI / 2 };

  const armLen = 5.0;
  const arm = new THREE.Mesh(
    new THREE.BoxGeometry(armDir.ax !== 0 ? armLen : 0.24, 0.24, armDir.az !== 0 ? armLen : 0.24),
    poleMat
  );
  arm.position.set(armDir.ax * (armLen / 2), 7.55, armDir.az * (armLen / 2));
  group.add(arm);

  const head = new THREE.Group();
  head.position.set(armDir.ax * (armLen - 0.55), 6.9, armDir.az * (armLen - 0.55));
  head.rotation.y = armDir.rotY;

  // High-contrast railway signal black backplate with crisp white outline border
  const border = new THREE.Mesh(new THREE.BoxGeometry(1.62, 3.36, 0.1), borderMat);
  border.position.set(0, 0, -0.22);
  head.add(border);
  const backplate = new THREE.Mesh(new THREE.BoxGeometry(1.48, 3.22, 0.14), backplateMat);
  backplate.position.set(0, 0, -0.18);
  head.add(backplate);

  const box = new THREE.Mesh(new THREE.BoxGeometry(1.18, 2.94, 0.58), housingMat);
  head.add(box);

  // Deep vivid tone-unmapped 3-aspect lenses (ACESFilmic NEVER washes them pale!)
  const redMat = new THREE.MeshBasicMaterial({
    color: 0x2a0404,
    toneMapped: false,
  });
  const yellowMat = new THREE.MeshBasicMaterial({
    color: 0x291c02,
    toneMapped: false,
  });
  const greenMat = new THREE.MeshBasicMaterial({
    color: 0x032610,
    toneMapped: false,
  });

  const lensGeo = new THREE.CircleGeometry(0.42, 24);
  const visorGeo = new THREE.CylinderGeometry(0.46, 0.46, 0.52, 20, 1, true, -Math.PI * 0.6, Math.PI * 1.2);
  visorGeo.rotateX(Math.PI / 2);

  // Top: RED
  const rLens = new THREE.Mesh(lensGeo, redMat);
  rLens.position.set(0, 0.92, 0.305);
  head.add(rLens);
  const rVisor = new THREE.Mesh(visorGeo, hoodMat);
  rVisor.rotation.z = Math.PI; // hood shields top half
  rVisor.position.set(0, 0.92, 0.52);
  head.add(rVisor);

  const stopHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.75),
    new THREE.MeshBasicMaterial({
      map: _sigRedHaloTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  stopHalo.position.set(0, 0.92, 0.34);
  head.add(stopHalo);

  const stopHaloOuter = new THREE.Mesh(
    new THREE.PlaneGeometry(2.65, 2.65),
    new THREE.MeshBasicMaterial({
      map: _sigRedHaloTex,
      transparent: true,
      opacity: 0.32,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  stopHaloOuter.position.set(0, 0.92, 0.36);
  head.add(stopHaloOuter);

  // Middle: YELLOW (deep pure amber-gold so unmistakable in noon sun & dark night!)
  const yLens = new THREE.Mesh(lensGeo, yellowMat);
  yLens.position.set(0, 0.0, 0.305);
  head.add(yLens);
  const yVisor = new THREE.Mesh(visorGeo, hoodMat);
  yVisor.rotation.z = Math.PI;
  yVisor.position.set(0, 0.0, 0.52);
  head.add(yVisor);

  const yellowHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.MeshBasicMaterial({
      map: _sigYellowHaloTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  yellowHalo.position.set(0, 0.0, 0.34);
  head.add(yellowHalo);

  // Bottom: GREEN
  const gLens = new THREE.Mesh(lensGeo, greenMat);
  gLens.position.set(0, -0.92, 0.305);
  head.add(gLens);
  const gVisor = new THREE.Mesh(visorGeo, hoodMat);
  gVisor.rotation.z = Math.PI;
  gVisor.position.set(0, -0.92, 0.52);
  head.add(gVisor);

  const greenHalo = new THREE.Mesh(
    new THREE.PlaneGeometry(1.9, 1.9),
    new THREE.MeshBasicMaterial({
      map: _sigGreenHaloTex,
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    })
  );
  greenHalo.position.set(0, -0.92, 0.34);
  head.add(greenHalo);

  group.add(head);

  return { group, rig: { redMat, yellowMat, greenMat, stopHalo, stopHaloOuter, yellowHalo, greenHalo } };
}

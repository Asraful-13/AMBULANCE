import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { SoundEngine } from './audio';
import {
  BARRICADE_COLLIDERS,
  BUILDING_COLLIDERS,
  FLYOVER_INNER_OFFSET,
  FLYOVER_OUTER_OFFSET,
  FUEL_STATIONS,
  INNER_LANE_OFFSET,
  INTERSECTIONS,
  OUTER_LANE_OFFSET,
  POLICE_POSTS,
  PULLOVER_OFFSET,
  RAIL_CROSSINGS,
  RAIL_TRACK_Z,
  ROAD_BLOCKERS,
  ROAD_EXTENT_X,
  ROAD_EXTENT_Z,
  ROAD_HALF,
  ROAD_X_LINES,
  ROAD_Z_LINES,
  TAXI_STAND,
  WORLD_BOUND_X,
  WORLD_BOUND_Z,
  getFlyoverElevation,
  getFlyoverLanes,
  getSignalStates,
  getTrafficLanes,
} from './cityLayout';
import {
  AmbulanceRig,
  BuiltCityWorld,
  SignalLightRig,
  buildCityWorld,
  clearTrafficPrototypeCache,
  createAmbulanceByType,
  createTrafficVehicle,
  getSharedTrafficMaterials,
} from './models';
import { ProceduralTextureSet, createProceduralTextures } from './textures';
import {
  AMBULANCE_COLORS,
  CameraMode,
  ControlState,
  GearMode,
  HudSnapshot,
  IndicatorState,
  LevelDefinition,
  MinimapSignalDot,
  MinimapTrafficDot,
  MissionPhase,
  MissionResult,
  ScreenId,
  TrafficOvertakeMode,
  VehicleId,
  getVehicleSpec,
} from './types';

interface TrafficAgent {
  id: number;
  kind: 'car' | 'bus' | 'truck' | 'bike' | 'police' | 'taxi' | 'hydra' | 'farana';
  mesh: THREE.Group;
  axis: 'x' | 'z';
  roadCoord: number;
  dir: 1 | -1;
  subLane: 'left' | 'right';
  laneOffset: number;
  currentLatOffset: number;
  s: number; // position along travel axis
  x: number;
  y: number;
  z: number;
  yaw: number;
  pitch: number;
  isFlyover: boolean;
  flyoverIndex: number;
  baseSpeed: number;
  speed: number;
  halfLen: number;
  halfWid: number;
  hitCooldown: number;
  isBraking: boolean;
  wasBrakingMat: boolean;
  laneKey: string;
  tailMesh?: THREE.Mesh;
  headPoolMesh?: THREE.Mesh;
  wheels: Array<{ mesh: THREE.Object3D; radius: number }>;
  baseYaw: number;
}

interface DispatchAmbulanceAgent {
  mesh: THREE.Group;
  x: number;
  z: number;
  yaw: number;
  speed: number;
  targetX: number;
  targetZ: number;
  state: 'exiting_stand' | 'driving' | 'arrived';
  wheels: Array<{ mesh: THREE.Object3D; radius: number }>;
}

interface LaneHazard {
  s: number;
  halfLen: number;
  innerEdge: number; // distance from road center to innermost edge of cones/officer
  capSpeed: number;
  kind: 'work' | 'police';
}

const TRAFFIC_COLORS = [
  '#b91c1c',
  '#1d4ed8',
  '#d97706',
  '#047857',
  '#cbd5e1',
  '#334155',
  '#6d28d9',
  '#0369a1',
  '#c2410c',
];

const BUS_COLORS = ['#d97706', '#0369a1', '#15803d', '#b91c1c'];
const TRUCK_COLORS = ['#334155', '#1e3a8a', '#991b1b', '#115e59'];

// Module-level scratch vectors to avoid GC pressure inside animation loop
const _camTargetPos = new THREE.Vector3();
const _camLookAt = new THREE.Vector3();
const _curLookAt = new THREE.Vector3();
const _skyDayCol = new THREE.Color(0x1f62b5);
const _skyDuskCol = new THREE.Color(0xc2410c);
const _skyNightCol = new THREE.Color(0x02050c);
const _fogDayCol = new THREE.Color(0x88bef0);
const _fogDuskCol = new THREE.Color(0xd97745);
const _fogNightCol = new THREE.Color(0x040812);
const _domeDayCol = new THREE.Color(0xffffff);
const _domeDuskCol = new THREE.Color(0xffb38a);
const _domeNightCol = new THREE.Color(0x050913);
const _hemiDayCol = new THREE.Color(0x5fa4f5);
const _hemiNightCol = new THREE.Color(0x15223b);
const _sunDayCol = new THREE.Color(0xffebd0);
const _sunDuskCol = new THREE.Color(0xff9248);
const _sunNightCol = new THREE.Color(0x5b76a8);
const _tmpSkyCol = new THREE.Color();

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

function createSkyDome(): { mesh: THREE.Mesh; material: THREE.MeshBasicMaterial } {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, '#0a2d6b');
  grad.addColorStop(0.28, '#1652a8');
  grad.addColorStop(0.54, '#438ce0');
  grad.addColorStop(0.74, '#8bc0f2');
  grad.addColorStop(1.0, '#74aee8');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // Radiant golden-white solar corona on the eastern afternoon sky
  const sunX = 372;
  const sunY = 92;
  const corona = ctx.createRadialGradient(sunX, sunY, 3, sunX, sunY, 74);
  corona.addColorStop(0.0, 'rgba(255, 252, 232, 0.98)');
  corona.addColorStop(0.14, 'rgba(254, 240, 178, 0.72)');
  corona.addColorStop(0.45, 'rgba(253, 214, 138, 0.24)');
  corona.addColorStop(1.0, 'rgba(253, 214, 138, 0.0)');
  ctx.fillStyle = corona;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 74, 0, Math.PI * 2);
  ctx.fill();

  // Sculpted crisp cumulus clouds drifting across upper sky hemisphere
  let seed = 4201;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < 38; i++) {
    const cx = rand() * 512;
    const cy = 58 + rand() * 92;
    const puffCount = 4 + Math.floor(rand() * 4);
    for (let p = 0; p < puffCount; p++) {
      const px = cx + (p - puffCount * 0.5) * (9 + rand() * 10);
      const py = cy + (rand() - 0.5) * 9;
      const rx = 14 + rand() * 20;
      const ry = 8 + rand() * 10;
      const cg = ctx.createRadialGradient(px, py - 2, 1, px, py, rx);
      cg.addColorStop(0, 'rgba(255,255,255,0.78)');
      cg.addColorStop(0.55, 'rgba(235,244,255,0.38)');
      cg.addColorStop(1, 'rgba(210,230,252,0)');
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(1, ry / rx);
      ctx.fillStyle = cg;
      ctx.beginPath();
      ctx.arc(0, 0, rx, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  const material = new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, side: THREE.BackSide, fog: false });
  const mesh = new THREE.Mesh(new THREE.SphereGeometry(2050, 28, 18), material);
  return { mesh, material };
}

function createStarField(): { points: THREE.Points; material: THREE.PointsMaterial } {
  const count = 420;
  const positions = new Float32Array(count * 3);
  let seed = 8813;
  const rand = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed - 1) / 2147483646;
  };
  for (let i = 0; i < count; i++) {
    const theta = rand() * Math.PI * 2;
    const phi = 0.08 + rand() * (Math.PI * 0.42);
    const r = 1920;
    positions[i * 3] = r * Math.cos(phi) * Math.cos(theta);
    positions[i * 3 + 1] = r * Math.sin(phi);
    positions[i * 3 + 2] = r * Math.cos(phi) * Math.sin(theta);
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const material = new THREE.PointsMaterial({
    color: 0xe2e8f0,
    size: 4.5,
    sizeAttenuation: true,
    transparent: true,
    opacity: 0,
    fog: false,
    depthWrite: false,
  });
  const points = new THREE.Points(geo, material);
  return { points, material };
}

function normalizeAngleDiff(a: number): number {
  while (a > Math.PI) a -= Math.PI * 2;
  while (a < -Math.PI) a += Math.PI * 2;
  return a;
}

interface ObbHitResult {
  hit: boolean;
  nx: number; // MTV pointing from B (traffic) toward A (ambulance)
  nz: number;
  overlap: number;
  contactX: number;
  contactZ: number;
}

/**
 * Exact 2D Oriented Bounding Box (SAT) overlap test on XZ plane.
 * Local forward = -Z, local right = +X; yaw rotates counter-clockwise around +Y.
 */
function testOBBOverlap(
  ax: number, az: number, aYaw: number, aHalfWid: number, aHalfLen: number,
  bx: number, bz: number, bYaw: number, bHalfWid: number, bHalfLen: number
): ObbHitResult {
  const aRx = Math.cos(aYaw);
  const aRz = -Math.sin(aYaw);
  const aFx = -Math.sin(aYaw);
  const aFz = -Math.cos(aYaw);

  const bRx = Math.cos(bYaw);
  const bRz = -Math.sin(bYaw);
  const bFx = -Math.sin(bYaw);
  const bFz = -Math.cos(bYaw);

  const dx = ax - bx;
  const dz = az - bz;

  // 4 separating axes: A right, A fwd, B right, B fwd
  const axes: Array<[number, number]> = [
    [aRx, aRz],
    [aFx, aFz],
    [bRx, bRz],
    [bFx, bFz],
  ];

  let minOverlap = Infinity;
  let bestNx = 0;
  let bestNz = 0;

  for (let i = 0; i < 4; i++) {
    const ux = axes[i][0];
    const uz = axes[i][1];
    const ra =
      Math.abs(aRx * ux + aRz * uz) * aHalfWid +
      Math.abs(aFx * ux + aFz * uz) * aHalfLen;
    const rb =
      Math.abs(bRx * ux + bRz * uz) * bHalfWid +
      Math.abs(bFx * ux + bFz * uz) * bHalfLen;
    const dist = Math.abs(dx * ux + dz * uz);
    const overlap = ra + rb - dist;
    if (overlap <= 0) {
      return { hit: false, nx: 0, nz: 0, overlap: 0, contactX: 0, contactZ: 0 };
    }
    if (overlap < minOverlap) {
      minOverlap = overlap;
      const sign = dx * ux + dz * uz >= 0 ? 1 : -1;
      bestNx = ux * sign;
      bestNz = uz * sign;
    }
  }

  return {
    hit: true,
    nx: bestNx,
    nz: bestNz,
    overlap: minOverlap,
    contactX: (ax + bx) * 0.5,
    contactZ: (az + bz) * 0.5,
  };
}

interface CrashSpark {
  mesh: THREE.Mesh;
  vx: number;
  vy: number;
  vz: number;
  life: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: HudSnapshot) => void;
  onMissionComplete: (result: MissionResult) => void;
  onMissionFailed: (result: MissionResult) => void;
}

export class AmbulanceGameEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;
  public readonly sound: SoundEngine;

  private isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private hemiLight: THREE.HemisphereLight;
  private skyDomeMat: THREE.MeshBasicMaterial;
  private starMat: THREE.PointsMaterial;
  private sunLight: THREE.DirectionalLight;
  private fillLight: THREE.DirectionalLight;
  private textures: ProceduralTextureSet;
  private world: BuiltCityWorld;
  private ambulance: AmbulanceRig;

  private traffic: TrafficAgent[] = [];
  private dispatchAmbulances: DispatchAmbulanceAgent[] = [];
  private laneBuckets = new Map<string, TrafficAgent[]>();
  private laneHazards = new Map<string, LaneHazard[]>();
  private intersectionMap = new Map<string, (typeof INTERSECTIONS)[number]>();
  private trafficGroup: THREE.Group;
  private crashSparks: CrashSpark[] = [];

  // Loop state
  private frameId = 0;
  private lastTimeMs = 0;
  private simTimeSec = 0;
  private hudAccumSec = 0;
  private disposed = false;

  // Day/Night cycle state
  private timeOfDayMode: 'auto' | 'day' | 'night' = 'auto';
  private nightFactor = 0; // 0 = bright day, 1 = night with streetlights ON
  private dayCycleSec = 0;

  // Railway crossing & animated express train state
  private trainX = -260;
  private railGatesClosed = false;
  private railGateAngle = 0; // 0 = open upright, 1 = closed horizontal
  private railBellTimer = 0;
  private railFlashTimer = 0;

  // Current UI screen & level
  private screen: ScreenId = 'menu';
  private activeLevel: LevelDefinition | null = null;
  private steeringSensitivity = 1.0;

  // Player physics state (local forward = -Z when yaw = 0)
  private playerX: number = TAXI_STAND.bayX;
  private playerZ: number = TAXI_STAND.bayZ;
  private playerYaw = 0; // radians; 0 faces -Z (North), +PI/2 faces -X (West), -PI/2 faces +X (East)
  private speedMs = 0; // positive = forward, negative = reverse
  private currentAccel = 0; // smoothed longitudinal accel for silky throttle/brake feel
  private steerAngle = 0; // smoothed front wheel steering radians
  private wheelSpinAngle = 0;
  private bodyPitch = 0;
  private bodyRoll = 0;
  private shakeIntensity = 0;

  // Vehicle systems
  private activeVehicleId: VehicleId = 'ambulance_4w';
  private activeColorId: string = AMBULANCE_COLORS[0].id;
  private engineOn = false;
  private gear: GearMode = 'D';
  private sirenOn = false;
  private overtakeSignalOn = false;
  private overtakeMode: TrafficOvertakeMode = 'steady_lanes';
  private sirenFlashTimer = 0;
  private headlightsManual: boolean | null = null;
  private indicator: IndicatorState = 'off';
  private indicatorTimer = 0;
  private indicatorLit = false;
  private cameraMode: CameraMode = 'behind';
  private garageOrbitAngle = 0.68;
  private garagePitch = 0.28;
  private garageAutoSpinPause = 0;

  // Full 360° interactive camera orbit state
  private orbitYaw = 0; // relative to vehicle heading (unbounded 360°+)
  private orbitPitch = 0.34; // vertical tilt radians
  private driverLookPitch = 0; // vertical tilt inside cab
  private orbitDistScale = 1.0; // pinch/wheel zoom scale
  private autoRotate360 = false;
  private menuOrbitOffset = 0;
  private menuPitch = 0.32;
  private canvasPointers = new Map<number, { x: number; y: number }>();
  private lastPinchDist: number | null = null;
  private lastCanvasTapMs = 0;
  private pointerDownPos: { x: number; y: number } | null = null;

  // Input controls
  private controls: ControlState = {
    throttle: false,
    brake: false,
    steerLeft: false,
    steerRight: false,
    steerWheelValue: 0,
    hornNormal: false,
    hornAir: false,
    drivePedal: false,
    reversePedal: false,
  };

  // Mission state
  private activeTrafficSpeedMult = 1;
  private activeFuelBurnMult = 1;
  private activePenaltyMult = 1;
  private phase: MissionPhase = 'to_patient';
  private timeRemainingSec = 240;
  private missionElapsedSec = 0;
  private patientHealth = 100;
  private penaltyCoins = 0;
  private crashes = 0;
  private redLightsRun = 0;
  private zoneProgress = 0;
  private crashCooldown = 0;
  private redLightCooldownMap = new Map<string, number>();
  private lastIntersectionZoneMap = new Map<string, boolean>();

  // Diesel fuel & petrol pump state
  private fuelPct = 100;
  private lastFuelBurnRate = 0.85;
  private inFuelStation = false;
  private activeFuelStationName: string | null = null;
  private refuelCostCoins = 0;
  private nearestFuelDistM = 0;
  private lowFuelWarned = false;

  // Transient HUD toast/prompt
  private alertText: string | null = null;
  private alertTone: 'danger' | 'warn' | 'good' | null = null;
  private alertTimer = 0;
  private enginePromptTimer = 0;

  // Camera smoothing
  private camInitialized = false;

  // Pre-allocated HUD payload arrays
  private hudTrafficDots: MinimapTrafficDot[] = [];
  private hudSignalDots: MinimapSignalDot[] = [];

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.sound = new SoundEngine();

    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 0.94;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 1.5));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFShadowMap;
    this.renderer.setSize(container.clientWidth || window.innerWidth, container.clientHeight || window.innerHeight);
    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    // Scene & crisp vibrant coastal daylight atmosphere (scales smoothly into dusk/night)
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x1f62b5);
    this.scene.fog = new THREE.FogExp2(0x88bef0, 0.00088);

    // Studio environment reflection (PMREM RoomEnvironment) balanced so metallics gleam without graying colors
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.42;
    pmrem.dispose();

    // Camera (far plane covers the full 1.8km highway horizon & bridges)
    const aspect = (container.clientWidth || window.innerWidth) / Math.max(1, container.clientHeight || window.innerHeight);
    this.camera = new THREE.PerspectiveCamera(60, aspect, 0.25, 2400);

    // Sky Dome + Night Starfield
    const sky = createSkyDome();
    this.skyDomeMat = sky.material;
    this.scene.add(sky.mesh);
    const stars = createStarField();
    this.starMat = stars.material;
    this.scene.add(stars.points);

    // 3-point outdoor lighting rig (+30% brightness boost)
    this.hemiLight = new THREE.HemisphereLight(0x7fc4ff, 0x30362c, 0.73);
    this.hemiLight.position.set(0, 120, 0);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(0xfff5e6, 3.18);
    this.sunLight.position.set(70, 110, 55);
    this.sunLight.castShadow = !this.isSoftwareGl;
    this.sunLight.shadow.mapSize.set(this.isSoftwareGl ? 1024 : 2048, this.isSoftwareGl ? 1024 : 2048);
    const d = 75;
    this.sunLight.shadow.camera.left = -d;
    this.sunLight.shadow.camera.right = d;
    this.sunLight.shadow.camera.top = d;
    this.sunLight.shadow.camera.bottom = -d;
    this.sunLight.shadow.camera.near = 20;
    this.sunLight.shadow.camera.far = 310;
    this.sunLight.shadow.bias = -0.0005;
    this.sunLight.shadow.normalBias = 0.04;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(0x7dd3fc, 0.57);
    this.fillLight.position.set(-70, 50, -60);
    this.scene.add(this.fillLight);

    // Procedural textures & city world
    this.textures = createProceduralTextures(this.renderer);
    this.world = buildCityWorld(this.textures);
    this.scene.add(this.world.cityGroup);

    // Precompute intersection lookup map to avoid O(N) Array.find inside traffic AI loop
    for (let i = 0; i < INTERSECTIONS.length; i++) {
      const node = INTERSECTIONS[i];
      this.intersectionMap.set(`${node.x}_${node.z}`, node);
    }

    // Precompute road-work barricades & police checkpoint hazards per road side
    // so traffic cars smoothly steer around them on the open inner lane side.
    const pushHazard = (axis: 'x' | 'z', roadCoord: number, sideSign: number, h: LaneHazard) => {
      const key = `${axis}_${roadCoord}_${sideSign}`;
      let list = this.laneHazards.get(key);
      if (!list) {
        list = [];
        this.laneHazards.set(key, list);
      }
      list.push(h);
    };
    const nearest = (arr: readonly number[], val: number): number => {
      let best = arr[0];
      let bestD = Math.abs(val - best);
      for (let i = 1; i < arr.length; i++) {
        const d = Math.abs(val - arr[i]);
        if (d < bestD) {
          bestD = d;
          best = arr[i];
        }
      }
      return best;
    };
    for (const b of ROAD_BLOCKERS) {
      const isNS = Math.abs(b.rotY) < 0.25;
      const axis: 'x' | 'z' = isNS ? 'z' : 'x';
      const roadCoord = isNS ? nearest(ROAD_X_LINES, b.x) : nearest(ROAD_Z_LINES, b.z);
      const rel = isNS ? b.x - roadCoord : b.z - roadCoord;
      const sideSign = rel >= 0 ? 1 : -1;
      const coneHalfSpan = b.w * 0.58; // includes flanking safety cones
      const innerEdge = Math.max(2.6, Math.abs(rel) - coneHalfSpan);
      pushHazard(axis, roadCoord, sideSign, {
        s: isNS ? b.z : b.x,
        halfLen: b.d * 0.5 + 1.0,
        innerEdge,
        capSpeed: 5.5,
        kind: 'work',
      });
    }
    for (const p of POLICE_POSTS) {
      const isEW = Math.abs(Math.sin(p.cruiserRotY)) > 0.5;
      const axis: 'x' | 'z' = isEW ? 'x' : 'z';
      const roadCoord = isEW ? nearest(ROAD_Z_LINES, p.cruiserZ) : nearest(ROAD_X_LINES, p.cruiserX);
      const rel = isEW ? p.officerZ - roadCoord : p.officerX - roadCoord;
      const sideSign = rel >= 0 ? 1 : -1;
      // Officers stand at the curb edge (~7.8m); keep normal 5.65m outer-lane cars steady without swerving
      const innerEdge = Math.max(4.6, Math.abs(rel) - 0.72);
      pushHazard(axis, roadCoord, sideSign, {
        s: isEW ? p.officerX : p.officerZ,
        halfLen: 4.8,
        innerEdge,
        capSpeed: 5.2,
        kind: 'police',
      });
    }

    // Traffic container
    this.trafficGroup = new THREE.Group();
    this.scene.add(this.trafficGroup);

    // Player ambulance
    const defaultColor = AMBULANCE_COLORS[0];
    this.ambulance = createAmbulanceByType(
      this.activeVehicleId,
      defaultColor.hex,
      defaultColor.accentHex,
      this.textures.contactShadow
    );
    this.scene.add(this.ambulance.group);
    this.ambulance.group.position.set(this.playerX, 0, this.playerZ);

    // Lightweight pooled 3D crash sparks for impact feedback
    const sparkGeo = new THREE.BoxGeometry(0.18, 0.18, 0.18);
    const sparkColors = [0xfef08a, 0xf97316, 0xef4444, 0xffffff];
    for (let i = 0; i < 16; i++) {
      const m = new THREE.Mesh(
        sparkGeo,
        new THREE.MeshBasicMaterial({ color: sparkColors[i % sparkColors.length] })
      );
      m.visible = false;
      this.scene.add(m);
      this.crashSparks.push({ mesh: m, vx: 0, vy: 0, vz: 0, life: 0 });
    }

    // Initial light traffic for menu showcase
    this.spawnTraffic('light');
    this.world.patientMarker.group.position.set(-24, 0, -12);

    // Pre-compile shaders on real GPUs
    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    // Bind events
    window.addEventListener('resize', this.handleResize);
    const canvas = this.renderer.domElement;
    canvas.style.touchAction = 'none';
    canvas.addEventListener('webglcontextlost', this.handleContextLost, false);
    canvas.addEventListener('pointerdown', this.handleCanvasPointerDown);
    canvas.addEventListener('pointermove', this.handleCanvasPointerMove);
    canvas.addEventListener('pointerup', this.handleCanvasPointerUp);
    canvas.addEventListener('pointercancel', this.handleCanvasPointerUp);
    canvas.addEventListener('wheel', this.handleCanvasWheel, { passive: false });

    // Kick off render loop
    this.lastTimeMs = performance.now();
    this.scheduleNextFrame();
  }

  private handleCanvasPointerDown = (e: PointerEvent): void => {
    this.sound.unlock();
    this.canvasPointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    try {
      this.renderer.domElement.setPointerCapture(e.pointerId);
    } catch {
      // ignore if capture unsupported
    }
    if (this.canvasPointers.size === 1) {
      this.pointerDownPos = { x: e.clientX, y: e.clientY };
      this.lastPinchDist = null;
    } else if (this.canvasPointers.size === 2) {
      const pts = Array.from(this.canvasPointers.values());
      this.lastPinchDist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    }
  };

  private handleCanvasPointerMove = (e: PointerEvent): void => {
    const prev = this.canvasPointers.get(e.pointerId);
    if (!prev) return;
    const dx = e.clientX - prev.x;
    const dy = e.clientY - prev.y;
    prev.x = e.clientX;
    prev.y = e.clientY;

    if (this.canvasPointers.size === 2) {
      const pts = Array.from(this.canvasPointers.values());
      const dist = Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
      if (this.lastPinchDist !== null && dist > 10) {
        const ratio = this.lastPinchDist / dist;
        this.orbitDistScale = THREE.MathUtils.clamp(this.orbitDistScale * ratio, 0.55, 2.2);
      }
      this.lastPinchDist = dist;
      return;
    }

    // 1-finger or mouse drag: rotate 360° smoothly
    this.applyOrbitDrag(dx, dy);
  };

  private handleCanvasPointerUp = (e: PointerEvent): void => {
    this.canvasPointers.delete(e.pointerId);
    if (this.canvasPointers.size < 2) {
      this.lastPinchDist = null;
    }
    // Quick double-tap resets camera behind ambulance
    if (this.canvasPointers.size === 0 && this.pointerDownPos && this.screen === 'playing') {
      const moved = Math.hypot(e.clientX - this.pointerDownPos.x, e.clientY - this.pointerDownPos.y);
      if (moved < 8) {
        const now = performance.now();
        if (now - this.lastCanvasTapMs < 320) {
          this.resetCameraOrbit();
          this.lastCanvasTapMs = 0;
        } else {
          this.lastCanvasTapMs = now;
        }
      }
    }
    this.pointerDownPos = null;
  };

  private handleCanvasWheel = (e: WheelEvent): void => {
    e.preventDefault();
    const factor = e.deltaY > 0 ? 1.08 : 0.92;
    this.orbitDistScale = THREE.MathUtils.clamp(this.orbitDistScale * factor, 0.55, 2.2);
  };

  private applyOrbitDrag(dx: number, dy: number): void {
    const yawSpeed = 0.0072;
    const pitchSpeed = 0.0058;

    if (this.screen === 'garage') {
      this.garageOrbitAngle -= dx * yawSpeed * 1.15;
      this.garagePitch = THREE.MathUtils.clamp(this.garagePitch + dy * pitchSpeed, 0.08, 1.15);
      this.garageAutoSpinPause = 3.0;
    } else if (this.screen === 'menu' || this.screen === 'levels' || this.screen === 'settings') {
      this.menuOrbitOffset -= dx * yawSpeed;
      this.menuPitch = THREE.MathUtils.clamp(this.menuPitch + dy * pitchSpeed, 0.12, 1.25);
    } else {
      this.autoRotate360 = false;
      this.orbitYaw -= dx * yawSpeed;
      if (this.cameraMode === 'driver') {
        this.driverLookPitch = THREE.MathUtils.clamp(this.driverLookPitch - dy * pitchSpeed, -0.55, 0.72);
      } else {
        this.orbitPitch = THREE.MathUtils.clamp(this.orbitPitch + dy * pitchSpeed, 0.1, 1.32);
      }
    }
  }

  private handleContextLost = (e: Event): void => {
    e.preventDefault();
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
  };

  private handleResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  public setScreen(screen: ScreenId): void {
    const prev = this.screen;
    this.screen = screen;
    if (screen !== 'playing') {
      this.controls.throttle = false;
      this.controls.brake = false;
      this.controls.drivePedal = false;
      this.controls.reversePedal = false;
      this.controls.steerLeft = false;
      this.controls.steerRight = false;
      this.controls.hornNormal = false;
      this.controls.hornAir = false;
      this.sound.setNormalHorn(false);
      this.sound.setAirHorn(false);
      if (screen !== 'paused') {
        this.sound.setSirenOn(false);
        this.sound.setEngineOn(false);
      }
    } else if (prev === 'paused') {
      if (this.engineOn) this.sound.setEngineOn(true);
      if (this.sirenOn) this.sound.setSirenOn(true);
    }
    this.camInitialized = false;
  }

  public applySettings(
    volume: number,
    muted: boolean,
    sensitivity: number,
    overtakeMode?: TrafficOvertakeMode
  ): void {
    this.sound.setVolume(volume, muted);
    this.steeringSensitivity = sensitivity;
    if (overtakeMode) {
      this.overtakeMode = overtakeMode;
    }
  }

  public setAmbulanceColor(colorId: string): void {
    this.activeColorId = colorId;
    const opt = AMBULANCE_COLORS.find((c) => c.id === colorId) ?? AMBULANCE_COLORS[0];
    this.ambulance.paintMaterials.forEach((m) => m.color.set(opt.hex));
    this.ambulance.stripeMaterials.forEach((m) => m.color.set(opt.accentHex));
  }

  public setAmbulanceModel(vehicleId: VehicleId, colorId?: string): void {
    if (colorId) this.activeColorId = colorId;
    if (vehicleId === this.activeVehicleId) {
      this.setAmbulanceColor(this.activeColorId);
      return;
    }
    this.activeVehicleId = vehicleId;
    const oldGroup = this.ambulance.group;
    this.scene.remove(oldGroup);
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    oldGroup.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
          disposedGeos.add(mesh.geometry);
          mesh.geometry.dispose();
        }
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        mats.forEach((m) => {
          if (m && !disposedMats.has(m)) {
            disposedMats.add(m);
            const std = m as THREE.MeshBasicMaterial;
            if (std.map && std.map !== this.textures.contactShadow) {
              std.map.dispose();
            }
            m.dispose();
          }
        });
      }
    });

    const opt = AMBULANCE_COLORS.find((c) => c.id === this.activeColorId) ?? AMBULANCE_COLORS[0];
    this.ambulance = createAmbulanceByType(vehicleId, opt.hex, opt.accentHex, this.textures.contactShadow);
    this.scene.add(this.ambulance.group);
    this.syncAmbulanceVisuals(0);
  }

  public startMission(level: LevelDefinition): void {
    this.activeLevel = level;
    this.screen = 'playing';

    // Reset player at level spawn
    this.playerX = level.startPos.x;
    this.playerZ = level.startPos.z;
    this.playerYaw = level.startPos.yaw;
    this.speedMs = 0;
    this.currentAccel = 0;
    this.steerAngle = 0;
    this.bodyPitch = 0;
    this.bodyRoll = 0;
    this.shakeIntensity = 0;

    this.engineOn = false;
    this.gear = 'D';
    this.sirenOn = false;
    this.overtakeSignalOn = false;
    this.indicator = 'off';
    this.indicatorLit = false;
    this.sound.silenceLoops();

    // Reset controls
    this.controls = {
      throttle: false,
      brake: false,
      steerLeft: false,
      steerRight: false,
      steerWheelValue: 0,
      hornNormal: false,
      hornAir: false,
      drivePedal: false,
      reversePedal: false,
    };

    // Mission objective
    this.phase = 'to_patient';
    this.timeRemainingSec = level.timeLimitSec;
    this.missionElapsedSec = 0;
    this.patientHealth = 100;
    this.penaltyCoins = 0;
    this.crashes = 0;
    this.redLightsRun = 0;
    this.zoneProgress = 0;
    this.crashCooldown = 0;
    this.redLightCooldownMap.clear();
    this.lastIntersectionZoneMap.clear();

    // Reset diesel fuel tank to full
    this.fuelPct = 100;
    this.lastFuelBurnRate = 0.85;
    this.inFuelStation = false;
    this.activeFuelStationName = null;
    this.refuelCostCoins = 0;
    this.nearestFuelDistM = 0;
    this.lowFuelWarned = false;

    // Apply progressive difficulty multipliers for this level (1..1000)
    this.activeTrafficSpeedMult = level.trafficSpeedMult ?? 1;
    this.activeFuelBurnMult = level.fuelBurnMult ?? 1;
    this.activePenaltyMult = level.penaltyMult ?? 1;
    if (level.recommendedTime) {
      this.timeOfDayMode = level.recommendedTime;
      if (level.recommendedTime === 'night') this.nightFactor = 1;
      else if (level.recommendedTime === 'day') this.nightFactor = 0;
    }

    // Place markers
    this.world.patientMarker.group.position.set(level.patientPos.x, 0, level.patientPos.z);
    this.world.patientMarker.group.visible = true;
    this.world.hospitalMarker.ringMesh.visible = false;
    this.world.hospitalMarker.beaconMesh.visible = false;

    // Rebuild traffic for this level
    this.spawnTraffic(level.trafficDensity === 'heavy' ? 'heavy' : 'light');
    this.spawnDispatchAmbulances(level.patientPos.x, level.patientPos.z);

    // Sync ambulance transform
    this.syncAmbulanceVisuals(0);
    this.camInitialized = false;

    this.showAlert(`Level ${level.level} · ${level.tierName}! Press START to dispatch!`, 'good', 3.4);
    this.pushHudSnapshot();
  }

  public setControl(partial: Partial<ControlState>): void {
    Object.assign(this.controls, partial);
    if (partial.hornNormal !== undefined) {
      this.sound.setNormalHorn(this.screen === 'playing' && this.controls.hornNormal);
    }
    if (partial.hornAir !== undefined) {
      this.sound.setAirHorn(this.screen === 'playing' && this.controls.hornAir);
    }
  }

  public startEngine(): void {
    this.sound.unlock();
    if (this.fuelPct <= 0.1) {
      this.showAlert('Out of diesel! Refuel at a petrol pump.', 'danger', 2.4);
      return;
    }
    if (!this.engineOn) {
      this.engineOn = true;
      this.sound.setEngineOn(true);
      this.enginePromptTimer = 0;
      this.showAlert('Engine started', 'good', 1.4);
    }
  }

  public refuelToFull(availableCoins: number): number {
    this.sound.unlock();
    if (!this.inFuelStation) return 0;
    if (this.fuelPct >= 98) {
      this.showAlert('Diesel tank is full! (100%)', 'good', 1.6);
      return 0;
    }
    const fullCost = Math.max(5, Math.ceil(((100 - this.fuelPct) / 100) * 40));
    if (availableCoins >= fullCost) {
      this.fuelPct = 100;
      this.lowFuelWarned = false;
      this.refuelCostCoins = 0;
      this.sound.playRefuelChime();
      this.showAlert(`Diesel filled! (-${fullCost} coins)`, 'good', 2.2);
      this.pushHudSnapshot();
      return fullCost;
    }
    if (availableCoins >= 5) {
      const addedPct = (availableCoins / 40) * 100;
      this.fuelPct = Math.min(100, this.fuelPct + addedPct);
      if (this.fuelPct >= 25) this.lowFuelWarned = false;
      this.refuelCostCoins =
        this.fuelPct >= 98 ? 0 : Math.max(5, Math.ceil(((100 - this.fuelPct) / 100) * 40));
      this.sound.playRefuelChime();
      this.showAlert(
        `Diesel refilled (${Math.round(this.fuelPct)}%) (-${availableCoins} coins)`,
        'good',
        2.2
      );
      this.pushHudSnapshot();
      return availableCoins;
    }
    this.showAlert('Not enough coins to refuel!', 'danger', 2.0);
    return 0;
  }

  public emergencyRefill(availableCoins: number): number {
    this.sound.unlock();
    if (this.fuelPct > 0.1) return 0;
    const cost = Math.min(Math.max(0, availableCoins), 50);
    this.fuelPct = 40;
    this.lowFuelWarned = false;
    this.refuelCostCoins = Math.max(5, Math.ceil(((100 - this.fuelPct) / 100) * 40));
    this.sound.playRefuelChime();
    this.showAlert(
      cost > 0 ? `Emergency diesel added! (40% · -${cost} coins)` : 'Emergency diesel added! (40%)',
      'good',
      2.4
    );
    this.pushHudSnapshot();
    return cost;
  }

  public stopEngine(): void {
    if (this.engineOn) {
      this.engineOn = false;
      this.sound.setEngineOn(false);
      this.showAlert('Engine stopped', 'warn', 1.4);
    }
  }

  public toggleGear(next?: GearMode): void {
    const target: GearMode = next ?? (this.gear === 'D' ? 'R' : 'D');
    if (target === this.gear) return;
    const safeShiftMs = 1.6; // ~6 km/h max speed allowed to switch D <-> R
    if (target === 'R' && this.speedMs > safeShiftMs) {
      this.showAlert('Slow down before switching to Reverse!', 'warn', 1.6);
      return;
    }
    if (target === 'D' && this.speedMs < -safeShiftMs) {
      this.showAlert('Slow down first!', 'warn', 1.4);
      return;
    }
    this.gear = target;
  }

  public toggleSiren(): void {
    this.sound.unlock();
    this.sirenOn = !this.sirenOn;
    this.sound.setSirenOn(this.screen === 'playing' && this.sirenOn);
    if (this.sirenOn) {
      this.showAlert('Siren ON — traffic yielding aside', 'good', 2.0);
    }
  }

  public toggleOvertakeSignal(): void {
    this.sound.unlock();
    this.overtakeSignalOn = !this.overtakeSignalOn;
    this.showAlert(
      this.overtakeSignalOn
        ? 'Overtake Signal ON — buses & cars clearing lane'
        : 'Overtake Signal OFF',
      this.overtakeSignalOn ? 'good' : 'warn',
      2.0
    );
    this.pushHudSnapshot();
  }

  public toggleHeadlights(): void {
    const currentlyOn = this.headlightsManual !== null ? this.headlightsManual : this.nightFactor > 0.25;
    this.headlightsManual = !currentlyOn;
    this.showAlert(
      this.headlightsManual ? 'Headlights ON' : 'Headlights OFF',
      this.headlightsManual ? 'good' : 'warn',
      1.4
    );
    this.pushHudSnapshot();
  }

  public toggleIndicator(side: 'left' | 'right'): void {
    this.sound.unlock();
    if (this.indicator === side) {
      this.indicator = 'off';
      this.indicatorLit = false;
    } else {
      this.indicator = side;
      this.indicatorTimer = 0;
      this.indicatorLit = true;
      this.sound.playIndicatorTick(true);
    }
  }

  public cycleCamera(): CameraMode {
    const order: CameraMode[] = ['behind', 'driver', 'top'];
    const nextIdx = (order.indexOf(this.cameraMode) + 1) % order.length;
    this.cameraMode = order[nextIdx];
    this.orbitYaw = 0;
    this.driverLookPitch = 0;
    this.autoRotate360 = false;
    this.orbitPitch = this.cameraMode === 'top' ? 1.25 : 0.34;
    this.orbitDistScale = 1.0;
    this.camInitialized = false;
    return this.cameraMode;
  }

  public resetCameraOrbit(): void {
    this.orbitYaw = 0;
    this.orbitPitch = this.cameraMode === 'top' ? 1.25 : 0.34;
    this.driverLookPitch = 0;
    this.orbitDistScale = 1.0;
    this.autoRotate360 = false;
    this.showAlert('Camera centered', 'good', 1.1);
  }

  public toggleAutoRotate360(): void {
    this.autoRotate360 = !this.autoRotate360;
    if (this.autoRotate360) {
      if (this.cameraMode === 'driver') {
        this.cameraMode = 'behind';
      }
      this.showAlert('360° auto-rotate ON · drag anytime to steer view', 'good', 2.2);
    } else {
      this.orbitYaw = 0;
      this.orbitPitch = this.cameraMode === 'top' ? 1.25 : 0.34;
      this.showAlert('Camera centered behind ambulance', 'good', 1.4);
    }
  }

  public setGarageOrbitDelta(dxRadians: number, dyRadians = 0): void {
    this.garageOrbitAngle += dxRadians;
    if (dyRadians !== 0) {
      this.garagePitch = THREE.MathUtils.clamp(this.garagePitch + dyRadians, 0.08, 1.15);
    }
    this.garageAutoSpinPause = 3.0;
  }

  public cycleTimeOfDay(): 'auto' | 'day' | 'night' {
    if (this.timeOfDayMode === 'auto') {
      this.timeOfDayMode = 'night';
      this.showAlert('Night mode — streetlights ON', 'good', 1.8);
    } else if (this.timeOfDayMode === 'night') {
      this.timeOfDayMode = 'day';
      this.showAlert('Day mode', 'good', 1.4);
    } else {
      this.timeOfDayMode = 'auto';
      this.showAlert('Auto day / night cycle', 'good', 1.6);
    }
    this.pushHudSnapshot();
    return this.timeOfDayMode;
  }

  private showAlert(text: string, tone: 'danger' | 'warn' | 'good', duration = 2.2): void {
    this.alertText = text;
    this.alertTone = tone;
    this.alertTimer = duration;
  }

  private spawnTraffic(density: 'light' | 'heavy'): void {
    // Clear existing traffic meshes
    while (this.trafficGroup.children.length > 0) {
      this.trafficGroup.remove(this.trafficGroup.children[0]);
    }
    this.traffic = [];
    this.laneBuckets.clear();

    const lanes = getTrafficLanes();
    let idCounter = 1;

    // Pick left (inner fast lane) or right (outer cruising lane) per vehicle type & slot index
    const pickSubLane = (
      kind: TrafficAgent['kind'],
      slotSeed: number,
      forceSub?: 'left' | 'right'
    ): 'left' | 'right' => {
      if (forceSub) return forceSub;
      if (kind === 'hydra' || kind === 'farana') return 'right';
      if (kind === 'bus' || kind === 'truck') return slotSeed % 6 === 0 ? 'left' : 'right';
      if (kind === 'bike' || kind === 'police') return slotSeed % 3 === 0 ? 'right' : 'left';
      return slotSeed % 2 === 0 ? 'left' : 'right';
    };

    const resolveLaneOffset = (
      sideSign: number,
      subLane: 'left' | 'right',
      isFlyover: boolean,
      seed: number
    ): number => {
      if (isFlyover) {
        return sideSign * (subLane === 'left' ? FLYOVER_INNER_OFFSET : FLYOVER_OUTER_OFFSET);
      }
      const jitter = ((seed % 3) - 1) * 0.14; // subtle natural variation inside each lane
      const baseMag = subLane === 'left' ? INNER_LANE_OFFSET : OUTER_LANE_OFFSET;
      return sideSign * (baseMag + jitter);
    };

    const addVehicle = (
      kind: 'car' | 'bus' | 'truck' | 'bike' | 'police' | 'taxi' | 'hydra' | 'farana',
      axis: 'x' | 'z',
      roadCoord: number,
      dir: 1 | -1,
      sideSign: number,
      s: number,
      minSpacing = 11.5,
      flyoverIndex = -1,
      forceSub?: 'left' | 'right'
    ): boolean => {
      const isFlyover = flyoverIndex >= 0;
      const subLane = pickSubLane(kind, idCounter, forceSub);
      const laneOffset = resolveLaneOffset(sideSign, subLane, isFlyover, idCounter);
      const x = axis === 'x' ? s : roadCoord + laneOffset;
      const z = axis === 'z' ? s : roadCoord + laneOffset;
      const y = isFlyover ? getFlyoverElevation(x, flyoverIndex).y : 0;
      // Avoid spawning right on top of ground player spawn
      if (!isFlyover && Math.hypot(x - this.playerX, z - this.playerZ) < 18) return false;
      // Check spacing within same sub-lane AND prevent side-by-side roadblock walls across left/right sub-lanes
      for (let i = 0; i < this.traffic.length; i++) {
        const other = this.traffic[i];
        if (Math.abs(other.y - y) > 2.8) continue;
        if (other.axis === axis && other.roadCoord === roadCoord && other.dir === dir) {
          const sameSub = other.subLane === subLane;
          const ds = Math.abs(other.s - s);
          if (sameSub && ds < minSpacing) return false;
          // Stagger opposite sub-lanes so there is always a clean diagonal gap to overtake!
          if (!sameSub && ds < 7.8) return false;
        } else {
          if (Math.abs(other.x - x) < minSpacing && Math.abs(other.z - z) < minSpacing) return false;
        }
      }

      const palette = kind === 'bus' ? BUS_COLORS : kind === 'truck' ? TRUCK_COLORS : TRAFFIC_COLORS;
      const colorHex =
        kind === 'police'
          ? '#0f172a'
          : kind === 'taxi'
          ? '#facc15'
          : kind === 'hydra'
          ? '#eab308'
          : kind === 'farana'
          ? '#f59e0b'
          : palette[idCounter % palette.length];
      const mesh = createTrafficVehicle(
        kind,
        colorHex,
        this.textures.contactShadow,
        this.textures.busDestSign,
        this.textures.policeSideDecal
      );
      mesh.rotation.order = 'YXZ';
      const baseYaw = axis === 'z' ? (dir === -1 ? 0 : Math.PI) : dir === 1 ? -Math.PI / 2 : Math.PI / 2;
      const dims =
        kind === 'farana'
          ? { len: 3.9, wid: 1.32, spd: 8.6 }
          : kind === 'hydra'
          ? { len: 3.25, wid: 1.24, spd: 9.2 }
          : kind === 'bus'
          ? { len: 4.45, wid: 1.32, spd: 11.2 }
          : kind === 'truck'
          ? { len: 3.45, wid: 1.24, spd: 12.2 }
          : kind === 'bike'
          ? { len: 1.15, wid: 0.48, spd: 18.4 }
          : kind === 'police'
          ? { len: 2.22, wid: 1.04, spd: 17.4 }
          : kind === 'taxi'
          ? { len: 2.18, wid: 1.02, spd: 16.2 }
          : { len: 2.18, wid: 1.02, spd: 15.6 };

      // Ensure ground vehicles never spawn inside a road-work barricade or right on a police officer
      const hazardGuide = isFlyover
        ? { latOffset: laneOffset, hardMaxMag: Infinity }
        : this.computeHazardAvoidance(axis, roadCoord, dir, laneOffset, s, dims.wid, dims.len);
      const startLat = hazardGuide.hardMaxMag < Math.abs(hazardGuide.latOffset)
        ? Math.sign(laneOffset) * hazardGuide.hardMaxMag
        : hazardGuide.latOffset;
      const startX = axis === 'x' ? s : roadCoord + startLat;
      const startZ = axis === 'z' ? s : roadCoord + startLat;
      const elev = isFlyover ? getFlyoverElevation(startX, flyoverIndex) : { y: 0, slopeAngle: 0 };
      const startPitch =
        isFlyover && elev.slopeAngle > 0
          ? (startX * dir < -178 ? elev.slopeAngle : -elev.slopeAngle)
          : 0;
      mesh.position.set(startX, elev.y, startZ);
      mesh.rotation.y = baseYaw;
      mesh.rotation.x = startPitch;
      this.trafficGroup.add(mesh);

      // Left (inner) lane cruises brisker than Right (outer) lane so cars naturally overtake buses & trucks
      const laneSpeedFactor = subLane === 'left' ? 1.14 : 0.92;
      const laneKey = isFlyover ? `fly_${roadCoord}_${dir}` : `${axis}_${roadCoord}_${dir}`;
      const agent: TrafficAgent = {
        id: idCounter++,
        kind,
        mesh,
        axis,
        roadCoord,
        dir,
        subLane,
        laneOffset,
        currentLatOffset: startLat,
        s,
        x: startX,
        y: elev.y,
        z: startZ,
        yaw: baseYaw,
        pitch: startPitch,
        isFlyover,
        flyoverIndex,
        baseYaw,
        baseSpeed: (dims.spd * laneSpeedFactor + (idCounter % 4) * 0.8) * this.activeTrafficSpeedMult,
        speed: dims.spd * laneSpeedFactor * 0.68 * this.activeTrafficSpeedMult,
        halfLen: dims.len,
        halfWid: dims.wid,
        hitCooldown: 0,
        isBraking: false,
        wasBrakingMat: false,
        laneKey,
        tailMesh: mesh.userData.tailMesh as THREE.Mesh | undefined,
        headPoolMesh: mesh.userData.headPoolMesh as THREE.Mesh | undefined,
        wheels: (mesh.userData.wheels as Array<{ mesh: THREE.Object3D; radius: number }>) ?? [],
      };
      this.traffic.push(agent);
      let bucket = this.laneBuckets.get(laneKey);
      if (!bucket) {
        bucket = [];
        this.laneBuckets.set(laneKey, bucket);
      }
      bucket.push(agent);
      return true;
    };

    // 1. Place 5 Hydra cranes + 5 Farana cranes along the right/outer side so left lane stays passable!
    const hydraSpots: Array<{ axis: 'x' | 'z'; road: number; dir: 1 | -1; side: number; s: number }> = [
      { axis: 'z', road: 140, dir: -1, side: 1, s: 332 },
      { axis: 'z', road: 140, dir: 1, side: -1, s: -95 },
      { axis: 'z', road: -140, dir: -1, side: 1, s: 210 },
      { axis: 'x', road: 0, dir: 1, side: 1, s: -55 },
      { axis: 'x', road: 260, dir: -1, side: -1, s: 42 },
    ];
    hydraSpots.forEach((p) => addVehicle('hydra', p.axis, p.road, p.dir, p.side, p.s, 12.0, -1, 'right'));

    const faranaSpots: Array<{ axis: 'x' | 'z'; road: number; dir: 1 | -1; side: number; s: number }> = [
      { axis: 'z', road: 140, dir: -1, side: 1, s: 278 },
      { axis: 'z', road: 140, dir: 1, side: -1, s: 185 },
      { axis: 'z', road: -140, dir: 1, side: -1, s: -180 },
      { axis: 'x', road: 0, dir: -1, side: -1, s: 58 },
      { axis: 'x', road: -260, dir: 1, side: 1, s: -38 },
    ];
    faranaSpots.forEach((p) => addVehicle('farana', p.axis, p.road, p.dir, p.side, p.s, 12.5, -1, 'right'));

    // Flowing multi-lane city traffic staggered cleanly across Left & Right lanes
    const perLaneCount = density === 'heavy' ? 16 : 12;
    lanes.forEach((lane, lIdx) => {
      const sideSign = Math.sign(lane.laneCenterOffset);
      const extent = lane.axis === 'z' ? ROAD_EXTENT_Z - 48 : ROAD_EXTENT_X - 36;
      const span = extent * 2;
      for (let k = 0; k < perLaneCount; k++) {
        const jitter = ((lIdx * 37 + k * 19) % 13) - 6;
        const s = -extent + (((lIdx * 79 + k * (span / perLaneCount) + jitter) % span) + span) % span;
        const r = (lIdx * 3 + k) % 12;
        const kind: TrafficAgent['kind'] =
          r === 0 ? 'police' : r === 1 || r === 6 ? 'bus' : r === 2 || r === 7 ? 'truck' : r === 3 || r === 8 ? 'bike' : 'car';
        const forceSub: 'left' | 'right' =
          kind === 'bus' || kind === 'truck' ? 'right' : k % 2 === 0 ? 'left' : 'right';
        addVehicle(kind, lane.axis, lane.roadCoord, lane.dir, sideSign, s, 12.0, -1, forceSub);
      }
    });

    // Staggered busy avenue streams (some on Left lane, some on Right lane — never single-file middle!)
    const jamSpots = [
      { axis: 'x' as const, road: 0, dir: -1 as const, side: -1, ss: [-112, -92, -70, -48, -26, -4, 18, 40, 62, 84, 108] },
      { axis: 'x' as const, road: 0, dir: 1 as const, side: 1, ss: [-106, -84, -62, -40, -18, 6, 28, 50, 72, 94, 114] },
      { axis: 'z' as const, road: 140, dir: -1 as const, side: 1, ss: [660, 620, 560, 520, 470, 340, 314, 288, 260, 232, 204, 174, 144, 114, 82, 50, -52, -78, -104, -196, -226, -320, -395, -455] },
      { axis: 'z' as const, road: 140, dir: 1 as const, side: -1, ss: [-650, -580, -510, -405, -355, -205, -176, -120, -40, -12, 18, 44, 70, 98, 155, 185, 296, 326, 445, 476, 540] },
      { axis: 'z' as const, road: -140, dir: 1 as const, side: -1, ss: [-640, -550, -450, -310, -195, -164, -102, -72, -32, 54, 84, 116, 175, 205, 310, 348, 382, 460] },
      { axis: 'z' as const, road: -140, dir: -1 as const, side: 1, ss: [620, 550, 440, 340, 202, 172, 110, 78, 48, 18, -98, -128, -220, -320, -430] },
      { axis: 'x' as const, road: 260, dir: 1 as const, side: 1, ss: [-104, -78, -52, -26, 2, 28, 54, 82, 108] },
      { axis: 'x' as const, road: -260, dir: -1 as const, side: -1, ss: [-108, -82, -56, -28, 0, 26, 52, 78, 106] },
      { axis: 'x' as const, road: 490, dir: -1 as const, side: -1, ss: [-100, -72, -44, -16, 12, 40, 68, 96] },
      { axis: 'x' as const, road: -625, dir: 1 as const, side: 1, ss: [-98, -70, -42, -14, 14, 42, 70, 98] },
    ];
    jamSpots.forEach((j, jIdx) => {
      j.ss.forEach((s, i) => {
        const m = (i + jIdx) % 7;
        const kind: TrafficAgent['kind'] =
          m === 0 ? 'police' : m === 1 ? 'bus' : m === 2 ? 'truck' : m === 4 ? 'bike' : 'car';
        const forceSub: 'left' | 'right' =
          kind === 'bus' || kind === 'truck' ? 'right' : i % 2 === 0 ? 'left' : 'right';
        addVehicle(kind, j.axis, j.road, j.dir, j.side, s, 11.5, -1, forceSub);
      });
    });

    // 2. Massive extra +500 vehicles distributed evenly across Left & Right lanes!
    let extraAdded = 0;
    const targetExtra = 500;
    for (let pass = 0; pass < 3 && extraAdded < targetExtra; pass++) {
      const stepSpacing = pass === 0 ? 20 : pass === 1 ? 13 : 9.5;
      const minDist = pass === 0 ? 11.0 : 8.8;
      for (let lIdx = 0; lIdx < lanes.length && extraAdded < targetExtra; lIdx++) {
        const lane = lanes[lIdx];
        const sideSign = Math.sign(lane.laneCenterOffset);
        const extent = lane.axis === 'z' ? ROAD_EXTENT_Z - 30 : ROAD_EXTENT_X - 24;
        for (let s = -extent + pass * 6; s <= extent && extraAdded < targetExtra; s += stepSpacing) {
          // Keep intersections lightly passable so cross-traffic flows cleanly
          const crossLines = lane.axis === 'z' ? ROAD_Z_LINES : ROAD_X_LINES;
          if (crossLines.some((c) => Math.abs(s - c) < 10.5)) continue;
          const r = (lIdx * 5 + Math.abs(Math.round(s)) + pass) % 14;
          const kind: TrafficAgent['kind'] =
            r === 0 ? 'police' : r === 1 || r === 8 ? 'bus' : r === 2 || r === 9 ? 'truck' : r === 4 || r === 10 ? 'taxi' : r === 3 || r === 6 || r === 11 ? 'bike' : 'car';
          const forceSub: 'left' | 'right' =
            kind === 'bus' || kind === 'truck'
              ? 'right'
              : (Math.round(s / stepSpacing) + pass + lIdx) % 2 === 0
              ? 'left'
              : 'right';
          if (addVehicle(kind, lane.axis, lane.roadCoord, lane.dir, sideSign, s, minDist, -1, forceSub)) {
            extraAdded++;
          }
        }
      }
    }

    // 3. Buses, Lorries/Trucks (Right lane) & Yellow Taxis (Left lane) cruising across ALL 4 elevated Flyovers!
    const flyoverLanes = getFlyoverLanes();
    const flyPattern: Array<'bus' | 'truck' | 'taxi'> = ['bus', 'taxi', 'truck', 'taxi', 'bus', 'taxi'];
    const perFlyLane = density === 'heavy' ? 10 : 8;
    const flySpan = 520; // -260 .. +260 across bridge & ramps
    flyoverLanes.forEach((fl, fIdx) => {
      const sideSign = Math.sign(fl.laneCenterOffset);
      for (let k = 0; k < perFlyLane; k++) {
        const s = -256 + ((k * (flySpan / perFlyLane) + fIdx * 23) % flySpan);
        const kind = flyPattern[(k + fIdx) % flyPattern.length];
        const forceSub: 'left' | 'right' = kind === 'taxi' ? 'left' : 'right';
        addVehicle(kind, 'x', fl.roadCoord, fl.dir, sideSign, s, 14.0, fl.flyoverIndex, forceSub);
      }
    });
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || !gl.fenceSync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 6);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 6);
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimeMs) / 1000;
    this.lastTimeMs = now;
    const dt = Math.min(0.05, Math.max(0.001, rawDt));

    if (this.screen !== 'paused') {
      this.simTimeSec += dt;
      this.updateDayNightCycle(dt);
      this.updateTrafficSignals();
      this.updateRailway(dt);
      this.updatePoliceCheckpoints();
      this.updateStandAmbulances();
      this.updateDispatchAmbulances(dt);
      this.updateObjectiveBeacons();
    }

    if (this.screen === 'playing') {
      this.updatePlayerPhysics(dt);
      this.updateTrafficAI(dt);
      this.checkCollisions();
      this.checkRedLightViolation(dt);
      this.updateMissionProgress(dt);
      this.updateAlertTimers(dt);
      this.updateCrashSparks(dt);
      this.syncAmbulanceVisuals(dt);
      const isThrottlingAudio =
        this.engineOn &&
        (this.controls.throttle ||
          Boolean(this.controls.drivePedal && this.speedMs >= -1.6) ||
          Boolean(this.controls.reversePedal && this.speedMs <= 1.6));
      this.sound.updateEngine(Math.abs(this.speedMs) / 27, isThrottlingAudio, dt);
      this.sound.updateSiren(dt);
    } else if (this.screen === 'menu' || this.screen === 'levels' || this.screen === 'settings') {
      // Gentle living city background behind menu screens
      this.updateTrafficAI(dt);
      this.syncAmbulanceVisuals(dt);
    } else if (this.screen === 'garage') {
      // Keep showroom alive and gently rotate camera when user isn't dragging
      if (this.garageAutoSpinPause > 0) {
        this.garageAutoSpinPause -= dt;
      } else {
        this.garageOrbitAngle += dt * 0.28;
      }
      this.sirenFlashTimer += dt;
      this.updateSirenLights(true, dt);
    }

    this.updateCamera(dt);
    this.sunLight.position.set(this.playerX + 55, 100, this.playerZ + 45);
    this.sunLight.target.position.set(this.playerX, 0, this.playerZ);

    this.renderer.render(this.scene, this.camera);

    // Throttled HUD updates (~20Hz) keep React blazing fast on phones
    if (this.screen === 'playing') {
      this.hudAccumSec += dt;
      if (this.hudAccumSec >= 0.05) {
        this.hudAccumSec = 0;
        this.pushHudSnapshot();
      }
    }

    this.scheduleNextFrame();
  };

  private updateDayNightCycle(dt: number): void {
    let targetNight = 0;
    if (this.timeOfDayMode === 'day') {
      targetNight = 0;
    } else if (this.timeOfDayMode === 'night') {
      targetNight = 1;
    } else {
      // Smooth natural day -> dusk -> night -> dawn cycle (~100s) starting in bright daytime
      this.dayCycleSec += dt;
      const p = (this.dayCycleSec % 100) / 100;
      if (p < 0.22) {
        targetNight = 0;
      } else if (p < 0.38) {
        targetNight = (p - 0.22) / 0.16;
      } else if (p < 0.76) {
        targetNight = 1;
      } else if (p < 0.92) {
        targetNight = 1 - (p - 0.76) / 0.16;
      } else {
        targetNight = 0;
      }
    }

    this.nightFactor = THREE.MathUtils.damp(this.nightFactor, targetNight, 1.8, dt);
    const nf = this.nightFactor;
    const dusk = Math.pow(Math.sin(nf * Math.PI), 1.35) * 0.62;

    // Atmosphere & lights: vibrant blue day -> golden sunset -> rich starlit night
    _tmpSkyCol.lerpColors(_skyDayCol, _skyNightCol, nf).lerp(_skyDuskCol, dusk);
    (this.scene.background as THREE.Color).copy(_tmpSkyCol);

    const fog = this.scene.fog as THREE.FogExp2;
    _tmpSkyCol.lerpColors(_fogDayCol, _fogNightCol, nf).lerp(_fogDuskCol, dusk * 0.85);
    fog.color.copy(_tmpSkyCol);
    fog.density = THREE.MathUtils.lerp(0.00086, 0.00205, nf);

    this.skyDomeMat.color.lerpColors(_domeDayCol, _domeNightCol, nf).lerp(_domeDuskCol, dusk * 0.72);
    this.starMat.opacity = Math.max(0, (nf - 0.55) / 0.45) * 0.88;

    // Balanced PMREM bounce so day surfaces stay rich and night stays genuinely dark
    this.scene.environmentIntensity = THREE.MathUtils.lerp(0.45, 0.14, nf);

    this.hemiLight.color.lerpColors(_hemiDayCol, _hemiNightCol, nf);
    this.hemiLight.intensity = THREE.MathUtils.lerp(0.56, 0.16, nf);

    this.sunLight.color.lerpColors(_sunDayCol, _sunNightCol, nf).lerp(_sunDuskCol, dusk);
    this.sunLight.intensity = THREE.MathUtils.lerp(2.45, 0.15, nf);
    this.fillLight.intensity = THREE.MathUtils.lerp(0.44, 0.12, nf);
    this.renderer.toneMappingExposure = THREE.MathUtils.lerp(0.95, 1.08, nf);

    // Streetlights: bright LED bulb, soft bulb halo (no triangle!), and warm glowing asphalt pool
    const nr = this.world.nightRig;
    nr.streetLampMat.emissiveIntensity = THREE.MathUtils.lerp(0.2, 4.8, nf);
    nr.streetConeMat.opacity = THREE.MathUtils.lerp(0.0, 0.65, nf);
    nr.streetPoolMat.opacity = THREE.MathUtils.lerp(0.0, 0.88, nf);
    for (let i = 0; i < nr.windowMats.length; i++) {
      nr.windowMats[i].emissiveIntensity = THREE.MathUtils.lerp(0.0, 1.15, nf);
    }

    // Ambulance headlights: soft feathered ground pool + lens halo + real SpotLight & near fill
    const hlFactor = this.headlightsManual === null ? nf : this.headlightsManual ? 1.0 : 0.0;
    this.ambulance.headlightMat.emissiveIntensity = THREE.MathUtils.lerp(0.25, 5.2, hlFactor);
    const beamMat = this.ambulance.headlightBeams.userData.beamMat as THREE.MeshBasicMaterial | undefined;
    const bulbGlowMat = this.ambulance.headlightBeams.userData.bulbGlowMat as THREE.MeshBasicMaterial | undefined;
    const headSpot = this.ambulance.headlightBeams.userData.headSpot as THREE.SpotLight | undefined;
    const headFill = this.ambulance.headlightBeams.userData.headFill as THREE.PointLight | undefined;
    if (beamMat) beamMat.opacity = THREE.MathUtils.lerp(0.0, 0.56, hlFactor);
    if (bulbGlowMat) bulbGlowMat.opacity = THREE.MathUtils.lerp(0.0, 0.72, hlFactor);
    if (headSpot) headSpot.intensity = THREE.MathUtils.lerp(0.0, 18.0, hlFactor);
    if (headFill) headFill.intensity = THREE.MathUtils.lerp(0.0, 5.5, hlFactor);
    this.ambulance.headlightBeams.visible = hlFactor > 0.05;

    // Update shared traffic lighting materials ONCE per frame instead of per vehicle!
    const tMats = getSharedTrafficMaterials();
    tMats.headMat.emissiveIntensity = 0.8 + nf * 3.8;
    tMats.tailNormalMat.emissiveIntensity = 0.5 + nf * 1.9;
    tMats.tailBrakeMat.emissiveIntensity = 4.0 + nf * 2.0;
    tMats.headPoolMat.opacity = THREE.MathUtils.lerp(0.0, 0.44, nf);
  }

  private updateTrafficSignals(): void {
    for (const node of INTERSECTIONS) {
      const rigs = this.world.signalMap.get(node.id);
      if (!rigs) continue;
      const states = getSignalStates(node, this.simTimeSec);
      this.applySignalRigs(rigs.nsRigs, states.nsState);
      this.applySignalRigs(rigs.ewRigs, states.ewState);
    }
  }

  private applySignalRigs(rigs: SignalLightRig[], state: 'green' | 'yellow' | 'red'): void {
    const isStop = state === 'red';
    const isYellow = state === 'yellow';
    const isGreen = state === 'green';
    // Unmistakable deep tone-unmapped train-style signals: ONLY the active aspect lights up!
    const rHex = isStop ? 0xff0a0a : 0x2a0404;
    const yHex = isYellow ? 0xffaa00 : 0x291c02;
    const gHex = isGreen ? 0x00d948 : 0x032610;
    for (let i = 0; i < rigs.length; i++) {
      const rig = rigs[i];
      rig.redMat.color.setHex(rHex);
      rig.yellowMat.color.setHex(yHex);
      rig.greenMat.color.setHex(gHex);
      if (rig.stopHalo) rig.stopHalo.visible = isStop;
      if (rig.stopHaloOuter) rig.stopHaloOuter.visible = isStop;
      if (rig.yellowHalo) rig.yellowHalo.visible = isYellow;
      if (rig.greenHalo) rig.greenHalo.visible = isGreen;
    }
  }

  private updateRailway(dt: number): void {
    const rig = this.world.railRig;
    // Advance express passenger train West -> East
    this.trainX += 24 * dt;
    if (this.trainX > 440) {
      this.trainX = -440;
    }
    rig.trainGroup.position.x = this.trainX;

    // Train spans [trainX - 48, trainX + 48] along X
    const trainHead = this.trainX + 48;
    const trainTail = this.trainX - 48;

    let shouldClose = false;
    let nearestCrossingDist = Infinity;
    for (let i = 0; i < RAIL_CROSSINGS.length; i++) {
      const c = RAIL_CROSSINGS[i];
      if (trainHead >= c.x - 105 && trainTail <= c.x + 28) {
        shouldClose = true;
      }
      const d = Math.hypot(this.playerX - c.x, this.playerZ - c.z);
      if (d < nearestCrossingDist) nearestCrossingDist = d;
    }

    this.railGatesClosed = shouldClose;
    this.railGateAngle = THREE.MathUtils.damp(this.railGateAngle, shouldClose ? 1.0 : 0.0, 2.8, dt);

    // Alternating deep crimson flashing lamps when crossing is active
    this.railFlashTimer += dt * 4.5;
    const flashLeft = Math.sin(this.railFlashTimer * Math.PI) > 0;

    for (let i = 0; i < rig.gates.length; i++) {
      const g = rig.gates[i];
      // Local +Y boom swings smoothly down across the highway lanes (+PI/2 from post perspective)
      g.armPivot.rotation.z = this.railGateAngle * (Math.PI / 2);
      if (shouldClose || this.railGateAngle > 0.15) {
        g.lightL.color.setHex(flashLeft ? 0xff0a0a : 0x260404);
        g.lightR.color.setHex(flashLeft ? 0x260404 : 0xff0a0a);
      } else {
        g.lightL.color.setHex(0x260404);
        g.lightR.color.setHex(0x260404);
      }
    }

    // Play classic metallic crossing bell when player is close to an active gate
    if (shouldClose && this.screen === 'playing' && nearestCrossingDist < 95) {
      this.railBellTimer -= dt;
      if (this.railBellTimer <= 0) {
        this.railBellTimer = 0.55;
        const vol = Math.max(0.18, 1.0 - nearestCrossingDist / 95);
        this.sound.playRailBell(vol);
      }
    } else {
      this.railBellTimer = 0;
    }

    // Warm passenger coach windows illuminate smoothly at night
    rig.trainWindowMat.emissiveIntensity = THREE.MathUtils.lerp(0.0, 1.25, this.nightFactor);
  }

  private updatePoliceCheckpoints(): void {
    const pr = this.world.policeRig;
    const flash = Math.sin(this.simTimeSec * 12.0) > 0;
    const redHex = flash ? 0xff0022 : 0x2b0308;
    const blueHex = flash ? 0x03132b : 0x0077ff;
    // Shared police lightbar materials animate ALL parked & moving police cruisers in 2 calls!
    const tMats = getSharedTrafficMaterials();
    tMats.policeRedMat.color.setHex(redHex);
    tMats.policeBlueMat.color.setHex(blueHex);
    for (let i = 0; i < pr.officerArms.length; i++) {
      pr.officerArms[i].rotation.z = -1.6 + Math.sin(this.simTimeSec * 5.2 + i * 1.1) * 0.55;
    }
  }

  private updateStandAmbulances(): void {
    const sar = this.world.standAmbulanceRig;
    const pulseA = 0.5 + 0.5 * Math.sin(this.simTimeSec * 14.0);
    const pulseB = 1.0 - pulseA;
    sar.redMatA.color.setHex(pulseA > 0.42 ? 0xff001a : 0x8f000e);
    sar.redMatB.color.setHex(pulseB > 0.42 ? 0xff001a : 0x8f000e);
    sar.haloMatA.opacity = 0.38 + pulseA * 0.6;
    sar.haloMatB.opacity = 0.38 + pulseB * 0.6;
    const scaleA = 0.88 + pulseA * 0.36;
    const scaleB = 0.88 + pulseB * 0.36;
    for (let i = 0; i < sar.halosA.length; i++) {
      sar.halosA[i].scale.setScalar(scaleA);
    }
    for (let i = 0; i < sar.halosB.length; i++) {
      sar.halosB[i].scale.setScalar(scaleB);
    }
  }

  private spawnDispatchAmbulances(patientX: number, patientZ: number): void {
    while (this.dispatchAmbulances.length > 0) {
      const old = this.dispatchAmbulances.pop()!;
      this.scene.remove(old.mesh);
      old.mesh.traverse((obj) => {
        if ((obj as THREE.Mesh).isMesh) {
          (obj as THREE.Mesh).geometry.dispose();
        }
      });
    }

    const slots = [TAXI_STAND.ambulanceSlots[0], TAXI_STAND.ambulanceSlots[1]];
    slots.forEach((slot, idx) => {
      const rig = createAmbulanceByType(
        'ambulance_4w',
        idx === 0 ? '#b91c1c' : '#ffffff',
        idx === 0 ? '#ffffff' : '#b91c1c',
        this.textures.contactShadow
      );
      rig.group.position.set(slot.x, 0, slot.z);
      rig.group.rotation.y = slot.yaw;
      rig.sirenLightRed.intensity = 2.5;
      rig.sirenLightBlue.intensity = 2.0;
      this.scene.add(rig.group);

      const wheels: Array<{ mesh: THREE.Object3D; radius: number }> = rig.wheelsSpin.map((w) => ({
        mesh: w,
        radius: 0.42,
      }));

      const agent: DispatchAmbulanceAgent = {
        mesh: rig.group,
        x: slot.x,
        z: slot.z,
        yaw: slot.yaw,
        speed: 0,
        targetX: patientX,
        targetZ: patientZ,
        state: 'exiting_stand',
        wheels,
      };
      this.dispatchAmbulances.push(agent);
    });
  }

  private updateDispatchAmbulances(dt: number): void {
    if (!this.activeLevel) return;
    const targetX = this.activeLevel.patientPos.x;
    const targetZ = this.activeLevel.patientPos.z;

    for (let i = 0; i < this.dispatchAmbulances.length; i++) {
      const agent = this.dispatchAmbulances[i];
      agent.targetX = targetX;
      agent.targetZ = targetZ;

      if (agent.state === 'arrived') {
        agent.speed = 0;
        continue;
      }

      let desX = targetX;
      let desZ = targetZ;
      if (agent.state === 'exiting_stand') {
        desX = 140;
        desZ = Math.min(agent.z - 20, 390);
        if (agent.z <= 404) {
          agent.state = 'driving';
        }
      } else if (agent.state === 'driving') {
        const dist = Math.hypot(targetX - agent.x, targetZ - agent.z);
        if (dist < 8.5) {
          agent.state = 'arrived';
          agent.speed = 0;
          continue;
        }
      }

      const dx = desX - agent.x;
      const dz = desZ - agent.z;
      const targetYaw = Math.atan2(-dx, -dz);
      agent.yaw = THREE.MathUtils.lerp(agent.yaw, targetYaw, 3.5 * dt);

      const targetSpeed = (agent.state as string) === 'arrived' ? 0 : 15.0;
      agent.speed = THREE.MathUtils.damp(agent.speed, targetSpeed, 3.0, dt);

      const fwdX = -Math.sin(agent.yaw);
      const fwdZ = -Math.cos(agent.yaw);
      agent.x += fwdX * agent.speed * dt;
      agent.z += fwdZ * agent.speed * dt;
      agent.mesh.position.set(agent.x, 0, agent.z);
      agent.mesh.rotation.y = agent.yaw;

      const wheelRotDelta = (agent.speed * dt) / 0.42;
      for (let w = 0; w < agent.wheels.length; w++) {
        agent.wheels[w].mesh.rotation.x += wheelRotDelta;
      }
    }
  }

  private updateObjectiveBeacons(): void {
    const pulse = 0.5 + 0.5 * Math.sin(this.simTimeSec * 4.2);
    if (this.world.patientMarker.group.visible) {
      this.world.patientMarker.ringMesh.scale.setScalar(0.92 + pulse * 0.14);
      (this.world.patientMarker.beaconMesh.material as THREE.MeshBasicMaterial).opacity = 0.14 + pulse * 0.14;
      // Helper waves enthusiastically
      this.world.patientMarker.armL.rotation.z = 0.25 + Math.sin(this.simTimeSec * 6.5) * 0.35;
      this.world.patientMarker.armR.rotation.z = -0.25 - Math.sin(this.simTimeSec * 6.5 + 0.6) * 0.35;
    }
    if (this.world.hospitalMarker.ringMesh.visible) {
      this.world.hospitalMarker.ringMesh.scale.setScalar(0.94 + pulse * 0.12);
      (this.world.hospitalMarker.beaconMesh.material as THREE.MeshBasicMaterial).opacity = 0.15 + pulse * 0.15;
    }
    for (let i = 0; i < this.world.fuelZoneRings.length; i++) {
      const ring = this.world.fuelZoneRings[i];
      ring.scale.setScalar(0.94 + pulse * 0.1);
      (ring.material as THREE.MeshBasicMaterial).opacity = 0.5 + pulse * 0.35;
    }
    this.world.standZoneRing.scale.setScalar(0.95 + pulse * 0.09);
    (this.world.standZoneRing.material as THREE.MeshBasicMaterial).opacity = 0.48 + pulse * 0.32;
  }

  private updatePlayerPhysics(dt: number): void {
    // Steering input combines buttons or touch steering wheel
    let steerInput = 0;
    if (this.controls.steerLeft) steerInput -= 1;
    if (this.controls.steerRight) steerInput += 1;
    if (Math.abs(this.controls.steerWheelValue) > 0.02) {
      steerInput = this.controls.steerWheelValue;
    }
    steerInput = Math.max(-1, Math.min(1, steerInput * this.steeringSensitivity));

    const targetWheelAngle = steerInput === 0 ? 0 : -steerInput * 0.52; // always snap straight when right/left keys are released
    this.steerAngle = THREE.MathUtils.damp(this.steerAngle, targetWheelAngle, 14.0, dt);

    // Responsive, fast Acceleration scaled by the active ambulance's performance class (+35% speed & response boost)
    const spec = getVehicleSpec(this.activeVehicleId);
    const maxForwardMs = spec.maxForwardMs * 1.35;
    const maxReverseMs = 14.5; // ~52 km/h
    const safeShiftMs = 1.6; // ~6 km/h threshold before reverse/drive auto-engages
    const absSpeed = Math.abs(this.speedMs);
    const speedRatio = Math.min(1, absSpeed / maxForwardMs);
    const accelRate = THREE.MathUtils.lerp(11.8, 6.2, speedRatio) * spec.accelMult * 1.35;
    const brakeRate = THREE.MathUtils.lerp(7.5, 16.2, Math.min(1, absSpeed / 14.0));
    const dragRate = 1.45;

    // Resolve directional pedal intent so REV/GAS brake down first before shifting gears
    let effectiveThrottle = this.controls.throttle;
    let effectiveBrake = this.controls.brake;
    if (this.controls.reversePedal) {
      if (this.speedMs > safeShiftMs) {
        effectiveThrottle = false;
        effectiveBrake = true;
      } else {
        this.gear = 'R';
        effectiveThrottle = true;
      }
    } else if (this.controls.drivePedal) {
      if (this.speedMs < -safeShiftMs) {
        effectiveThrottle = false;
        effectiveBrake = true;
      } else {
        this.gear = 'D';
        effectiveThrottle = true;
      }
    }

    if (effectiveThrottle && !this.engineOn) {
      this.enginePromptTimer += dt;
      if (this.enginePromptTimer > 0.45) {
        this.enginePromptTimer = 0;
        if (this.fuelPct <= 0.1) {
          this.showAlert('Out of diesel! Refuel at a petrol pump.', 'danger', 1.8);
        } else {
          this.showAlert('Tap START to start engine!', 'warn', 1.6);
        }
      }
    }

    // Diesel fuel consumption while engine is running
    if (this.engineOn && this.fuelPct > 0) {
      const activeThrottle = effectiveThrottle && !effectiveBrake;
      const rawBurn = activeThrottle
        ? 0.26 + 0.85 + 0.34 * speedRatio
        : 0.26 + 0.32 * speedRatio;
      const burnRate = rawBurn * this.activeFuelBurnMult;
      this.lastFuelBurnRate = THREE.MathUtils.damp(this.lastFuelBurnRate, burnRate, 2.2, dt);
      this.fuelPct = Math.max(0, this.fuelPct - burnRate * dt);
      if (this.fuelPct < 22 && !this.lowFuelWarned) {
        this.lowFuelWarned = true;
        this.showAlert('Low diesel! Head to the nearest petrol pump.', 'warn', 3.0);
      }
      if (this.fuelPct <= 0.01) {
        this.fuelPct = 0;
        this.engineOn = false;
        this.sound.setEngineOn(false);
        this.showAlert('Out of diesel! Engine stopped.', 'danger', 3.4);
      }
    } else if (!this.engineOn) {
      this.lastFuelBurnRate = THREE.MathUtils.damp(this.lastFuelBurnRate, 0.85, 1.5, dt);
    }

    // Check petrol pump proximity & bay containment
    let foundBayName: string | null = null;
    let nearestPump = Infinity;
    for (let i = 0; i < FUEL_STATIONS.length; i++) {
      const fs = FUEL_STATIONS[i];
      const d = Math.hypot(this.playerX - fs.bayX, this.playerZ - fs.bayZ);
      if (d < nearestPump) nearestPump = d;
      if (d <= fs.radius) {
        foundBayName = fs.name;
      }
    }
    this.inFuelStation = foundBayName !== null;
    this.activeFuelStationName = foundBayName;
    this.nearestFuelDistM = Number.isFinite(nearestPump) ? Math.round(nearestPump) : 0;
    this.refuelCostCoins =
      this.fuelPct >= 98 ? 0 : Math.max(5, Math.ceil(((100 - this.fuelPct) / 100) * 40));

    let desiredAccel = 0;
    if (this.engineOn && effectiveThrottle && !effectiveBrake) {
      const dir = this.gear === 'D' ? 1 : -1;
      desiredAccel = dir * accelRate;
      this.currentAccel = THREE.MathUtils.damp(this.currentAccel, desiredAccel, 6.5, dt);
      this.speedMs += this.currentAccel * dt;
    } else if (effectiveBrake) {
      if (absSpeed < 0.18) {
        this.speedMs = 0;
        this.currentAccel = THREE.MathUtils.damp(this.currentAccel, 0, 10.4, dt);
      } else {
        const s = Math.sign(this.speedMs);
        desiredAccel = -s * brakeRate;
        this.currentAccel = THREE.MathUtils.damp(this.currentAccel, desiredAccel, 6.24, dt);
        this.speedMs += this.currentAccel * dt;
        if (Math.sign(this.speedMs) !== s) {
          this.speedMs = 0;
          this.currentAccel = 0;
        }
      }
    } else {
      // Smooth gradual coasting deceleration (+30%)
      this.currentAccel = THREE.MathUtils.damp(this.currentAccel, 0, 5.85, dt);
      if (absSpeed < dragRate * dt) {
        this.speedMs = 0;
      } else {
        this.speedMs -= Math.sign(this.speedMs) * dragRate * dt;
      }
    }
    const accelApplied = this.currentAccel;

    // Clamp speeds
    if (this.gear === 'D') {
      this.speedMs = Math.max(-maxReverseMs * 0.3, Math.min(maxForwardMs, this.speedMs));
    } else {
      this.speedMs = Math.max(-maxReverseMs, Math.min(maxForwardMs * 0.3, this.speedMs));
    }

    // Bicycle-model turning scaled by the active ambulance's handling spec
    const speedFactor = Math.min(1, Math.abs(this.speedMs) / 4.2);
    const turnRate =
      (this.speedMs >= 0 ? 1 : -1) *
      Math.sin(this.steerAngle) *
      2.55 *
      spec.turnMult *
      speedFactor *
      (1 - Math.min(0.32, Math.abs(this.speedMs) / 60));
    this.playerYaw += turnRate * dt;

    // Move along local -Z forward vector
    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);
    this.playerX += fwdX * this.speedMs * dt;
    this.playerZ += fwdZ * this.speedMs * dt;

    // Keep inside rectangular perimeter guardrails
    const padX = WORLD_BOUND_X - 2.6;
    const padZ = WORLD_BOUND_Z - 2.6;
    if (this.playerX < -padX) { this.playerX = -padX; this.speedMs *= 0.4; }
    if (this.playerX > padX) { this.playerX = padX; this.speedMs *= 0.4; }
    if (this.playerZ < -padZ) { this.playerZ = -padZ; this.speedMs *= 0.4; }
    if (this.playerZ > padZ) { this.playerZ = padZ; this.speedMs *= 0.4; }

    // Wheel spin & subtle suspension pitch/roll
    this.wheelSpinAngle -= (this.speedMs / 0.42) * dt;
    const targetPitch = -THREE.MathUtils.clamp(accelApplied * 0.0032, -0.055, 0.055);
    const targetRoll = THREE.MathUtils.clamp(-turnRate * Math.abs(this.speedMs) * 0.0028, -0.075, 0.075);
    this.bodyPitch = THREE.MathUtils.damp(this.bodyPitch, targetPitch, 8, dt);
    this.bodyRoll = THREE.MathUtils.damp(this.bodyRoll, targetRoll, 8, dt);

    // Indicator blink timer & audio tick
    if (this.indicator !== 'off') {
      this.indicatorTimer += dt;
      if (this.indicatorTimer >= 0.42) {
        this.indicatorTimer = 0;
        this.indicatorLit = !this.indicatorLit;
        this.sound.playIndicatorTick(this.indicatorLit);
      }
    }

    // Siren lightbar timer
    if (this.sirenOn) {
      this.sirenFlashTimer += dt * 7.5;
    }

    if (this.crashCooldown > 0) this.crashCooldown -= dt;
    if (this.shakeIntensity > 0) this.shakeIntensity = Math.max(0, this.shakeIntensity - dt * 2.4);
  }

  private syncAmbulanceVisuals(dt: number): void {
    this.ambulance.group.position.set(this.playerX, 0, this.playerZ);
    this.ambulance.group.rotation.y = this.playerYaw;
    this.ambulance.bodyPivot.rotation.x = this.bodyPitch;
    this.ambulance.bodyPivot.rotation.z = this.bodyRoll;

    // Spin wheels & steer front wheels
    for (let i = 0; i < this.ambulance.wheelsSpin.length; i++) {
      this.ambulance.wheelsSpin[i].rotation.x = this.wheelSpinAngle;
    }
    for (let i = 0; i < this.ambulance.frontSteerPivots.length; i++) {
      this.ambulance.frontSteerPivots[i].rotation.y = this.steerAngle;
    }
    // Steering wheel inside cab turns noticeably
    this.ambulance.steeringWheel.rotation.z = this.steerAngle * 3.4;

    // Brake & reverse lights
    const isBrakingNow =
      this.controls.brake ||
      Boolean(this.controls.reversePedal && this.speedMs > 1.6) ||
      Boolean(this.controls.drivePedal && this.speedMs < -1.6);
    this.ambulance.brakeLightMat.emissiveIntensity = isBrakingNow ? 2.6 : 0.35;
    this.ambulance.reverseLightMat.emissiveIntensity = this.gear === 'R' ? 2.2 : 0.0;

    // Left / right indicator lamps
    this.ambulance.leftBlinkMat.emissiveIntensity = this.indicator === 'left' && this.indicatorLit ? 3.2 : 0.0;
    this.ambulance.rightBlinkMat.emissiveIntensity = this.indicator === 'right' && this.indicatorLit ? 3.2 : 0.0;

    // Rear-mounted diegetic LED diesel fuel gauge bar
    const frac = Math.max(0.01, this.fuelPct / 100);
    this.ambulance.fuelBarFill.scale.x = frac;
    this.ambulance.fuelBarFill.position.x = -0.7 * (1 - frac);
    if (this.fuelPct > 50) {
      this.ambulance.fuelBarMat.color.setHex(0x10b981);
    } else if (this.fuelPct >= 20) {
      this.ambulance.fuelBarMat.color.setHex(0xf59e0b);
    } else {
      const blinkRed = Math.sin(this.simTimeSec * 10) > 0;
      this.ambulance.fuelBarMat.color.setHex(blinkRed ? 0xff1111 : 0x450a0a);
    }

    // Siren lights
    this.updateSirenLights(this.sirenOn, dt);
  }

  private updateSirenLights(active: boolean, _dt: number): void {
    // Billboard the aviation red strobe halo cleanly toward the camera from any 360° angle
    this.ambulance.sirenBeaconHaloMesh.lookAt(this.camera.position);

    if (!active) {
      this.ambulance.sirenRedMat.color.setHex(0x520404);
      this.ambulance.sirenBlueMat.color.setHex(0x520404);
      this.ambulance.sirenLightRed.intensity = 0;
      this.ambulance.sirenLightBlue.intensity = 0;
      this.ambulance.sirenSpotPoolMat.opacity = 0;
      this.ambulance.sirenBeaconHaloMat.opacity = 0;
      return;
    }

    // Authentic aviation / flight-style deep crimson double-pulse anti-collision flash!
    const cycle = (this.sirenFlashTimer * 0.42) % 1.0;
    const pulseA = cycle < 0.18 ? 1.0 : 0.0;
    const pulseB = cycle > 0.28 && cycle < 0.46 ? 1.0 : 0.0;
    const strongFlash = Math.max(pulseA, pulseB);
    const sideAlt = cycle < 0.5;

    // Pure deep crimson red (#ff0000) — NEVER washed pink or orange thanks to toneMapped: false!
    this.ambulance.sirenRedMat.color.setHex(strongFlash > 0.5 || sideAlt ? 0xff0000 : 0x4a0000);
    this.ambulance.sirenBlueMat.color.setHex(strongFlash > 0.5 || !sideAlt ? 0xff0000 : 0x4a0000);

    // Huge aviation roof strobe halo visible across the entire highway
    this.ambulance.sirenBeaconHaloMat.opacity = strongFlash > 0.5 ? 0.92 : 0.24;
    const sScale = strongFlash > 0.5 ? 1.15 : 0.72;
    this.ambulance.sirenBeaconHaloMesh.scale.setScalar(sScale);

    // Vivid deep-red spot area projected across the road around & ahead of the ambulance!
    const dayOpacity = strongFlash > 0.5 ? 0.34 : 0.14;
    const nightOpacity = strongFlash > 0.5 ? 0.78 : 0.34;
    this.ambulance.sirenSpotPoolMat.opacity = THREE.MathUtils.lerp(dayOpacity, nightOpacity, this.nightFactor);

    // Real deep-red PointLights illuminating the asphalt, nearby cars, blockers & building walls red!
    const boost = THREE.MathUtils.lerp(18, 42, this.nightFactor);
    this.ambulance.sirenLightRed.intensity = strongFlash > 0.5 ? boost : boost * 0.28;
    this.ambulance.sirenLightBlue.intensity = sideAlt ? boost * 0.25 : boost * 0.65;
  }

  /**
   * Computes safe lateral offset & cautious pass speed around roadside work barricades
   * and police checkpoints on this vehicle's side of the road.
   */
  private computeHazardAvoidance(
    axis: 'x' | 'z',
    roadCoord: number,
    dir: 1 | -1,
    laneOffset: number,
    s: number,
    halfWid: number,
    halfLen: number
  ): { latOffset: number; hardMaxMag: number; capSpeed: number; steeringAround: boolean } {
    const sideSign = laneOffset >= 0 ? 1 : -1;
    const hazards = this.laneHazards.get(`${axis}_${roadCoord}_${sideSign}`);
    if (!hazards) {
      return { latOffset: laneOffset, hardMaxMag: Infinity, capSpeed: Infinity, steeringAround: false };
    }
    const baseMag = Math.abs(laneOffset);
    let bestMag = baseMag;
    let hardMaxMag = Infinity;
    let capSpeed = Infinity;
    let steeringAround = false;
    const medianMin = 0.55 + halfWid; // stay strictly clear of center median / oncoming lane
    const crossLines = axis === 'z' ? ROAD_Z_LINES : ROAD_X_LINES;

    for (let i = 0; i < hazards.length; i++) {
      const h = hazards[i];
      const delta = (h.s - s) * dir; // +ahead, -behind
      const lookAhead = 26 + halfLen;
      const clearBehind = 10 + halfLen + h.halfLen;
      if (delta > -clearBehind && delta < lookAhead + h.halfLen) {
        // Never start swerving BEFORE crossing an intersection signal if the hazard lies on the far side
        let crossesSignal = false;
        const minS = Math.min(s, h.s);
        const maxS = Math.max(s, h.s);
        for (let k = 0; k < crossLines.length; k++) {
          if (crossLines[k] > minS + 4 && crossLines[k] < maxS - 4) {
            crossesSignal = true;
            break;
          }
        }
        if (crossesSignal) continue;

        // Only shift inward if this vehicle's lane actually overlaps the hazard's inner clearance edge
        const clearanceGap = h.kind === 'work' ? 0.42 : 0.35;
        const maxOuter = Math.max(medianMin, h.innerEdge - halfWid - clearanceGap);
        if (baseMag > maxOuter) {
          if (maxOuter < bestMag) bestMag = maxOuter;
          if (h.capSpeed < capSpeed) capSpeed = h.capSpeed;
          steeringAround = true;

          // Hard lateral keep-out zone while physically alongside an obstructing barricade
          const zoneFront = h.halfLen + halfLen + 4.0;
          const zoneBack = h.halfLen + halfLen + 2.0;
          if (delta > -zoneBack && delta < zoneFront) {
            if (maxOuter < hardMaxMag) hardMaxMag = maxOuter;
          }
        }
      }
    }
    return { latOffset: sideSign * bestMag, hardMaxMag, capSpeed, steeringAround };
  }

  private updateTrafficAI(dt: number): void {
    const ambHalfLen = 2.95;
    const cullDistSq = 235 * 235;
    const showHeadPools = this.nightFactor > 0.05;
    const tMats = getSharedTrafficMaterials();
    const sirenOrHorn =
      this.sirenOn ||
      this.overtakeSignalOn ||
      this.controls.hornNormal ||
      this.controls.hornAir;
    // Normal cars NEVER swerve automatically left/right; only gentle curb-side easing if Siren Pull-Aside or PASS is active
    const yieldActive =
      this.screen === 'playing' &&
      (this.overtakeSignalOn || (this.overtakeMode === 'siren_yield' && sirenOrHorn));
    const yieldLookBack = 68;
    const ambFwdX = -Math.sin(this.playerYaw);
    const ambFwdZ = -Math.cos(this.playerYaw);

    // Sort each carriageway bucket along travel direction ONCE per tick,
    // then resolve each vehicle's actual laterally-overlapping leader so Left-lane cars overtake Right-lane buses!
    this.laneBuckets.forEach((bucket) => {
      if (bucket.length > 1) {
        bucket.sort((a, b) => a.s * a.dir - b.s * b.dir);
      }
    });
    const leaderMap = new Map<TrafficAgent, TrafficAgent>();
    this.laneBuckets.forEach((bucket) => {
      const len = bucket.length;
      if (len < 2) return;
      const maxCheck = Math.min(len - 1, 8);
      for (let idx = 0; idx < len; idx++) {
        const me = bucket[idx];
        for (let step = 1; step <= maxCheck; step++) {
          const cand = bucket[(idx + step) % len];
          if (Math.abs(cand.currentLatOffset - me.currentLatOffset) < me.halfWid + cand.halfWid + 0.42) {
            leaderMap.set(me, cand);
            break;
          }
        }
      }
    });

    for (let i = 0; i < this.traffic.length; i++) {
      const v = this.traffic[i];
      if (v.hitCooldown > 0) v.hitCooldown -= dt;

      let targetSpeed = v.baseSpeed;
      let targetLatOffset = v.laneOffset;
      let shouldBrake = false;
      let isYieldingAside = false;
      if (v.hitCooldown > 0.3) {
        targetSpeed = 0;
        shouldBrake = true;
      }

      const vFwdX = -Math.sin(v.baseYaw);
      const vFwdZ = -Math.cos(v.baseYaw);
      const vRightX = Math.cos(v.baseYaw);
      const vRightZ = -Math.sin(v.baseYaw);

      // 0. Steer ground vehicles around road-work barricades & police checkpoints on the open inner side
      const hazard = v.isFlyover
        ? { latOffset: v.laneOffset, hardMaxMag: Infinity, capSpeed: Infinity, steeringAround: false }
        : this.computeHazardAvoidance(
            v.axis,
            v.roadCoord,
            v.dir,
            v.laneOffset,
            v.s,
            v.halfWid,
            v.halfLen
          );
      targetLatOffset = hazard.latOffset;
      if (hazard.steeringAround && hazard.capSpeed < targetSpeed) {
        targetSpeed = hazard.capSpeed;
        if (v.speed > hazard.capSpeed + 1.2) shouldBrake = true;
      }

      // 0b. Gentle curb-side easing ONLY when player explicitly uses PASS or Siren Pull-Aside (and car is moving freely)
      if (!v.isFlyover && yieldActive && !hazard.steeringAround && v.subLane === 'right' && v.speed > 2.5) {
        const sameCorridor =
          v.axis === 'z'
            ? Math.abs(this.playerX - v.roadCoord) < ROAD_HALF + 1.5
            : Math.abs(this.playerZ - v.roadCoord) < ROAD_HALF + 1.5;
        if (sameCorridor) {
          const ambDx = this.playerX - v.x;
          const ambDz = this.playerZ - v.z;
          const ambAlong = ambDx * vFwdX + ambDz * vFwdZ;
          const playerFwdDot = ambFwdX * vFwdX + ambFwdZ * vFwdZ;
          if (
            playerFwdDot > 0.45 &&
            ambAlong < -1.5 &&
            ambAlong > -yieldLookBack
          ) {
            const sideSign = v.laneOffset >= 0 ? 1 : -1;
            const curbYieldMag = Math.min(PULLOVER_OFFSET, ROAD_HALF - v.halfWid - 0.55);
            targetLatOffset = sideSign * Math.max(Math.abs(targetLatOffset), curbYieldMag);
            if (hazard.hardMaxMag < Math.abs(targetLatOffset)) {
              targetLatOffset = sideSign * hazard.hardMaxMag;
            }
            const yieldCap = v.baseSpeed * 0.72;
            if (yieldCap < targetSpeed) targetSpeed = yieldCap;
            isYieldingAside = true;
          }
        }
      }

      let nearSignalStop = false;

      // 1. Ground vehicles stop at RED / YELLOW signals & railway gates (elevated flyover traffic passes uninterrupted!)
      if (!v.isFlyover) {
        const crossLines = v.axis === 'z' ? ROAD_Z_LINES : ROAD_X_LINES;
        for (let j = 0; j < crossLines.length; j++) {
          const crossCoord = crossLines[j];
          const distToCenter = (crossCoord - v.s) * v.dir;
          const stopDist = ROAD_HALF + v.halfLen + 1.4;
          if (distToCenter > ROAD_HALF + 0.6 && distToCenter < stopDist + 26) {
            const ix = v.axis === 'x' ? crossCoord : v.roadCoord;
            const iz = v.axis === 'z' ? crossCoord : v.roadCoord;
            const node = this.intersectionMap.get(`${ix}_${iz}`);
            if (node) {
              const st = getSignalStates(node, this.simTimeSec);
              const myState = v.axis === 'z' ? st.nsState : st.ewState;
              if (myState !== 'green') {
                nearSignalStop = true;
                if (distToCenter <= stopDist) {
                  shouldBrake = true;
                  targetSpeed = 0;
                } else {
                  const approachRatio = (distToCenter - stopDist) / 22;
                  const cap = Math.max(1.1, approachRatio * v.baseSpeed);
                  if (cap < targetSpeed) {
                    targetSpeed = cap;
                    shouldBrake = approachRatio < 0.5;
                  }
                }
              }
            }
          }
        }

        // 1b. Stop closely at closed railway level crossing gates
        if (v.axis === 'z' && this.railGateAngle > 0.25) {
          const distToRail = (RAIL_TRACK_Z - v.s) * v.dir;
          const stopRailDist = v.halfLen + 5.2;
          if (distToRail > 4.0 && distToRail < stopRailDist + 16) {
            nearSignalStop = true;
            if (distToRail <= stopRailDist) {
              shouldBrake = true;
              targetSpeed = 0;
            } else {
              const railRatio = (distToRail - stopRailDist) / 16;
              const cap = Math.max(1.1, railRatio * v.baseSpeed);
              if (cap < targetSpeed) {
                targetSpeed = cap;
                shouldBrake = railRatio < 0.5;
              }
            }
          }
        }
      }

      // 2. Solid bumper-to-bumper spacing (~0.9m gap) + physical push-back against laterally overlapping leader
      const wrapLim = v.isFlyover ? 272 : (v.axis === 'z' ? ROAD_EXTENT_Z : ROAD_EXTENT_X) - 6;
      const wrapSpan = wrapLim * 2;
      const o = leaderMap.get(v);
      if (o) {
        let ahead = (o.s - v.s) * v.dir;
        if (ahead < -wrapLim) ahead += wrapSpan;
        if (ahead < 0) ahead += wrapSpan;
        const minGap = v.halfLen + o.halfLen + 0.9;
        const contactGap = v.halfLen + o.halfLen + 0.35;
        if (ahead > 0 && ahead < contactGap) {
          // Physical bumper separation so vehicles NEVER ghost through each other
          const pushBack = contactGap - ahead;
          v.s -= v.dir * pushBack;
          if (v.speed > 2.8 && v.hitCooldown <= 0) {
            v.hitCooldown = 0.65;
            const dPlayerSq = (v.x - this.playerX) ** 2 + (v.z - this.playerZ) ** 2;
            if (dPlayerSq < 160 * 160) {
              this.spawnCrashSparks((v.x + o.x) * 0.5, (v.z + o.z) * 0.5);
            }
          }
          v.speed = Math.min(v.speed, o.speed) * 0.2;
          targetSpeed = 0;
          shouldBrake = true;
        } else if (ahead > 0 && ahead < minGap + 22) {
          if (ahead <= minGap) {
            targetSpeed = 0;
            shouldBrake = true;
          } else if (o.isBraking || o.speed < 0.8) {
            // Creep smoothly all the way up close behind a stopped or braking vehicle
            const closeRatio = (ahead - minGap) / 22;
            const creepSpeed = Math.min(v.baseSpeed, Math.max(0.85, closeRatio * 10.5));
            if (creepSpeed < targetSpeed) {
              targetSpeed = creepSpeed;
              shouldBrake = closeRatio < 0.45;
            }
          } else {
            const desired = Math.min(targetSpeed, o.speed * 0.92 + 0.5);
            if (desired < targetSpeed) {
              targetSpeed = desired;
              shouldBrake = true;
            }
          }
        }
      }

      // 3. Ground vehicles stop ONLY if player ambulance physically occupies their sub-lane directly ahead
      if (!v.isFlyover) {
        const ambDx = this.playerX - v.x;
        const ambDz = this.playerZ - v.z;
        const ambAlong = ambDx * vFwdX + ambDz * vFwdZ;
        const ambLat = Math.abs(ambDx * vRightX + ambDz * vRightZ);
        const minAmbGap = v.halfLen + ambHalfLen + 1.1;
        if (ambAlong > -1.0 && ambAlong < minAmbGap + 22 && ambLat < v.halfWid + 1.25) {
          if (ambAlong <= minAmbGap) {
            targetSpeed = 0;
            shouldBrake = true;
          } else {
            const ambRatio = (ambAlong - minAmbGap) / 22;
            const cap = Math.max(0.9, ambRatio * v.baseSpeed);
            if (cap < targetSpeed) {
              targetSpeed = cap;
              shouldBrake = ambRatio < 0.45;
            }
          }
        }
      }

      if (targetSpeed <= 0.1 && v.speed > 0.35) shouldBrake = true;
      v.isBraking = shouldBrake || targetSpeed <= 0.1;

      const dampRate = v.isBraking ? 11.0 : 4.8;
      v.speed = THREE.MathUtils.damp(v.speed, targetSpeed, dampRate, dt);
      if (targetSpeed <= 0.05 && v.speed < 0.35) {
        v.speed = 0;
      }

      const prevLat = v.currentLatOffset;
      // Keep cars steady in their lane when slowing/stopped at signals or moving very slowly
      const effectiveLatTarget =
        nearSignalStop || (v.speed < 2.2 && !hazard.steeringAround)
          ? v.currentLatOffset
          : targetLatOffset;
      const latDamp = hazard.steeringAround ? 4.2 : isYieldingAside ? 2.2 : 2.6;
      v.currentLatOffset = THREE.MathUtils.damp(v.currentLatOffset, effectiveLatTarget, latDamp, dt);
      // Hard physical keep-out clamp: mathematically impossible to clip any obstructing barricade
      if (hazard.hardMaxMag < Infinity) {
        const sign = v.laneOffset >= 0 ? 1 : -1;
        if (Math.abs(v.currentLatOffset) > hazard.hardMaxMag) {
          v.currentLatOffset = sign * hazard.hardMaxMag;
        }
      }

      v.s += v.dir * v.speed * dt;
      if (v.s > wrapLim) v.s = -wrapLim;
      if (v.s < -wrapLim) v.s = wrapLim;

      v.x = v.axis === 'x' ? v.s : v.roadCoord + v.currentLatOffset;
      v.z = v.axis === 'z' ? v.s : v.roadCoord + v.currentLatOffset;

      // Update flyover deck elevation & approach ramp pitch smoothly
      if (v.isFlyover) {
        const elev = getFlyoverElevation(v.s, v.flyoverIndex);
        v.y = elev.y;
        const targetPitch =
          elev.slopeAngle > 0
            ? v.s * v.dir < -178
              ? elev.slopeAngle
              : -elev.slopeAngle
            : 0;
        v.pitch = THREE.MathUtils.damp(v.pitch, targetPitch, 9.0, dt);
      }

      // Subtle smooth yaw alignment ONLY when actively moving & steering cleanly around a barricade
      const dLat = v.currentLatOffset - prevLat;
      const latVel = dt > 0.001 ? dLat / dt : 0;
      const targetSteerYaw =
        v.speed > 2.2 && Math.abs(dLat) > 0.002 && !nearSignalStop
          ? Math.max(-0.12, Math.min(0.12, Math.atan2(latVel * (v.axis === 'z' ? v.dir : -v.dir), Math.max(v.speed, 4.5))))
          : 0;
      v.yaw = THREE.MathUtils.damp(v.yaw, v.baseYaw + targetSteerYaw, 6.0, dt);

      // Distance culling: skip rendering & visual swaps for vehicles beyond fog horizon
      const dSq = (v.x - this.playerX) * (v.x - this.playerX) + (v.z - this.playerZ) * (v.z - this.playerZ);
      const isVisible = dSq < cullDistSq;
      v.mesh.visible = isVisible;
      if (!isVisible) continue;

      v.mesh.position.set(v.x, v.y, v.z);
      v.mesh.rotation.y = v.yaw;
      if (v.isFlyover) {
        v.mesh.rotation.x = v.pitch;
      }

      // Spin all wheels proportionally to forward rolling speed and wheel radius
      if (v.speed > 0.05) {
        for (let w = 0; w < v.wheels.length; w++) {
          const wr = v.wheels[w];
          wr.mesh.rotation.x -= (v.speed / wr.radius) * dt;
        }
      }

      // Swap brake light material ONLY when braking state actually changes!
      const brakeLit = v.isBraking || v.speed < 0.3;
      if (v.tailMesh && brakeLit !== v.wasBrakingMat) {
        v.wasBrakingMat = brakeLit;
        v.tailMesh.material = brakeLit ? tMats.tailBrakeMat : tMats.tailNormalMat;
      }
      if (v.headPoolMesh && v.headPoolMesh.visible !== showHeadPools) {
        v.headPoolMesh.visible = showHeadPools;
      }
    }
  }

  private spawnCrashSparks(x: number, z: number): void {
    for (let i = 0; i < this.crashSparks.length; i++) {
      const sp = this.crashSparks[i];
      const ang = (i / this.crashSparks.length) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 4.5 + Math.random() * 7.5;
      sp.mesh.position.set(x, 1.0 + Math.random() * 0.6, z);
      sp.mesh.scale.setScalar(0.8 + Math.random() * 0.7);
      sp.mesh.visible = true;
      sp.vx = Math.cos(ang) * spd;
      sp.vy = 2.5 + Math.random() * 4.5;
      sp.vz = Math.sin(ang) * spd;
      sp.life = 0.35 + Math.random() * 0.16;
    }
  }

  private updateCrashSparks(dt: number): void {
    for (let i = 0; i < this.crashSparks.length; i++) {
      const sp = this.crashSparks[i];
      if (sp.life <= 0) continue;
      sp.life -= dt;
      if (sp.life <= 0) {
        sp.mesh.visible = false;
        continue;
      }
      sp.vy -= 14.0 * dt;
      sp.mesh.position.x += sp.vx * dt;
      sp.mesh.position.y = Math.max(0.1, sp.mesh.position.y + sp.vy * dt);
      sp.mesh.position.z += sp.vz * dt;
      sp.mesh.rotation.x += dt * 10;
      sp.mesh.rotation.y += dt * 8;
      sp.mesh.scale.setScalar(Math.max(0.1, sp.life * 2.4));
    }
  }

  private checkCollisions(): void {
    const ambHalfWid = 1.08;
    const ambHalfLen = 2.75;
    const ambR = 1.55; // fast circular push-out radius for static AABBs

    const ambVx = -Math.sin(this.playerYaw) * this.speedMs;
    const ambVz = -Math.cos(this.playerYaw) * this.speedMs;

    // 1. Buildings AABB push-out
    for (let i = 0; i < BUILDING_COLLIDERS.length; i++) {
      const b = BUILDING_COLLIDERS[i];
      const closestX = THREE.MathUtils.clamp(this.playerX, b.minX, b.maxX);
      const closestZ = THREE.MathUtils.clamp(this.playerZ, b.minZ, b.maxZ);
      const dx = this.playerX - closestX;
      const dz = this.playerZ - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < ambR * ambR) {
        const dist = Math.sqrt(distSq) || 0.01;
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = ambR - dist;
        this.playerX += nx * overlap;
        this.playerZ += nz * overlap;
        const impactSpeed = Math.abs(this.speedMs);
        if (impactSpeed > 0.6) {
          this.spawnCrashSparks(closestX, closestZ);
          this.registerCrash(impactSpeed / 14);
        }
        this.speedMs *= -0.25;
      }
    }

    // 2. Road blocks & side barricades AABB push-out
    for (let i = 0; i < BARRICADE_COLLIDERS.length; i++) {
      const b = BARRICADE_COLLIDERS[i];
      const closestX = THREE.MathUtils.clamp(this.playerX, b.minX, b.maxX);
      const closestZ = THREE.MathUtils.clamp(this.playerZ, b.minZ, b.maxZ);
      const dx = this.playerX - closestX;
      const dz = this.playerZ - closestZ;
      const distSq = dx * dx + dz * dz;
      if (distSq < ambR * ambR) {
        const dist = Math.sqrt(distSq) || 0.01;
        const nx = dx / dist;
        const nz = dz / dist;
        const overlap = ambR - dist;
        this.playerX += nx * overlap;
        this.playerZ += nz * overlap;
        const impactSpeed = Math.abs(this.speedMs);
        if (impactSpeed > 0.7) {
          this.spawnCrashSparks(closestX, closestZ);
          this.registerCrash(impactSpeed / 16);
        }
        this.speedMs *= 0.35;
      }
    }

    // 2b. Closed railway boom gates & moving express passenger train collision
    if (this.railGateAngle > 0.55) {
      for (let i = 0; i < RAIL_CROSSINGS.length; i++) {
        const c = RAIL_CROSSINGS[i];
        if (Math.abs(this.playerX - c.x) < 9.2) {
          const gateZs = [RAIL_TRACK_Z + 5.2, RAIL_TRACK_Z - 5.2];
          for (let g = 0; g < gateZs.length; g++) {
            const gz = gateZs[g];
            const dz = this.playerZ - gz;
            if (Math.abs(dz) < ambR + 0.55) {
              const pushSign = dz >= 0 ? 1 : -1;
              this.playerZ = gz + pushSign * (ambR + 0.55);
              if (Math.abs(this.speedMs) > 0.9) {
                this.spawnCrashSparks(this.playerX, gz);
                this.registerCrash(0.85, false);
              }
              this.speedMs = 0;
              this.currentAccel = 0;
            }
          }
        }
      }
    }

    // Express train AABB [trainX - 48, trainX + 48] x [RAIL_TRACK_Z - 1.9, RAIL_TRACK_Z + 1.9]
    const trMinX = this.trainX - 48;
    const trMaxX = this.trainX + 48;
    const trMinZ = RAIL_TRACK_Z - 1.9;
    const trMaxZ = RAIL_TRACK_Z + 1.9;
    const tCloseX = THREE.MathUtils.clamp(this.playerX, trMinX, trMaxX);
    const tCloseZ = THREE.MathUtils.clamp(this.playerZ, trMinZ, trMaxZ);
    const tDx = this.playerX - tCloseX;
    const tDz = this.playerZ - tCloseZ;
    const tDistSq = tDx * tDx + tDz * tDz;
    if (tDistSq < ambR * ambR) {
      const dist = Math.sqrt(tDistSq) || 0.01;
      const nx = tDx / dist;
      const nz = tDz / dist;
      const overlap = ambR - dist + 0.25;
      this.playerX += nx * overlap;
      this.playerZ += nz * overlap;
      this.spawnCrashSparks(tCloseX, tCloseZ);
      this.registerCrash(1.0, true);
      this.speedMs = -this.speedMs * 0.25;
    }

    // 3. Exact 2D OBB crossing/touch collision against nearby ground-level traffic vehicles
    for (let i = 0; i < this.traffic.length; i++) {
      const v = this.traffic[i];
      if (v.y > 2.8) continue; // elevated on a flyover deck high above ground road
      const cdx = this.playerX - v.x;
      const cdz = this.playerZ - v.z;
      if (cdx * cdx + cdz * cdz > 196) continue; // fast broad-phase skip (>14m away)
      const hit = testOBBOverlap(
        this.playerX,
        this.playerZ,
        this.playerYaw,
        ambHalfWid,
        ambHalfLen,
        v.x,
        v.z,
        v.yaw,
        v.halfWid,
        v.halfLen
      );

      if (hit.hit) {
        // Separate along exact MTV (if MTV is perpendicular to traffic lane axis, push ambulance out completely)
        const parallelProj = v.axis === 'x' ? Math.abs(hit.nx) : Math.abs(hit.nz);
        const sepAmb = parallelProj > 0.25 ? hit.overlap * 0.65 + 0.05 : hit.overlap + 0.06;
        const sepTraf = parallelProj > 0.25 ? hit.overlap * 0.45 + 0.05 : 0;
        this.playerX += hit.nx * sepAmb;
        this.playerZ += hit.nz * sepAmb;

        if (sepTraf > 0) {
          if (v.axis === 'x') {
            v.s -= hit.nx * sepTraf * v.dir;
          } else {
            v.s -= hit.nz * sepTraf * v.dir;
          }
          v.x = v.axis === 'x' ? v.s : v.roadCoord + v.currentLatOffset;
          v.z = v.axis === 'z' ? v.s : v.roadCoord + v.currentLatOffset;
          v.mesh.position.set(v.x, 0, v.z);
        }

        // Compute how strongly the AMBULANCE drove into the traffic vehicle (normal points B -> A)
        const tVx = -Math.sin(v.yaw) * v.speed;
        const tVz = -Math.cos(v.yaw) * v.speed;
        const relSpeed = Math.hypot(ambVx - tVx, ambVz - tVz);
        const closingPlayer = ambVx * -hit.nx + ambVz * -hit.nz;

        // Traffic vehicle always brakes safely instead of ramming the ambulance
        v.speed = 0;
        v.isBraking = true;

        // Trigger instant Game Over on ANY active touch/crossing into another vehicle!
        // A stopped ambulance (speed <= 0.4 m/s) stays protected from unfair bumps.
        if (closingPlayer > 0.45 && Math.abs(this.speedMs) > 0.45 && v.hitCooldown <= 0) {
          v.hitCooldown = 1.5;
          this.spawnCrashSparks(hit.contactX, hit.contactZ);
          const intensity = Math.max(0.4, Math.min(1.2, relSpeed / 14));
          this.registerCrash(intensity, true);
          this.speedMs *= 0.15;
        } else {
          this.speedMs *= 0.6;
        }
      }
    }
  }

  private registerCrash(intensity: number, isTrafficHit = false): void {
    if (this.screen !== 'playing') return;
    if (!isTrafficHit && this.crashCooldown > 0) return;
    if (isTrafficHit && this.crashCooldown > 0.35) return;
    this.crashCooldown = 0.85;
    this.crashes += 1;
    this.patientHealth = Math.max(0, this.patientHealth - 15);
    this.penaltyCoins += 4987;
    this.shakeIntensity = Math.min(1.0, 0.45 + intensity * 0.35);
    this.speedMs *= 0.3;
    this.sound.playCrash(Math.min(1, 0.7 + intensity * 0.3));
    this.showAlert(
      isTrafficHit ? 'Accident! -4,987 Coins deducted!' : 'Crash! -4,987 Coins deducted!',
      'warn',
      2.5
    );
  }

  private checkRedLightViolation(dt: number): void {
    // Tick cooldowns
    this.redLightCooldownMap.forEach((val, key) => {
      if (val - dt <= 0) this.redLightCooldownMap.delete(key);
      else this.redLightCooldownMap.set(key, val - dt);
    });

    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);
    const moving = Math.abs(this.speedMs) > 2.5;

    for (let i = 0; i < INTERSECTIONS.length; i++) {
      const node = INTERSECTIONS[i];
      const inBox =
        Math.abs(this.playerX - node.x) < ROAD_HALF - 0.6 &&
        Math.abs(this.playerZ - node.z) < ROAD_HALF - 0.6;
      const wasInBox = this.lastIntersectionZoneMap.get(node.id) ?? false;
      this.lastIntersectionZoneMap.set(node.id, inBox);

      if (inBox && !wasInBox && moving && !this.redLightCooldownMap.has(node.id)) {
        const states = getSignalStates(node, this.simTimeSec);
        const travelingNS = Math.abs(fwdZ) >= Math.abs(fwdX);
        const signalState = travelingNS ? states.nsState : states.ewState;
        if (signalState === 'red') {
          this.redLightCooldownMap.set(node.id, 6.0);
          this.redLightsRun += 1;
          const fineCoins = Math.round(35 * this.activePenaltyMult);
          const hpDrop = Math.round(8 * this.activePenaltyMult);
          this.penaltyCoins += fineCoins;
          this.patientHealth = Math.max(0, this.patientHealth - hpDrop);
          this.sound.playRedLightPenalty();
          this.showAlert(`Red signal jumped! -${fineCoins} coins · -${hpDrop}% health`, 'danger', 2.5);
        }
      }
    }
  }

  private updateMissionProgress(dt: number): void {
    if (!this.activeLevel) return;

    this.missionElapsedSec += dt;
    this.timeRemainingSec = Math.max(0, this.timeRemainingSec - dt);

    // Check failure conditions
    if (this.timeRemainingSec <= 0) {
      this.finishMission(false, 'time_up');
      return;
    }
    if (this.patientHealth <= 0) {
      this.finishMission(false, 'patient_lost');
      return;
    }

    const speedKmh = Math.abs(this.speedMs) * 3.6;

    if (this.phase === 'to_patient' || this.phase === 'picking_up') {
      const dist = Math.hypot(
        this.playerX - this.activeLevel.patientPos.x,
        this.playerZ - this.activeLevel.patientPos.z
      );
      if (dist < 6.4) {
        if (speedKmh < 4.5) {
          this.phase = 'picking_up';
          this.zoneProgress = Math.min(1, this.zoneProgress + dt / 1.15);
          if (this.zoneProgress >= 1) {
            this.phase = 'to_hospital';
            this.zoneProgress = 0;
            this.world.patientMarker.group.visible = false;
            this.world.hospitalMarker.ringMesh.visible = true;
            this.world.hospitalMarker.beaconMesh.visible = true;
            this.sound.playPickupChime();
            this.showAlert('Patient onboard! Reach City Hospital fast for bonus points!', 'good', 3.6);
          }
        } else {
          this.phase = 'to_patient';
          this.zoneProgress = Math.max(0, this.zoneProgress - dt * 0.5);
        }
      } else {
        this.phase = 'to_patient';
        this.zoneProgress = 0;
      }
    } else if (this.phase === 'to_hospital' || this.phase === 'dropping_off') {
      const dist = Math.hypot(
        this.playerX - this.activeLevel.hospitalDropPos.x,
        this.playerZ - this.activeLevel.hospitalDropPos.z
      );
      if (dist < 7.6) {
        if (speedKmh < 4.5) {
          this.phase = 'dropping_off';
          this.zoneProgress = Math.min(1, this.zoneProgress + dt / 1.0);
          if (this.zoneProgress >= 1) {
            this.finishMission(true);
          }
        } else {
          this.phase = 'to_hospital';
          this.zoneProgress = Math.max(0, this.zoneProgress - dt * 0.5);
        }
      } else {
        this.phase = 'to_hospital';
        this.zoneProgress = 0;
      }
    }
  }

  private finishMission(success: boolean, failReason?: 'time_up' | 'patient_lost' | 'accident'): void {
    if (!this.activeLevel) return;
    const lvl = this.activeLevel;

    this.sound.silenceLoops();
    this.controls.throttle = false;
    this.controls.brake = false;
    this.controls.drivePedal = false;
    this.controls.reversePedal = false;

    const timeRatio = Math.max(0, Math.min(1, this.timeRemainingSec / lvl.timeLimitSec));
    const speedBonus = success ? Math.round(timeRatio * 5000) : 0;
    const speedTier = success
      ? timeRatio >= 0.6
        ? 'Super Fast!'
        : timeRatio >= 0.35
        ? 'Fast Delivery'
        : 'On Time'
      : undefined;
    const safeBonus = success && this.crashes === 0 && this.redLightsRun === 0 ? 500 : success ? Math.max(0, 300 - this.crashes * 50 - this.redLightsRun * 50) : 0;
    const rawTotal = lvl.baseReward + 50000 + speedBonus + safeBonus - this.penaltyCoins;
    const totalCoinsEarned = success ? Math.max(50000, rawTotal) : 0;

    const result: MissionResult = {
      levelId: lvl.id,
      stage: lvl.stage,
      level: lvl.level,
      title: lvl.title,
      success,
      failReason,
      timeTakenSec: Math.round(this.missionElapsedSec * 10) / 10,
      timeLimitSec: lvl.timeLimitSec,
      patientHealth: Math.round(this.patientHealth),
      crashes: this.crashes,
      redLightsRun: this.redLightsRun,
      baseReward: success ? lvl.baseReward : 0,
      speedBonus,
      speedTier,
      safeBonus,
      penalties: this.penaltyCoins,
      totalCoinsEarned,
      isNewBest: false,
    };

    if (success) {
      this.screen = 'complete';
      this.sound.playMissionComplete();
      this.callbacks.onMissionComplete(result);
    } else {
      this.screen = 'failed';
      this.sound.playMissionFailed();
      this.callbacks.onMissionFailed(result);
    }
  }

  private updateAlertTimers(dt: number): void {
    if (this.alertTimer > 0) {
      this.alertTimer -= dt;
      if (this.alertTimer <= 0) {
        this.alertText = null;
        this.alertTone = null;
      }
    }
  }

  private updateCamera(dt: number): void {
    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);

    if (this.screen === 'playing' && this.autoRotate360) {
      this.orbitYaw += dt * 0.58;
    }

    // Always keep exterior windshield visible outside driver view; hide it in driver view for zero occlusion
    const fgGroup = this.ambulance.group.userData.frontGlassGroup as THREE.Group | undefined;
    if (fgGroup) {
      fgGroup.visible = !(this.screen === 'playing' && this.cameraMode === 'driver');
    }

    if (this.screen === 'menu' || this.screen === 'levels' || this.screen === 'settings') {
      const a = this.simTimeSec * 0.18 + 0.5 + this.menuOrbitOffset;
      const dist = 14.5 * this.orbitDistScale;
      const horiz = Math.cos(this.menuPitch) * dist;
      _camTargetPos.set(
        this.playerX + Math.sin(a) * horiz,
        1.8 + Math.sin(this.menuPitch) * dist,
        this.playerZ + Math.cos(a) * horiz
      );
      _camLookAt.set(this.playerX, 1.75, this.playerZ - 1.0);
    } else if (this.screen === 'garage') {
      const dist = 8.6 * this.orbitDistScale;
      const horiz = Math.cos(this.garagePitch) * dist;
      _camTargetPos.set(
        this.playerX + Math.sin(this.garageOrbitAngle) * horiz,
        1.5 + Math.sin(this.garagePitch) * dist,
        this.playerZ + Math.cos(this.garageOrbitAngle) * horiz
      );
      _camLookAt.set(this.playerX, 1.45, this.playerZ);
    } else if (this.cameraMode === 'behind') {
      const baseDist = (10.8 + Math.min(2.8, Math.abs(this.speedMs) * 0.12)) * this.orbitDistScale;
      const totalYaw = this.playerYaw + this.orbitYaw;
      const horizDist = Math.cos(this.orbitPitch) * baseDist;
      const height = 1.65 + Math.sin(this.orbitPitch) * baseDist;
      _camTargetPos.set(
        this.playerX + Math.sin(totalYaw) * horizDist,
        height,
        this.playerZ + Math.cos(totalYaw) * horizDist
      );
      // Slight forward look lead only when looking roughly straight ahead
      const aheadWeight = Math.max(0, Math.cos(this.orbitYaw));
      _camLookAt.set(
        this.playerX + fwdX * 5.2 * aheadWeight,
        1.85,
        this.playerZ + fwdZ * 5.2 * aheadWeight
      );
      const desiredFov = 58 + Math.min(10, Math.abs(this.speedMs) * 0.42);
      if (Math.abs(this.camera.fov - desiredFov) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, desiredFov, 6, dt);
        this.camera.updateProjectionMatrix();
      }
    } else if (this.cameraMode === 'driver') {
      // Positioned cleanly ahead of the cab windshield overlooking the hood & wipers (ZERO blocking!)
      const eyeX = this.playerX + fwdX * 1.98;
      const eyeY = 2.08;
      const eyeZ = this.playerZ + fwdZ * 1.98;
      _camTargetPos.set(eyeX, eyeY, eyeZ);

      const lookYaw = this.playerYaw + this.orbitYaw;
      const lookDist = 24;
      const lx = -Math.sin(lookYaw) * Math.cos(this.driverLookPitch);
      const ly = Math.sin(this.driverLookPitch);
      const lz = -Math.cos(lookYaw) * Math.cos(this.driverLookPitch);
      _camLookAt.set(eyeX + lx * lookDist, eyeY + ly * lookDist - 0.5, eyeZ + lz * lookDist);
      if (Math.abs(this.camera.fov - 68) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 68, 8, dt);
        this.camera.updateProjectionMatrix();
      }
    } else {
      // Top tactical view with full 360° rotation & tilt
      const baseDist = 42 * this.orbitDistScale;
      const totalYaw = this.playerYaw + this.orbitYaw;
      const pitch = THREE.MathUtils.clamp(this.orbitPitch, 0.35, 1.48);
      const horizDist = Math.cos(pitch) * baseDist;
      const height = 1.6 + Math.sin(pitch) * baseDist;
      _camTargetPos.set(
        this.playerX + Math.sin(totalYaw) * horizDist,
        height,
        this.playerZ + Math.cos(totalYaw) * horizDist
      );
      _camLookAt.set(this.playerX, 0.8, this.playerZ);
      if (Math.abs(this.camera.fov - 56) > 0.05) {
        this.camera.fov = THREE.MathUtils.damp(this.camera.fov, 56, 8, dt);
        this.camera.updateProjectionMatrix();
      }
    }

    if (!this.camInitialized || this.cameraMode === 'driver') {
      this.camera.position.copy(_camTargetPos);
      _curLookAt.copy(_camLookAt);
      this.camInitialized = true;
    } else {
      const k = this.screen === 'garage' ? 10 : 8.5;
      this.camera.position.x = THREE.MathUtils.damp(this.camera.position.x, _camTargetPos.x, k, dt);
      this.camera.position.y = THREE.MathUtils.damp(this.camera.position.y, _camTargetPos.y, k, dt);
      this.camera.position.z = THREE.MathUtils.damp(this.camera.position.z, _camTargetPos.z, k, dt);
      _curLookAt.x = THREE.MathUtils.damp(_curLookAt.x, _camLookAt.x, 12, dt);
      _curLookAt.y = THREE.MathUtils.damp(_curLookAt.y, _camLookAt.y, 12, dt);
      _curLookAt.z = THREE.MathUtils.damp(_curLookAt.z, _camLookAt.z, 12, dt);
    }

    if (this.shakeIntensity > 0) {
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity * 0.65;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity * 0.45;
    }

    this.camera.lookAt(_curLookAt);
  }

  private pushHudSnapshot(): void {
    const target =
      this.activeLevel && (this.phase === 'to_patient' || this.phase === 'picking_up')
        ? this.activeLevel.patientPos
        : this.activeLevel
        ? this.activeLevel.hospitalDropPos
        : { x: 158, z: -340 };

    const dx = target.x - this.playerX;
    const dz = target.z - this.playerZ;
    const dist = Math.hypot(dx, dz);

    // Angle from ambulance forward (-sin(yaw), -cos(yaw)) to target
    const worldAngleToTarget = Math.atan2(-dx, -dz);
    const relRad = normalizeAngleDiff(worldAngleToTarget - this.playerYaw);
    // Invert sign so positive = clockwise (right arrow on screen)
    const targetBearingDeg = -THREE.MathUtils.radToDeg(relRad);

    // Nearest traffic signal state facing player
    let nearestSignalState: 'green' | 'yellow' | 'red' | null = null;
    let nearestDist = 28;
    const fwdX = -Math.sin(this.playerYaw);
    const fwdZ = -Math.cos(this.playerYaw);
    const travelingNS = Math.abs(fwdZ) >= Math.abs(fwdX);

    this.hudSignalDots.length = 0;
    for (let i = 0; i < INTERSECTIONS.length; i++) {
      const node = INTERSECTIONS[i];
      const st = getSignalStates(node, this.simTimeSec);
      this.hudSignalDots.push({ x: node.x, z: node.z, nsState: st.nsState, ewState: st.ewState });
      const nd = Math.hypot(node.x - this.playerX, node.z - this.playerZ);
      const aheadDot = (node.x - this.playerX) * fwdX + (node.z - this.playerZ) * fwdZ;
      if (aheadDot > 4 && nd < nearestDist) {
        nearestDist = nd;
        nearestSignalState = travelingNS ? st.nsState : st.ewState;
      }
    }

    this.hudTrafficDots.length = 0;
    const minimapCullSq = 390 * 390;
    for (let i = 0; i < this.traffic.length; i++) {
      const v = this.traffic[i];
      const dx = v.x - this.playerX;
      const dz = v.z - this.playerZ;
      if (dx * dx + dz * dz > minimapCullSq && v.kind !== 'hydra' && v.kind !== 'farana') continue;
      this.hudTrafficDots.push({ x: v.x, z: v.z, yaw: v.yaw, kind: v.kind });
    }

    const inTargetZone =
      (this.phase === 'to_patient' || this.phase === 'picking_up') ? dist < 6.4 : dist < 7.6;
    const speedKmh = Math.round(Math.abs(this.speedMs) * 3.6);

    let promptText: string | null = null;
    if (!this.engineOn) {
      promptText = 'Start engine to drive';
    } else if (inTargetZone && speedKmh >= 4) {
      promptText = this.phase === 'to_patient' ? 'Brake to stop & pick up patient' : 'Brake to stop at hospital bay';
    } else if (this.phase === 'picking_up') {
      promptText = 'Loading patient...';
    } else if (this.phase === 'dropping_off') {
      promptText = 'Handing over patient...';
    }

    this.callbacks.onHudUpdate({
      speedKmh,
      engineOn: this.engineOn,
      gear: this.gear,
      sirenOn: this.sirenOn,
      overtakeSignalOn: this.overtakeSignalOn,
      headlightsOn: this.headlightsManual !== null ? this.headlightsManual : this.nightFactor > 0.25,
      indicator: this.indicator,
      indicatorBlinkLit: this.indicatorLit,
      cameraMode: this.cameraMode,
      phase: this.phase,
      timeRemainingSec: this.timeRemainingSec,
      patientHealth: Math.round(this.patientHealth),
      coinsEarnedRun: Math.max(0, (this.activeLevel?.baseReward ?? 0) - this.penaltyCoins),
      crashes: this.crashes,
      redLightsRun: this.redLightsRun,
      distanceToTargetM: Math.round(dist),
      targetBearingDeg,
      zoneProgress: this.zoneProgress,
      inTargetZone,
      promptText,
      alertText: this.alertText,
      alertTone: this.alertTone,
      playerX: this.playerX,
      playerZ: this.playerZ,
      playerYaw: this.playerYaw,
      targetX: target.x,
      targetZ: target.z,
      traffic: this.hudTrafficDots,
      signals: this.hudSignalDots,
      nearestSignalState,
      cameraRotated: Math.abs(this.orbitYaw) > 0.06 || Math.abs(this.orbitDistScale - 1) > 0.08,
      autoRotate360: this.autoRotate360,
      timeOfDayMode: this.timeOfDayMode,
      isNight: this.nightFactor > 0.45,
      trainX: this.trainX,
      railGatesClosed: this.railGatesClosed,
      fuelPct: this.fuelPct,
      fuelTimeLeftSec: Math.round(this.fuelPct / Math.max(0.55, this.lastFuelBurnRate)),
      inFuelStation: this.inFuelStation,
      fuelStationName: this.activeFuelStationName,
      refuelCostCoins: this.refuelCostCoins,
      nearestFuelDistM: this.nearestFuelDistM,
      levelNumber: this.activeLevel?.level ?? 1,
    });
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    const canvas = this.renderer.domElement;
    canvas.removeEventListener('webglcontextlost', this.handleContextLost);
    canvas.removeEventListener('pointerdown', this.handleCanvasPointerDown);
    canvas.removeEventListener('pointermove', this.handleCanvasPointerMove);
    canvas.removeEventListener('pointerup', this.handleCanvasPointerUp);
    canvas.removeEventListener('pointercancel', this.handleCanvasPointerUp);
    canvas.removeEventListener('wheel', this.handleCanvasWheel);
    this.sound.dispose();
    this.textures.dispose();
    const disposedGeos = new Set<THREE.BufferGeometry>();
    const disposedMats = new Set<THREE.Material>();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        if (mesh.geometry && !disposedGeos.has(mesh.geometry)) {
          disposedGeos.add(mesh.geometry);
          mesh.geometry.dispose();
        }
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => {
            if (!disposedMats.has(m)) {
              disposedMats.add(m);
              m.dispose();
            }
          });
        } else if (mesh.material && !disposedMats.has(mesh.material)) {
          disposedMats.add(mesh.material);
          mesh.material.dispose();
        }
      }
    });
    clearTrafficPrototypeCache();
    this.renderer.dispose();
  }
}

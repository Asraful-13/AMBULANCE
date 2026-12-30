export type ScreenId =
  | 'menu'
  | 'levels'
  | 'garage'
  | 'settings'
  | 'playing'
  | 'paused'
  | 'complete'
  | 'failed';

export type MissionPhase = 'to_patient' | 'picking_up' | 'to_hospital' | 'dropping_off';

export type GearMode = 'D' | 'R';

export type CameraMode = 'behind' | 'driver' | 'top';

export type SteeringMode = 'buttons' | 'wheel' | 'tilt';

export type IndicatorState = 'off' | 'left' | 'right';

export type TrafficOvertakeMode = 'steady_lanes' | 'siren_yield';

export type VehicleId =
  | 'ambulance_4w'
  | 'ambulance_suv'
  | 'ambulance_box'
  | 'ambulance_pickup'
  | 'ambulance_6x6'
  | 'ambulance_aero'
  | 'ambulance_10w'
  | 'ambulance_vip';

export type StageNumber = 1 | 2 | 3;

export interface AmbulanceColorOption {
  id: string;
  name: string;
  hex: string;
  accentHex: string;
}

export const AMBULANCE_COLORS: AmbulanceColorOption[] = [
  { id: 'rescue_white', name: 'Rescue White', hex: '#e2e8f0', accentHex: '#b91c1c' },
  { id: 'crimson_red', name: 'Crimson Red', hex: '#b91c1c', accentHex: '#f8fafc' },
  { id: 'safety_yellow', name: 'Safety Yellow', hex: '#eab308', accentHex: '#090d16' },
  { id: 'triage_orange', name: 'Rescue Orange', hex: '#c2410c', accentHex: '#f8fafc' },
  { id: 'metro_blue', name: 'Metro Blue', hex: '#1d4ed8', accentHex: '#f8fafc' },
  { id: 'emerald_ems', name: 'Medic Green', hex: '#047857', accentHex: '#f8fafc' },
  { id: 'slate_silver', name: 'Silver Alloy', hex: '#64748b', accentHex: '#b91c1c' },
  { id: 'navy_unit', name: 'Night Navy', hex: '#172554', accentHex: '#facc15' },
  { id: 'teal_coastal', name: 'Coastal Teal', hex: '#0f766e', accentHex: '#f8fafc' },
  { id: 'burgundy_vip', name: 'Deep Maroon', hex: '#6b0f1a', accentHex: '#facc15' },
];

export interface VehicleCatalogItem {
  id: VehicleId;
  order: number;
  name: string;
  stage: StageNumber;
  subtitle: string;
  designSummary: string;
  price: number;
  wheelsLabel: string;
  speedStat: number;
  handlingStat: number;
  durabilityStat: number;
  maxForwardMs: number;
  accelMult: number;
  turnMult: number;
  availableNow: boolean;
}

export const VEHICLE_CATALOG: VehicleCatalogItem[] = [
  {
    id: 'ambulance_4w',
    order: 1,
    name: 'City Sprinter',
    stage: 1,
    subtitle: 'Level 1 Starter Ambulance',
    designSummary: 'High-roof Sprinter EMS van',
    price: 0,
    wheelsLabel: '4×4 Van',
    speedStat: 82,
    handlingStat: 90,
    durabilityStat: 65,
    maxForwardMs: 35.0,
    accelMult: 1.0,
    turnMult: 1.0,
    availableNow: true,
  },
  {
    id: 'ambulance_suv',
    order: 2,
    name: 'Rapid Interceptor SUV',
    stage: 1,
    subtitle: 'Fast First-Responder SUV',
    designSummary: 'Sport responder SUV with bull-bar',
    price: 450,
    wheelsLabel: 'AWD SUV',
    speedStat: 90,
    handlingStat: 95,
    durabilityStat: 72,
    maxForwardMs: 38.5,
    accelMult: 1.14,
    turnMult: 1.1,
    availableNow: true,
  },
  {
    id: 'ambulance_box',
    order: 3,
    name: 'Modular Type-I Box',
    stage: 1,
    subtitle: 'Heavy ICU Box Ambulance',
    designSummary: 'Pickup cab with square ICU cabin',
    price: 900,
    wheelsLabel: '4×4 Box',
    speedStat: 84,
    handlingStat: 80,
    durabilityStat: 88,
    maxForwardMs: 36.2,
    accelMult: 1.04,
    turnMult: 0.94,
    availableNow: true,
  },
  {
    id: 'ambulance_pickup',
    order: 4,
    name: 'Outback 4×4 Rescue',
    stage: 2,
    subtitle: 'Lifted All-Terrain Rescue',
    designSummary: 'Lifted 4×4 truck with canopy rig',
    price: 1400,
    wheelsLabel: 'Lifted 4×4',
    speedStat: 88,
    handlingStat: 85,
    durabilityStat: 90,
    maxForwardMs: 37.8,
    accelMult: 1.1,
    turnMult: 1.02,
    availableNow: true,
  },
  {
    id: 'ambulance_6x6',
    order: 5,
    name: 'Tactical 6×6 Medic',
    stage: 2,
    subtitle: '6-Wheel Armored Ambulance',
    designSummary: 'Triple-axle armored rescue unit',
    price: 2100,
    wheelsLabel: '6×6 Axle',
    speedStat: 87,
    handlingStat: 78,
    durabilityStat: 96,
    maxForwardMs: 37.2,
    accelMult: 1.08,
    turnMult: 0.92,
    availableNow: true,
  },
  {
    id: 'ambulance_aero',
    order: 6,
    name: 'Turbo Aero Medic',
    stage: 2,
    subtitle: 'High-Speed Wedge Interceptor',
    designSummary: 'Aerodynamic nose & rear aero wing',
    price: 3000,
    wheelsLabel: 'Sport 4×4',
    speedStat: 97,
    handlingStat: 94,
    durabilityStat: 76,
    maxForwardMs: 42.0,
    accelMult: 1.24,
    turnMult: 1.12,
    availableNow: true,
  },
  {
    id: 'ambulance_10w',
    order: 7,
    name: 'Mobile ICU Command',
    stage: 3,
    subtitle: '8-Wheel Heavy Hospital Rig',
    designSummary: 'Cab-over mobile hospital truck',
    price: 4200,
    wheelsLabel: '8-Wheel Rig',
    speedStat: 83,
    handlingStat: 74,
    durabilityStat: 100,
    maxForwardMs: 35.8,
    accelMult: 1.02,
    turnMult: 0.88,
    availableNow: true,
  },
  {
    id: 'ambulance_vip',
    order: 8,
    name: 'Royal Apex Flagship',
    stage: 3,
    subtitle: 'Executive Cardiac Super-Unit',
    designSummary: 'Widebody flagship with triple beacons',
    price: 6000,
    wheelsLabel: 'Apex 4×4',
    speedStat: 100,
    handlingStat: 98,
    durabilityStat: 95,
    maxForwardMs: 44.0,
    accelMult: 1.3,
    turnMult: 1.15,
    availableNow: true,
  },
];

export function getVehicleSpec(id: VehicleId): VehicleCatalogItem {
  return VEHICLE_CATALOG.find((v) => v.id === id) ?? VEHICLE_CATALOG[0];
}

export interface LevelDefinition {
  id: string;
  stage: StageNumber;
  level: number;
  title: string;
  description: string;
  vehicleId: VehicleId;
  timeLimitSec: number;
  baseReward: number;
  trafficDensity: 'light' | 'heavy' | 'aerial';
  startPos: { x: number; z: number; yaw: number };
  patientPos: { x: number; z: number };
  hospitalDropPos: { x: number; z: number };
  availableNow: boolean;
  tierName: string;
  difficultyLabel: string;
  trafficSpeedMult: number;
  fuelBurnMult: number;
  penaltyMult: number;
  recommendedTime: 'auto' | 'day' | 'night';
}

export const TOTAL_LEVELS = 1000;

export interface LevelTierInfo {
  index: number; // 0..9
  start: number;
  end: number;
  name: string;
  difficulty: string;
}

export const LEVEL_TIERS: LevelTierInfo[] = [
  { index: 0, start: 1, end: 100, name: 'Rookie', difficulty: 'Easy' },
  { index: 1, start: 101, end: 200, name: 'City Driver', difficulty: 'Normal' },
  { index: 2, start: 201, end: 300, name: 'Rush Hour', difficulty: 'Moderate' },
  { index: 3, start: 301, end: 400, name: 'Metro Pro', difficulty: 'Challenging' },
  { index: 4, start: 401, end: 500, name: 'Night Shift', difficulty: 'Hard' },
  { index: 5, start: 501, end: 600, name: 'Gridlock', difficulty: 'Very Hard' },
  { index: 6, start: 601, end: 700, name: 'Express EMS', difficulty: 'Intense' },
  { index: 7, start: 701, end: 800, name: 'Code Red', difficulty: 'Extreme' },
  { index: 8, start: 801, end: 900, name: 'Master Medic', difficulty: 'Elite' },
  { index: 9, start: 901, end: 1000, name: 'Legend 101', difficulty: 'Legend' },
];

// 30 verified open roadside pickup spots (zero overlap with buildings, guardrails,
// blockers, police posts, river, rail tracks, fuel pumps, stand, or intersections)
const PICKUP_POOL: Array<{ label: string; x: number; z: number; zone: 'near' | 'mid' | 'far' }> = [
  // Near / Central (~790-1190m round trip)
  { label: 'Central Boulevard', x: -24, z: -12, zone: 'near' },
  { label: 'South Market Rd', x: 32, z: 272, zone: 'near' },
  { label: 'East Mid Plaza', x: 143.8, z: 112, zone: 'near' },
  { label: 'Civic Plaza West', x: -58, z: 12, zone: 'near' },
  { label: 'East Park Cross', x: 52, z: -12, zone: 'near' },
  { label: 'South Avenue Hub', x: -42, z: 248, zone: 'near' },
  { label: 'East Hwy Gate', x: 136.2, z: 322, zone: 'near' },
  { label: 'Central Arcade', x: 86, z: 12, zone: 'near' },
  { label: 'North Link East', x: 42, z: -272, zone: 'near' },
  { label: 'North Link West', x: -40, z: -272, zone: 'near' },
  // Medium (~910-1365m round trip)
  { label: 'West Avenue Run', x: -136.2, z: 120, zone: 'mid' },
  { label: 'West Central Stop', x: -143.8, z: -48, zone: 'mid' },
  { label: 'South Ring Mid', x: -28, z: 498, zone: 'mid' },
  { label: 'East Ring Junction', x: 64, z: 482, zone: 'mid' },
  { label: 'Factory Corridor', x: -136.2, z: -190, zone: 'mid' },
  { label: 'West Crossway', x: -82, z: 272, zone: 'mid' },
  { label: 'North Crossing', x: 84, z: -248, zone: 'mid' },
  { label: 'West Express South', x: -143.8, z: 332, zone: 'mid' },
  { label: 'South Ring West', x: -78, z: 478, zone: 'mid' },
  { label: 'East Blvd South', x: 136.2, z: 54, zone: 'mid' },
  // Far Outer Ring (~1365-1820m round trip)
  { label: 'North Industrial', x: -136.2, z: -380, zone: 'far' },
  { label: 'West River South', x: -143.8, z: -308, zone: 'far' },
  { label: 'South Outer Ring', x: -38, z: 708, zone: 'far' },
  { label: 'East Outer Ring', x: 68, z: 732, zone: 'far' },
  { label: 'Far South West', x: -136.2, z: 582, zone: 'far' },
  { label: 'North Riverfront', x: -42, z: -613, zone: 'far' },
  { label: 'East Riverfront', x: 68, z: -637, zone: 'far' },
  { label: 'Far North West', x: -136.2, z: -575, zone: 'far' },
  { label: 'Upper Ring West', x: -56, z: -728, zone: 'far' },
  { label: 'Upper Ring East', x: 58, z: -752, zone: 'far' },
];

const STAND_START = { x: 153.5, z: 426, yaw: 0 };
const HOSPITAL_DROP = { x: 158, z: -340 };

export const LEVELS: LevelDefinition[] = Array.from({ length: TOTAL_LEVELS }, (_, idx): LevelDefinition => {
  const num = idx + 1;
  const progress = idx / (TOTAL_LEVELS - 1); // 0.000 at L1 -> 1.000 at L1000
  const tierIdx = Math.min(9, Math.floor(idx / 100));
  const tier = LEVEL_TIERS[tierIdx];

  // Gradually shift pickup pool from central spots (L1..20) toward full-city & far ring routes (L500..1000)
  let spot;
  if (num === 1) {
    spot = PICKUP_POOL[0];
  } else if (num <= 25) {
    spot = PICKUP_POOL[(idx * 3) % 10];
  } else if (num <= 120) {
    spot = PICKUP_POOL[(idx * 7) % 20];
  } else if (num <= 450) {
    spot = PICKUP_POOL[(idx * 11) % PICKUP_POOL.length];
  } else {
    // High levels favor medium and far outer-ring dispatches
    const poolSlice = num <= 750 ? PICKUP_POOL.slice(10) : PICKUP_POOL.slice(20);
    spot = poolSlice[(idx * 13) % poolSlice.length];
  }

  // Exact Manhattan road distance (stand -> patient -> hospital) guarantees fair time limits
  const distToPatient = Math.abs(spot.x - STAND_START.x) + Math.abs(spot.z - STAND_START.z);
  const distToHospital = Math.abs(spot.x - HOSPITAL_DROP.x) + Math.abs(spot.z - HOSPITAL_DROP.z);
  const totalRoadDist = distToPatient + distToHospital;

  // Target average driving speed climbs gently from ~8.5 m/s (L1, generous) to ~15.8 m/s (L1000, tight)
  const targetAvgSpeed = 8.4 + progress * 7.4;
  const bufferSec = Math.max(16, Math.round(92 * (1 - progress * 0.82)));
  const rawTime = Math.round(totalRoadDist / targetAvgSpeed + bufferSec);
  const timeLimitSec = num === 1 ? 240 : Math.max(78, Math.min(270, rawTime));

  // Milestone coin spikes every 10, 50, and 100 levels
  const milestoneBonus = num % 100 === 0 ? 500 : num % 50 === 0 ? 220 : num % 10 === 0 ? 80 : 0;
  const baseReward = Math.round(350 + progress * 2150 + milestoneBonus);

  // Night shift mixes in from Level 150+, becomes dominant in Tier 5 (Night Shift) & high tiers
  const recommendedTime: 'auto' | 'day' | 'night' =
    num < 120
      ? 'day'
      : tierIdx === 4
      ? 'night'
      : num % 4 === 0 && num >= 200
      ? 'night'
      : 'auto';

  const shiftLabel = recommendedTime === 'night' ? 'Night ' : '';
  const description = `${shiftLabel}dispatch to ${spot.label} (${Math.round(totalRoadDist)}m route) · ${tier.difficulty} traffic & timer.`;

  return {
    id: num <= 5 ? `s1_l${num}` : `lvl_${num}`,
    stage: 1,
    level: num,
    title: num === 1 ? 'Highway Express' : `${tier.name} · ${spot.label}`,
    description,
    vehicleId: 'ambulance_4w',
    timeLimitSec,
    baseReward,
    trafficDensity: num <= 60 ? 'light' : 'heavy',
    startPos: { ...STAND_START },
    patientPos: { x: spot.x, z: spot.z },
    hospitalDropPos: { ...HOSPITAL_DROP },
    availableNow: true,
    tierName: tier.name,
    difficultyLabel: tier.difficulty,
    trafficSpeedMult: Number((0.90 + progress * 0.58).toFixed(2)),
    fuelBurnMult: Number((1.00 + progress * 0.85).toFixed(2)),
    penaltyMult: Number((1.00 + progress * 1.00).toFixed(2)),
    recommendedTime,
  };
});

export function getLevelByNumber(levelNum: number): LevelDefinition {
  const clamped = Math.max(1, Math.min(TOTAL_LEVELS, Math.floor(levelNum)));
  return LEVELS[clamped - 1];
}

export interface GameSettings {
  steeringMode: SteeringMode;
  steeringScale: number; // 0.7 to 1.5
  fontScale: number; // 0.85 to 1.25
  volume: number; // 0 to 1
  muted: boolean;
  steeringSensitivity: number; // 0.6 to 1.5
  showKeyHints: boolean;
  overtakeMode: TrafficOvertakeMode;
}

export interface SaveData {
  coins: number;
  highestUnlockedLevel: number; // 1..1000
  unlockedLevelIds: string[];
  ownedVehicles: VehicleId[];
  selectedVehicle: VehicleId;
  selectedColorId: string;
  bestTimes: Record<string, number>;
  settings: GameSettings;
}

export interface ControlState {
  throttle: boolean;
  brake: boolean;
  steerLeft: boolean;
  steerRight: boolean;
  steerWheelValue: number; // -1 (left) to +1 (right)
  hornNormal: boolean;
  hornAir: boolean;
  drivePedal?: boolean;
  reversePedal?: boolean;
}

export interface MissionResult {
  levelId: string;
  stage: StageNumber;
  level: number;
  title: string;
  success: boolean;
  failReason?: 'time_up' | 'patient_lost' | 'accident';
  timeTakenSec: number;
  timeLimitSec: number;
  patientHealth: number;
  crashes: number;
  redLightsRun: number;
  baseReward: number;
  speedBonus: number;
  speedTier?: string;
  safeBonus: number;
  penalties: number;
  totalCoinsEarned: number;
  isNewBest: boolean;
}

export interface MinimapTrafficDot {
  x: number;
  z: number;
  yaw: number;
  kind: 'car' | 'bus' | 'truck' | 'bike' | 'police' | 'taxi' | 'hydra' | 'farana';
}

export interface MinimapSignalDot {
  x: number;
  z: number;
  nsState: 'green' | 'yellow' | 'red';
  ewState: 'green' | 'yellow' | 'red';
}

export interface HudSnapshot {
  speedKmh: number;
  engineOn: boolean;
  gear: GearMode;
  sirenOn: boolean;
  overtakeSignalOn: boolean;
  headlightsOn: boolean;
  indicator: IndicatorState;
  indicatorBlinkLit: boolean;
  cameraMode: CameraMode;
  phase: MissionPhase;
  timeRemainingSec: number;
  patientHealth: number;
  coinsEarnedRun: number;
  crashes: number;
  redLightsRun: number;
  distanceToTargetM: number;
  targetBearingDeg: number; // relative angle from vehicle heading (-180..180)
  zoneProgress: number; // 0..1 while stopping in pickup/dropoff zone
  inTargetZone: boolean;
  promptText: string | null;
  alertText: string | null;
  alertTone: 'danger' | 'warn' | 'good' | null;
  playerX: number;
  playerZ: number;
  playerYaw: number;
  targetX: number;
  targetZ: number;
  traffic: MinimapTrafficDot[];
  signals: MinimapSignalDot[];
  nearestSignalState: 'green' | 'yellow' | 'red' | null;
  cameraRotated: boolean;
  autoRotate360: boolean;
  timeOfDayMode: 'auto' | 'day' | 'night';
  isNight: boolean;
  trainX: number;
  railGatesClosed: boolean;
  fuelPct: number;
  fuelTimeLeftSec: number;
  inFuelStation: boolean;
  fuelStationName: string | null;
  refuelCostCoins: number;
  nearestFuelDistM: number;
  levelNumber: number;
}

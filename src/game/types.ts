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

export type VehicleId = 'ambulance_4w' | 'ambulance_10w' | 'air_helicopter';

export type StageNumber = 1 | 2 | 3;

export interface AmbulanceColorOption {
  id: string;
  name: string;
  hex: string;
  accentHex: string;
}

export const AMBULANCE_COLORS: AmbulanceColorOption[] = [
  { id: 'rescue_white', name: 'Rescue White', hex: '#f1f5f9', accentHex: '#dc2626' },
  { id: 'crimson_red', name: 'Crimson Red', hex: '#dc2626', accentHex: '#f8fafc' },
  { id: 'safety_yellow', name: 'Safety Yellow', hex: '#facc15', accentHex: '#0f172a' },
  { id: 'triage_orange', name: 'Rescue Orange', hex: '#ea580c', accentHex: '#f8fafc' },
  { id: 'metro_blue', name: 'Metro Blue', hex: '#2563eb', accentHex: '#f8fafc' },
  { id: 'emerald_ems', name: 'Medic Green', hex: '#059669', accentHex: '#f8fafc' },
  { id: 'slate_silver', name: 'Silver Alloy', hex: '#94a3b8', accentHex: '#dc2626' },
  { id: 'navy_unit', name: 'Night Navy', hex: '#1e3a8a', accentHex: '#facc15' },
  { id: 'teal_coastal', name: 'Coastal Teal', hex: '#0d9488', accentHex: '#f8fafc' },
  { id: 'burgundy_vip', name: 'Deep Maroon', hex: '#7f1d1d', accentHex: '#fde047' },
];

export interface VehicleCatalogItem {
  id: VehicleId;
  name: string;
  stage: StageNumber;
  subtitle: string;
  price: number;
  wheelsLabel: string;
  speedStat: number;
  handlingStat: number;
  durabilityStat: number;
  availableNow: boolean;
}

export const VEHICLE_CATALOG: VehicleCatalogItem[] = [
  {
    id: 'ambulance_4w',
    name: 'City Sprinter',
    stage: 1,
    subtitle: '4-Wheeler Ambulance',
    price: 0,
    wheelsLabel: '4×4 Drive',
    speedStat: 82,
    handlingStat: 90,
    durabilityStat: 65,
    availableNow: true,
  },
  {
    id: 'ambulance_10w',
    name: 'Heavy Rescue Rig',
    stage: 2,
    subtitle: '10-Wheeler Ambulance',
    price: 850,
    wheelsLabel: '10-Wheel Heavy',
    speedStat: 68,
    handlingStat: 56,
    durabilityStat: 96,
    availableNow: false,
  },
  {
    id: 'air_helicopter',
    name: 'Sky Medic Chopper',
    stage: 3,
    subtitle: 'Air Ambulance Helicopter',
    price: 2200,
    wheelsLabel: 'Twin Rotor',
    speedStat: 98,
    handlingStat: 78,
    durabilityStat: 58,
    availableNow: false,
  },
];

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
}

export const LEVELS: LevelDefinition[] = [
  // Stage 1 — 4-wheeler ambulance, light traffic (long highway run, only 2 easy turns!)
  {
    id: 's1_l1',
    stage: 1,
    level: 1,
    title: 'Highway Express',
    description: 'Cruise north on the long East Avenue, pick up the patient, then rush straight to City Hospital.',
    vehicleId: 'ambulance_4w',
    timeLimitSec: 240,
    baseReward: 350,
    trafficDensity: 'light',
    startPos: { x: 153.5, z: 426, yaw: 0 }, // Ambulance 101 & Taxi Stand launch bay (East Highway South)
    patientPos: { x: -24, z: -12 }, // Central Boulevard roadside bay
    hospitalDropPos: { x: 158, z: -340 }, // City Hospital Emergency Bay (East Highway north)
    availableNow: true,
  },
  {
    id: 's1_l2',
    stage: 1,
    level: 2,
    title: 'West Avenue Run',
    description: 'Long straight dispatch up the West Highway.',
    vehicleId: 'ambulance_4w',
    timeLimitSec: 230,
    baseReward: 400,
    trafficDensity: 'light',
    startPos: { x: 153.5, z: 426, yaw: 0 },
    patientPos: { x: -136.2, z: 120 },
    hospitalDropPos: { x: 158, z: -340 },
    availableNow: false,
  },
  {
    id: 's1_l3',
    stage: 1,
    level: 3,
    title: 'Factory Corridor',
    description: 'Smooth avenue cruise from the south industrial belt.',
    vehicleId: 'ambulance_4w',
    timeLimitSec: 220,
    baseReward: 450,
    trafficDensity: 'light',
    startPos: { x: 153.5, z: 426, yaw: 0 },
    patientPos: { x: -136.2, z: -160 },
    hospitalDropPos: { x: 158, z: -340 },
    availableNow: false,
  },
  {
    id: 's1_l4',
    stage: 1,
    level: 4,
    title: 'Central Boulevard',
    description: 'Fast highway pickup through busy signal crossings.',
    vehicleId: 'ambulance_4w',
    timeLimitSec: 210,
    baseReward: 500,
    trafficDensity: 'light',
    startPos: { x: 153.5, z: 426, yaw: 0 },
    patientPos: { x: -40, z: -268 },
    hospitalDropPos: { x: 158, z: -340 },
    availableNow: false,
  },
  {
    id: 's1_l5',
    stage: 1,
    level: 5,
    title: 'Full City Marathon',
    description: 'End-to-end express run spanning the entire 1 km highway.',
    vehicleId: 'ambulance_4w',
    timeLimitSec: 200,
    baseReward: 600,
    trafficDensity: 'light',
    startPos: { x: 153.5, z: 426, yaw: 0 },
    patientPos: { x: -136.2, z: -410 },
    hospitalDropPos: { x: 158, z: -340 },
    availableNow: false,
  },
  // Stage 2 — 10-wheeler ambulance, heavy traffic
  ...Array.from({ length: 5 }, (_, idx): LevelDefinition => ({
    id: `s2_l${idx + 1}`,
    stage: 2,
    level: idx + 1,
    title: `Heavy Gridlock ${idx + 1}`,
    description: '10-wheeler heavy rescue rig along congested express highways.',
    vehicleId: 'ambulance_10w',
    timeLimitSec: Math.max(180, 240 - idx * 12),
    baseReward: 600 + idx * 100,
    trafficDensity: 'heavy',
    startPos: { x: 153.5, z: 426, yaw: 0 },
    patientPos: { x: -24, z: -12 },
    hospitalDropPos: { x: 158, z: -340 },
    availableNow: false,
  })),
  // Stage 3 — air ambulance helicopter
  ...Array.from({ length: 5 }, (_, idx): LevelDefinition => ({
    id: `s3_l${idx + 1}`,
    stage: 3,
    level: idx + 1,
    title: `Rooftop Airlift ${idx + 1}`,
    description: 'Fly over the skyline and land cleanly on the hospital helipad.',
    vehicleId: 'air_helicopter',
    timeLimitSec: Math.max(120, 170 - idx * 10),
    baseReward: 850 + idx * 125,
    trafficDensity: 'aerial',
    startPos: { x: 202, z: -340, yaw: 0 },
    patientPos: { x: -140, z: 260 },
    hospitalDropPos: { x: 202, z: -340 },
    availableNow: false,
  })),
];

export interface GameSettings {
  steeringMode: SteeringMode;
  volume: number; // 0 to 1
  muted: boolean;
  steeringSensitivity: number; // 0.6 to 1.5
  showKeyHints: boolean;
}

export interface SaveData {
  coins: number;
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
  kind: 'car' | 'bus' | 'truck' | 'bike' | 'police' | 'hydra' | 'farana';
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
}

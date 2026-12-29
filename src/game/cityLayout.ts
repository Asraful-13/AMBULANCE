/**
 * Deterministic 3D city avenue layout shared across the 3D builder,
 * traffic AI, collision solver, and mini-map renderer.
 *
 * Designed for LONG continuous straight driving with FEWER turns:
 * - Only 2 wide North-South highways (x = -140, +140) running 1,120m continuously!
 * - Only 3 East-West cross avenues (z = -260, 0, +260) running 560m wide!
 * - Only 6 spacious intersections total (down from 16).
 */

export const ROAD_X_LINES = [-140, 140] as const; // North-South long highways
export const ROAD_Z_LINES = [-740, -625, -260, 0, 260, 490, 720] as const; // 7 East-West expressways & ring avenues
export const ROAD_LINES = ROAD_X_LINES; // legacy alias

export const RAIL_TRACK_Z = -148; // East-West express railway crossing BOTH highways!
export const RAIL_CROSSINGS = [
  { id: 'rc_w', x: -140, z: RAIL_TRACK_Z },
  { id: 'rc_e', x: 140, z: RAIL_TRACK_Z },
] as const;

export const ROAD_WIDTH = 16; // -8 to +8 from line center
export const ROAD_HALF = ROAD_WIDTH / 2;
export const SIDEWALK_WIDTH = 4;
export const INNER_LANE_OFFSET = 2.05; // left / fast overtaking lane near center divider
export const OUTER_LANE_OFFSET = 5.65; // right / cruising lane near roadside curb
export const LANE_OFFSET = 3.8; // carriageway center reference
export const PULLOVER_OFFSET = 6.15; // shifted right near curb when yielding for ambulance
export const FLYOVER_INNER_OFFSET = 1.75; // flyover fast inner lane
export const FLYOVER_OUTER_OFFSET = 4.35; // flyover cruising outer lane

export const WORLD_BOUND_X = 340; // outer guardrail X (±340 => 680m wide)
export const WORLD_BOUND_Z = 860; // outer guardrail Z (±860 => 1,720m long!)
export const WORLD_BOUND = WORLD_BOUND_Z;

export const ROAD_EXTENT_X = 370; // E-W roads extend slightly past outer walls
export const ROAD_EXTENT_Z = 900; // N-S highways run 1,800m end-to-end!
export const ROAD_EXTENT = ROAD_EXTENT_Z;

// Major infrastructure landmarks along the expanded 1.8 km corridor
export const RIVER_Z = -480; // East-West scenic river/canal crossed by twin steel-arch bridges
export const RIVER_WIDTH = 42;
export const FLYOVER_Z = 130; // primary central flyover alias
export const FLYOVER_Z_LIST = [-528, 130, 380, 608] as const; // 4 elevated express flyovers!
export const UTURN_Z_LIST = [-695, -390, 90, 340, 560] as const;

export type RoadSurfaceStyle =
  | 'express_blacktop'
  | 'concrete_highway'
  | 'city_boulevard'
  | 'urban_asphalt'
  | 'ring_tarmac';

export function getRoadStyle(axis: 'x' | 'z', coord: number): RoadSurfaceStyle {
  if (axis === 'z') {
    // North-South highways
    return coord > 0 ? 'express_blacktop' : 'concrete_highway';
  }
  // East-West avenues & outer ring expressways — each road has its own look!
  if (coord === 0) return 'city_boulevard';
  if (coord === -740 || coord === -625 || coord === 490 || coord === 720) return 'ring_tarmac';
  return 'urban_asphalt';
}

export interface PolicePostSpec {
  id: string;
  cruiserX: number;
  cruiserZ: number;
  cruiserRotY: number;
  officerX: number;
  officerZ: number;
  officerRotY: number;
}

export const POLICE_POSTS: PolicePostSpec[] = [
  { id: 'pp_1', cruiserX: 150.2, cruiserZ: 234, cruiserRotY: 0, officerX: 147.8, officerZ: 229, officerRotY: -Math.PI / 2 },
  { id: 'pp_2', cruiserX: 129.8, cruiserZ: -84, cruiserRotY: Math.PI, officerX: 132.2, officerZ: -79, officerRotY: Math.PI / 2 },
  { id: 'pp_3', cruiserX: 150.2, cruiserZ: -222, cruiserRotY: 0, officerX: 147.8, officerZ: -217, officerRotY: -Math.PI / 2 },
  { id: 'pp_4', cruiserX: -129.8, cruiserZ: 194, cruiserRotY: 0, officerX: -132.2, officerZ: 189, officerRotY: -Math.PI / 2 },
  { id: 'pp_5', cruiserX: 56, cruiserZ: 10.2, cruiserRotY: Math.PI / 2, officerX: 51, officerZ: 8.1, officerRotY: Math.PI },
  { id: 'pp_6', cruiserX: -150.2, cruiserZ: -112, cruiserRotY: Math.PI, officerX: -147.8, officerZ: -107, officerRotY: Math.PI / 2 },
];

export interface JTurnRampSpec {
  id: string;
  x: number; // highway anchor X (-140 or +140)
  zStart: number;
  zEnd: number;
  outX: number; // apex outward X
  side: 1 | -1;
}

// Sweeping curved C-turn & J-turn turnaround bypass loops along the highways
export const JTURN_RAMPS: JTurnRampSpec[] = [
  // Existing outer corner turnaround loops
  { id: 'jt_se', x: 140, zStart: 470, zEnd: 590, outX: 222, side: 1 },
  { id: 'jt_sw', x: -140, zStart: 360, zEnd: 480, outX: -222, side: -1 },
  { id: 'jt_ne', x: 140, zStart: -660, zEnd: -545, outX: 222, side: 1 },
  { id: 'jt_nw', x: -140, zStart: -650, zEnd: -540, outX: -222, side: -1 },
  // New wide sweeping C-shaped ring bypass curves connecting main avenues!
  { id: 'ct_e_mid_n', x: 140, zStart: -260, zEnd: 0, outX: 282, side: 1 },
  { id: 'ct_w_mid_n', x: -140, zStart: -260, zEnd: 0, outX: -282, side: -1 },
  { id: 'ct_e_mid_s', x: 140, zStart: 0, zEnd: 260, outX: 282, side: 1 },
  { id: 'ct_w_mid_s', x: -140, zStart: 0, zEnd: 260, outX: -282, side: -1 },
  { id: 'ct_e_far_s', x: 140, zStart: 605, zEnd: 720, outX: 274, side: 1 },
  { id: 'ct_w_far_s', x: -140, zStart: 605, zEnd: 720, outX: -274, side: -1 },
];

// Spacious central superblocks between the 2 N-S highways & 3 E-W avenues
export const BLOCK_WIDTH = 264; // 280m spacing - 16m road
export const BLOCK_DEPTH = 244; // 260m spacing - 16m road
export const BLOCK_X_CENTERS = [0] as const;
export const BLOCK_Z_CENTERS = [-130, 130] as const;
export const BLOCK_SIZE = BLOCK_DEPTH;
export const BLOCK_HALF = BLOCK_DEPTH / 2;

export type BuildingKind = 'hospital' | 'skyscraper' | 'office' | 'shop' | 'factory' | 'park';

export interface BuildingPlacement {
  id: string;
  kind: BuildingKind;
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  color: string;
  awningColor?: string;
}

export interface AABB {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface IntersectionNode {
  id: string;
  ix: number;
  iz: number;
  x: number;
  z: number;
  cycleOffset: number; // staggers green waves across avenues
}

export interface TreePlacement {
  x: number;
  z: number;
  scale: number;
}

// City Hospital sits right along the East Highway north stretch (easy straight arrival!)
export const HOSPITAL_BLOCK = { x: 196, z: -340 };
export const HOSPITAL_DROPOFF = { x: 158, z: -340, radius: 9.0 };

export interface FuelStationSpec {
  id: string;
  name: string;
  x: number; // canopy center X
  z: number; // canopy center Z
  side: 1 | -1; // +1 sits east of highway, -1 sits west of highway
  bayX: number; // pull-in refuel stop pad X
  bayZ: number; // pull-in refuel stop pad Z
  radius: number;
}

// 4 spacious roadside Diesel Petrol Pumps (including one integrated right inside the Taxi Stand!)
export const FUEL_STATIONS: FuelStationSpec[] = [
  { id: 'fuel_stand', name: 'Stand Petrol Pump', x: 193, z: 426, side: 1, bayX: 187, bayZ: 426, radius: 10.5 },
  { id: 'fuel_se', name: 'East Hwy Pump', x: 162, z: 290, side: 1, bayX: 156, bayZ: 290, radius: 9.5 },
  { id: 'fuel_mid', name: 'Central Pump', x: 162, z: -44, side: 1, bayX: 156, bayZ: -44, radius: 9.5 },
  { id: 'fuel_west', name: 'West Hwy Pump', x: -162, z: -32, side: -1, bayX: -156, bayZ: -32, radius: 9.5 },
];

// Main Ambulance 101 & Taxi Stand complex beside East Highway South
// Features dedicated IN gate (south), OUT gate (north), dispatch office, 10 active ambulances, 5 yellow taxis & integrated Diesel Pump!
export const TAXI_STAND = {
  id: 'stand_main',
  name: 'Taxi & Ambulance Stand',
  x: 177, // wide concrete apron center (spans x=148..206)
  z: 426, // spans z=398..454
  w: 58,
  d: 56,
  bayX: 153.5, // dedicated open Ambulance 101 launch bay
  bayZ: 426,
  inGateX: 153.5,
  inGateZ: 448.5,
  outGateX: 153.5,
  outGateZ: 403.5,
  canopyX: 170.2,
  ambulanceSlots: [
    { x: 165.6, z: 403.5, yaw: Math.PI / 2 },
    { x: 165.6, z: 408.5, yaw: Math.PI / 2 },
    { x: 165.6, z: 413.5, yaw: Math.PI / 2 },
    { x: 165.6, z: 418.5, yaw: Math.PI / 2 },
    { x: 165.6, z: 423.5, yaw: Math.PI / 2 },
    { x: 165.6, z: 428.5, yaw: Math.PI / 2 },
    { x: 165.6, z: 433.5, yaw: Math.PI / 2 },
    { x: 165.6, z: 438.5, yaw: Math.PI / 2 },
    { x: 165.6, z: 443.5, yaw: Math.PI / 2 },
    { x: 165.6, z: 448.5, yaw: Math.PI / 2 },
  ],
  taxiSlots: [
    { x: 196.5, z: 402.5, yaw: Math.PI / 2 },
    { x: 196.5, z: 407.5, yaw: Math.PI / 2 },
    { x: 196.5, z: 412.5, yaw: Math.PI / 2 },
    { x: 196.5, z: 440.0, yaw: Math.PI / 2 },
    { x: 196.5, z: 445.0, yaw: Math.PI / 2 },
  ],
} as const;

export const INTERSECTIONS: IntersectionNode[] = [];
ROAD_X_LINES.forEach((rx, ix) => {
  ROAD_Z_LINES.forEach((rz, iz) => {
    INTERSECTIONS.push({
      id: `i_${ix}_${iz}`,
      ix,
      iz,
      x: rx,
      z: rz,
      cycleOffset: ((ix + iz) % 2) * 14,
    });
  });
});

// Spacious urban skyline & roadside districts lining the 1.64 km highway network
export const BUILDINGS: BuildingPlacement[] = [
  // === CITY HOSPITAL (East Highway north stretch, right next to drop-off x=158, z=-340) ===
  { id: 'hospital_main', kind: 'hospital', x: 202, z: -340, w: 38, d: 52, h: 32, color: '#eef2f6' },
  { id: 'hosp_wing_n', kind: 'office', x: 202, z: -396, w: 42, d: 28, h: 20, color: '#cbd5e1' },
  { id: 'hosp_wing_s', kind: 'shop', x: 202, z: -292, w: 36, d: 20, h: 12, color: '#e2e8f0', awningColor: '#dc2626' },

  // === CENTRAL NORTH SUPERBLOCK (x: -132..+132, z: -252..-8) ===
  { id: 'tower_n1', kind: 'skyscraper', x: -82, z: -188, w: 36, d: 44, h: 64, color: '#334155' },
  { id: 'tower_n2', kind: 'skyscraper', x: 0, z: -190, w: 42, d: 38, h: 52, color: '#475569' },
  { id: 'off_n3', kind: 'office', x: 84, z: -186, w: 38, d: 42, h: 36, color: '#64748b' },
  { id: 'park_n_mid', kind: 'park', x: 0, z: -96, w: 84, d: 68, h: 0.4, color: '#4c8044' },
  { id: 'shop_n4', kind: 'shop', x: -90, z: -48, w: 38, d: 26, h: 12, color: '#e5ddd0', awningColor: '#0284c7' },
  { id: 'shop_n5', kind: 'shop', x: 88, z: -48, w: 38, d: 26, h: 12, color: '#dfd5c6', awningColor: '#dc2626' },
  { id: 'off_n6', kind: 'office', x: -88, z: -112, w: 34, d: 42, h: 28, color: '#526071' },
  { id: 'tower_n7', kind: 'skyscraper', x: 88, z: -112, w: 34, d: 42, h: 48, color: '#3b4a5e' },

  // === CENTRAL SOUTH SUPERBLOCK (x: -132..+132, z: +8..+252) ===
  { id: 'shop_s1', kind: 'shop', x: -88, z: 48, w: 38, d: 26, h: 12, color: '#e6dccb', awningColor: '#059669' },
  { id: 'shop_s2', kind: 'shop', x: 0, z: 46, w: 46, d: 24, h: 11, color: '#ded4c5', awningColor: '#d97706' },
  { id: 'off_s3', kind: 'office', x: 88, z: 54, w: 36, d: 34, h: 26, color: '#6b7280' },
  { id: 'tower_s4', kind: 'skyscraper', x: -82, z: 186, w: 38, d: 40, h: 56, color: '#3b4a5e' },
  { id: 'park_s_mid', kind: 'park', x: 0, z: 196, w: 72, d: 52, h: 0.4, color: '#4c8044' },
  { id: 'tower_s5', kind: 'skyscraper', x: 82, z: 186, w: 36, d: 40, h: 46, color: '#475569' },
  { id: 'fac_s6', kind: 'factory', x: -76, z: 230, w: 50, d: 26, h: 15, color: '#788088' },
  { id: 'shop_s8', kind: 'shop', x: 86, z: 230, w: 38, d: 22, h: 11, color: '#e2d9cb', awningColor: '#9333ea' },

  // === NORTH CORRIDOR (South of River, z: -440..-280) ===
  { id: 'fn_c1', kind: 'skyscraper', x: -72, z: -340, w: 42, d: 46, h: 50, color: '#334155' },
  { id: 'fn_c2', kind: 'office', x: 18, z: -338, w: 48, d: 42, h: 30, color: '#64748b' },
  { id: 'fn_c3', kind: 'shop', x: 86, z: -340, w: 36, d: 38, h: 13, color: '#e5ddd0', awningColor: '#2563eb' },
  { id: 'fn_c4', kind: 'factory', x: -66, z: -418, w: 56, d: 38, h: 16, color: '#747d87' },
  { id: 'fn_c5', kind: 'office', x: 26, z: -418, w: 52, d: 34, h: 28, color: '#586575' },
  { id: 'fn_c6', kind: 'skyscraper', x: 90, z: -418, w: 34, d: 36, h: 42, color: '#3e4c5e' },

  // === FAR NORTH RIVERFRONT DISTRICT (North of River, z: -740..-530) ===
  { id: 'rn_c1', kind: 'skyscraper', x: -76, z: -578, w: 42, d: 46, h: 58, color: '#2b3a4f' },
  { id: 'rn_c2', kind: 'office', x: 16, z: -582, w: 54, d: 42, h: 34, color: '#64748b' },
  { id: 'rn_c3', kind: 'skyscraper', x: 88, z: -578, w: 38, d: 44, h: 48, color: '#3b4a5e' },
  { id: 'rn_c4', kind: 'factory', x: -68, z: -690, w: 58, d: 48, h: 16, color: '#707882' },
  { id: 'rn_c5', kind: 'park', x: 16, z: -690, w: 72, d: 56, h: 0.4, color: '#4c8044' },
  { id: 'rn_c6', kind: 'office', x: 90, z: -694, w: 38, d: 46, h: 30, color: '#526071' },

  // === SOUTH CORRIDOR (z: +280..+730) ===
  { id: 'fs_c1', kind: 'office', x: -76, z: 334, w: 46, d: 44, h: 28, color: '#5b6778' },
  { id: 'fs_c2', kind: 'shop', x: 0, z: 332, w: 48, d: 32, h: 12, color: '#e2d9cb', awningColor: '#0284c7' },
  { id: 'fs_c3', kind: 'office', x: 82, z: 334, w: 40, d: 44, h: 32, color: '#64748b' },
  { id: 'fs_c4', kind: 'factory', x: -64, z: 428, w: 58, d: 46, h: 16, color: '#6e7680' },
  { id: 'fs_c5', kind: 'shop', x: 20, z: 432, w: 44, d: 32, h: 11, color: '#ddd3c4', awningColor: '#ea580c' },
  { id: 'fs_c6', kind: 'factory', x: 84, z: 430, w: 40, d: 48, h: 14, color: '#7d8590' },
  { id: 'fs_c7', kind: 'skyscraper', x: -72, z: 548, w: 44, d: 46, h: 52, color: '#334155' },
  { id: 'fs_c8', kind: 'office', x: 14, z: 552, w: 52, d: 42, h: 28, color: '#586575' },
  { id: 'fs_c9', kind: 'shop', x: 86, z: 548, w: 38, d: 36, h: 12, color: '#e2d9cb', awningColor: '#059669' },
  { id: 'fs_c10', kind: 'factory', x: -68, z: 668, w: 56, d: 48, h: 16, color: '#747d87' },
  { id: 'fs_c11', kind: 'skyscraper', x: 24, z: 672, w: 44, d: 46, h: 46, color: '#475569' },
  { id: 'fs_c12', kind: 'office', x: 88, z: 668, w: 36, d: 44, h: 24, color: '#64748b' },

  // === OUTER WEST & EAST ROADSIDE SKYLINE ===
  { id: 'ow_0', kind: 'skyscraper', x: -242, z: -685, w: 40, d: 52, h: 48, color: '#334155' },
  { id: 'ow_1', kind: 'factory', x: -198, z: -410, w: 38, d: 52, h: 16, color: '#707882' },
  { id: 'ow_2', kind: 'office', x: -196, z: -315, w: 36, d: 54, h: 28, color: '#586575' },
  { id: 'ow_3', kind: 'skyscraper', x: -198, z: -192, w: 38, d: 44, h: 52, color: '#3b4a5e' },
  { id: 'ow_4', kind: 'shop', x: -194, z: -90, w: 34, d: 44, h: 12, color: '#e5ddd0', awningColor: '#16a34a' },
  { id: 'ow_5', kind: 'office', x: -196, z: 60, w: 36, d: 44, h: 30, color: '#64748b' },
  { id: 'ow_6', kind: 'factory', x: -198, z: 196, w: 38, d: 48, h: 16, color: '#6e7680' },
  { id: 'ow_7', kind: 'office', x: -262, z: 340, w: 38, d: 58, h: 26, color: '#526071' },
  { id: 'ow_8', kind: 'factory', x: -262, z: 540, w: 38, d: 54, h: 15, color: '#788088' },
  { id: 'ow_9', kind: 'skyscraper', x: -206, z: 652, w: 42, d: 42, h: 46, color: '#3e4c5e' },

  { id: 'oe_0', kind: 'office', x: 256, z: -690, w: 38, d: 54, h: 32, color: '#475569' },
  { id: 'oe_2', kind: 'office', x: 198, z: -192, w: 36, d: 46, h: 34, color: '#475569' },
  { id: 'oe_3', kind: 'shop', x: 194, z: -90, w: 34, d: 46, h: 12, color: '#e2d9cb', awningColor: '#e11d48' },
  { id: 'oe_4', kind: 'skyscraper', x: 198, z: 60, w: 38, d: 42, h: 48, color: '#3e4c5e' },
  { id: 'oe_5', kind: 'office', x: 198, z: 196, w: 36, d: 46, h: 28, color: '#64748b' },
  { id: 'oe_6', kind: 'shop', x: 194, z: 335, w: 34, d: 48, h: 12, color: '#e5ddd0', awningColor: '#0284c7' },
  { id: 'oe_7', kind: 'office', x: 262, z: 430, w: 38, d: 56, h: 26, color: '#526071' },
  { id: 'oe_8', kind: 'skyscraper', x: 204, z: 652, w: 40, d: 42, h: 44, color: '#334155' },
];

export const BUILDING_COLLIDERS: AABB[] = BUILDINGS.filter((b) => b.kind !== 'park').map((b) => ({
  minX: b.x - b.w / 2,
  maxX: b.x + b.w / 2,
  minZ: b.z - b.d / 2,
  maxZ: b.z + b.d / 2,
}));

function isProtectedZone(x: number, z: number): boolean {
  // Hospital ambulance bay entrance (east side of East Highway at x=140, z=-340)
  if (x >= 140 && x <= 184 && z >= -368 && z <= -312) return true;
  // Stage 1 L1 patient pickup zone (-24, -12)
  if (Math.hypot(x - -24, z - -12) < 13.0) return true;
  // Player spawn clear shoulder (143.8, 390)
  if (Math.hypot(x - 143.8, z - 390) < 12.0) return true;
  // Petrol / Diesel pump driveways stay completely free of guardrails, barriers & trees
  for (const fs of FUEL_STATIONS) {
    if (Math.abs(x - fs.x) < 22 && Math.abs(z - fs.z) < 24) return true;
  }
  // Taxi & Ambulance Stand complex + roadside IN/OUT slip lanes + integrated petrol pump stay completely open
  if (x >= 140 && x <= 214 && z >= 384 && z <= 468) return true;
  return false;
}

function isInRiver(z: number, pad = 4): boolean {
  return Math.abs(z - RIVER_Z) < RIVER_WIDTH / 2 + pad;
}

// Precomputed exact sample points for every C-turn / J-turn curve so
// barricades, trees, and streetlights never sit across curved slip roads.
const JTURN_SAMPLES: Array<{ x: number; z: number; halfW: number }> = (() => {
  const out: Array<{ x: number; z: number; halfW: number }> = [];
  const catmull = (p0: number, p1: number, p2: number, p3: number, t: number) => {
    const t2 = t * t;
    const t3 = t2 * t;
    return 0.5 * (
      2 * p1 +
      (-p0 + p2) * t +
      (2 * p0 - 5 * p1 + 4 * p2 - p3) * t2 +
      (-p0 + 3 * p1 - 3 * p2 + p3) * t3
    );
  };
  for (const jt of JTURN_RAMPS) {
    const midZ = (jt.zStart + jt.zEnd) / 2;
    const spanZ = jt.zEnd - jt.zStart;
    const isWideC = Math.abs(spanZ) >= 180;
    const halfW = isWideC ? 6.4 : 5.6;
    const pts: Array<[number, number]> = [
      [jt.x + jt.side * 6.5, jt.zStart],
      [jt.outX * 0.72 + jt.x * 0.28, jt.zStart + spanZ * 0.16],
      [jt.outX, midZ - spanZ * (isWideC ? 0.12 : 0)],
      [jt.outX, midZ + spanZ * (isWideC ? 0.12 : 0)],
      [jt.outX * 0.72 + jt.x * 0.28, jt.zEnd - spanZ * 0.16],
      [jt.x + jt.side * 6.5, jt.zEnd],
    ];
    const subSegs = 8;
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[Math.max(0, i - 1)];
      const b = pts[i];
      const c = pts[i + 1];
      const d = pts[Math.min(pts.length - 1, i + 2)];
      for (let s = 0; s <= subSegs; s++) {
        const t = s / subSegs;
        out.push({
          x: catmull(a[0], b[0], c[0], d[0], t),
          z: catmull(a[1], b[1], c[1], d[1], t),
          halfW,
        });
      }
    }
  }
  return out;
})();

function isNearJTurn(x: number, z: number, extraPad = 2.2): boolean {
  for (let i = 0; i < JTURN_SAMPLES.length; i++) {
    const s = JTURN_SAMPLES[i];
    const r = s.halfW + extraPad;
    const dx = x - s.x;
    const dz = z - s.z;
    if (dx * dx + dz * dz < r * r) return true;
  }
  return false;
}

function isBarricadeClearOfJTurn(cx: number, cz: number, hw: number, hd: number): boolean {
  // Exact AABB-vs-circle test so no barricade edge ever intersects a curved slip road
  for (let i = 0; i < JTURN_SAMPLES.length; i++) {
    const s = JTURN_SAMPLES[i];
    const dx = Math.max(0, Math.abs(s.x - cx) - hw);
    const dz = Math.max(0, Math.abs(s.z - cz) - hd);
    const r = s.halfW + 3.4;
    if (dx * dx + dz * dz < r * r) return false;
  }
  return true;
}

// Roadside trees lining the long 1.64 km highways, riverbanks & central parks
export function getTreePlacements(): TreePlacement[] {
  const trees: TreePlacement[] = [];

  // North, South & Riverfront Park Groves
  const parkCenters: Array<{ x: number; z: number; span: number }> = [
    { x: 0, z: -96, span: 28 },
    { x: 0, z: 196, span: 20 },
    { x: 16, z: -690, span: 24 },
  ];
  parkCenters.forEach((pc) => {
    for (let ox = -pc.span; ox <= pc.span; ox += 16) {
      for (let oz = -pc.span; oz <= pc.span; oz += 16) {
        if (Math.abs(ox) < 10 && Math.abs(oz) < 10) continue;
        trees.push({ x: pc.x + ox, z: pc.z + oz, scale: 0.95 + ((Math.abs(ox + oz) % 4) * 0.14) });
      }
    }
  });

  // Roadside trees along BOTH sides of the long N-S highways (x = -140, +140)
  const edgeOff = ROAD_HALF + 3.4;
  for (const rx of ROAD_X_LINES) {
    for (let z = -740; z <= 740; z += 44) {
      if (ROAD_Z_LINES.some((rz) => Math.abs(z - rz) < 18)) continue;
      if (Math.abs(z - RAIL_TRACK_Z) < 13) continue;
      if (FLYOVER_Z_LIST.some((fz) => Math.abs(z - fz) < 18)) continue;
      if (isInRiver(z, 6)) continue;
      [rx - edgeOff, rx + edgeOff].forEach((tx, idx) => {
        if (!isProtectedZone(tx, z) && !isNearJTurn(tx, z) && !isInsideCollider(tx, z, 2.2)) {
          trees.push({ x: tx, z, scale: 0.85 + ((Math.abs(z + idx * 17) % 5) * 0.08) });
        }
      });
    }
  }

  // Roadside trees along the 3 East-West cross avenues
  for (const rz of ROAD_Z_LINES) {
    for (let x = -110; x <= 110; x += 40) {
      [rz - edgeOff, rz + edgeOff].forEach((tz, idx) => {
        if (!isProtectedZone(x, tz) && !isInsideCollider(x, tz, 2.2)) {
          trees.push({ x, z: tz, scale: 0.8 + ((Math.abs(x + idx * 13) % 4) * 0.09) });
        }
      });
    }
  }

  return trees;
}

export function isInsideCollider(x: number, z: number, pad = 0): boolean {
  for (let i = 0; i < BUILDING_COLLIDERS.length; i++) {
    const c = BUILDING_COLLIDERS[i];
    if (x >= c.minX - pad && x <= c.maxX + pad && z >= c.minZ - pad && z <= c.maxZ + pad) {
      return true;
    }
  }
  return false;
}

/**
 * Signal phase timing for an intersection.
 * Cycle = 28s:
 *  0..11s : NS green,  EW red
 * 11..14s : NS yellow, EW red
 * 14..15s : All red
 * 15..25s : EW green,  NS red
 * 25..27s : EW yellow, NS red
 * 27..28s : All red
 */
export function getSignalStates(
  node: IntersectionNode,
  elapsedSec: number
): { nsState: 'green' | 'yellow' | 'red'; ewState: 'green' | 'yellow' | 'red' } {
  const t = ((elapsedSec + node.cycleOffset) % 28 + 28) % 28;
  if (t < 11) return { nsState: 'green', ewState: 'red' };
  if (t < 14) return { nsState: 'yellow', ewState: 'red' };
  if (t < 15) return { nsState: 'red', ewState: 'red' };
  if (t < 25) return { nsState: 'red', ewState: 'green' };
  if (t < 27) return { nsState: 'red', ewState: 'yellow' };
  return { nsState: 'red', ewState: 'red' };
}

export interface TrafficLaneSpec {
  axis: 'x' | 'z';
  roadCoord: number;
  dir: 1 | -1;
  laneCenterOffset: number;
  innerOffset: number;
  outerOffset: number;
}

export function getTrafficLanes(): TrafficLaneSpec[] {
  const lanes: TrafficLaneSpec[] = [];
  for (const rx of ROAD_X_LINES) {
    lanes.push({
      axis: 'z',
      roadCoord: rx,
      dir: 1,
      laneCenterOffset: -LANE_OFFSET,
      innerOffset: -INNER_LANE_OFFSET,
      outerOffset: -OUTER_LANE_OFFSET,
    }); // southbound (+Z)
    lanes.push({
      axis: 'z',
      roadCoord: rx,
      dir: -1,
      laneCenterOffset: LANE_OFFSET,
      innerOffset: INNER_LANE_OFFSET,
      outerOffset: OUTER_LANE_OFFSET,
    }); // northbound (-Z)
  }
  for (const rz of ROAD_Z_LINES) {
    lanes.push({
      axis: 'x',
      roadCoord: rz,
      dir: 1,
      laneCenterOffset: LANE_OFFSET,
      innerOffset: INNER_LANE_OFFSET,
      outerOffset: OUTER_LANE_OFFSET,
    }); // eastbound (+X)
    lanes.push({
      axis: 'x',
      roadCoord: rz,
      dir: -1,
      laneCenterOffset: -LANE_OFFSET,
      innerOffset: -INNER_LANE_OFFSET,
      outerOffset: -OUTER_LANE_OFFSET,
    }); // westbound (-X)
  }
  return lanes;
}

export interface FlyoverLaneSpec {
  flyoverIndex: number;
  roadCoord: number; // flyover Z coordinate
  dir: 1 | -1; // +1 eastbound (+X), -1 westbound (-X)
  laneCenterOffset: number;
  innerOffset: number;
  outerOffset: number;
}

export function getFlyoverLanes(): FlyoverLaneSpec[] {
  const lanes: FlyoverLaneSpec[] = [];
  FLYOVER_Z_LIST.forEach((fz, idx) => {
    lanes.push({
      flyoverIndex: idx,
      roadCoord: fz,
      dir: 1,
      laneCenterOffset: 2.85,
      innerOffset: FLYOVER_INNER_OFFSET,
      outerOffset: FLYOVER_OUTER_OFFSET,
    });
    lanes.push({
      flyoverIndex: idx,
      roadCoord: fz,
      dir: -1,
      laneCenterOffset: -2.85,
      innerOffset: -FLYOVER_INNER_OFFSET,
      outerOffset: -FLYOVER_OUTER_OFFSET,
    });
  });
  return lanes;
}

export function getFlyoverElevation(
  x: number,
  flyoverIndex: number
): { y: number; slopeAngle: number } {
  const deckY = 8.4 + (flyoverIndex % 2) * 0.6;
  const deckTop = deckY + 0.675;
  const flatHalf = 178; // mainLen / 2
  const rampEnd = 272; // 178 + 94 ramp run
  const absX = Math.abs(x);
  if (absX <= flatHalf) {
    return { y: deckTop, slopeAngle: 0 };
  }
  if (absX >= rampEnd) {
    return { y: 0, slopeAngle: 0 };
  }
  const t = (rampEnd - absX) / (rampEnd - flatHalf);
  return {
    y: t * deckTop,
    slopeAngle: Math.atan2(deckTop, rampEnd - flatHalf),
  };
}

export type BarricadeStyle = 'jersey_rw' | 'jersey_yb' | 'median' | 'guardrail';

export interface RoadBarricadeSpec {
  x: number;
  z: number;
  w: number;
  d: number;
  h: number;
  axis: 'x' | 'z';
  style: BarricadeStyle;
}

export interface StreetlightPlacement {
  x: number;
  z: number;
  rotY: number; // arm points along local +X
}

// Explicit striped movable road-blocker work zones (always leave >= 7.5m clear driving lane!)
export interface RoadBlockerSpec {
  x: number;
  z: number;
  w: number;
  d: number;
  rotY: number;
}

export const ROAD_BLOCKERS: RoadBlockerSpec[] = [
  // East Highway partial shoulder/outer lane blockers (easy weave-around!)
  { x: 146.1, z: 225, w: 3.1, d: 1.0, rotY: 0 },
  { x: 146.1, z: 215, w: 3.1, d: 1.0, rotY: 0 },
  { x: 133.9, z: -68, w: 3.1, d: 1.0, rotY: 0 },
  { x: 133.9, z: -76, w: 3.1, d: 1.0, rotY: 0 },
  { x: 146.1, z: -210, w: 3.1, d: 1.0, rotY: 0 },
  { x: 146.1, z: 540, w: 3.1, d: 1.0, rotY: 0 },
  { x: 133.9, z: 615, w: 3.1, d: 1.0, rotY: 0 },
  { x: 146.1, z: -595, w: 3.1, d: 1.0, rotY: 0 },
  // West Highway road blockers
  { x: -133.9, z: 185, w: 3.1, d: 1.0, rotY: 0 },
  { x: -146.1, z: -102, w: 3.1, d: 1.0, rotY: 0 },
  { x: -133.9, z: -340, w: 3.1, d: 1.0, rotY: 0 },
  { x: -146.1, z: 515, w: 3.1, d: 1.0, rotY: 0 },
  { x: -133.9, z: -610, w: 3.1, d: 1.0, rotY: 0 },
  // Central Boulevard road blockers
  { x: 48, z: 5.8, w: 3.1, d: 1.0, rotY: Math.PI / 2 },
  { x: -78, z: -5.8, w: 3.1, d: 1.0, rotY: Math.PI / 2 },
];

export type RoadSignKind =
  | 'speed_40'
  | 'speed_60'
  | 'speed_80'
  | 'road_block'
  | 'school_zone'
  | 'uturn'
  | 'flyover'
  | 'rail_cross';

export interface RoadSignPlacement {
  x: number;
  z: number;
  rotY: number; // sign face normal points along local +Z
  kind: RoadSignKind;
  dualPole?: boolean;
}

// Crisp roadside traffic warning & regulatory signboards along the entire 1.64 km network
export const ROAD_SIGNS: RoadSignPlacement[] = [
  // East Highway Northbound (player sees these immediately driving north from spawn z=390!)
  { x: 149.4, z: 368, rotY: 0, kind: 'speed_60' },
  { x: 149.4, z: 342, rotY: 0, kind: 'uturn' },
  { x: 149.4, z: 245, rotY: 0, kind: 'road_block' },
  { x: 149.4, z: 168, rotY: 0, kind: 'flyover' },
  { x: 149.4, z: 96, rotY: 0, kind: 'school_zone' },
  { x: 149.4, z: 86, rotY: 0, kind: 'speed_40' },
  { x: 149.4, z: -116, rotY: 0, kind: 'rail_cross' },
  { x: 149.4, z: -292, rotY: 0, kind: 'speed_80' },
  { x: 149.4, z: -386, rotY: 0, kind: 'uturn' },
  { x: 149.4, z: -440, rotY: 0, kind: 'flyover' },
  { x: 149.4, z: -616, rotY: 0, kind: 'uturn' },
  { x: 149.4, z: 562, rotY: 0, kind: 'uturn' },

  // East Highway Southbound
  { x: 130.6, z: -185, rotY: Math.PI, kind: 'rail_cross' },
  { x: 130.6, z: -90, rotY: Math.PI, kind: 'road_block' },
  { x: 130.6, z: 88, rotY: Math.PI, kind: 'flyover' },
  { x: 130.6, z: 215, rotY: Math.PI, kind: 'school_zone' },
  { x: 130.6, z: 235, rotY: Math.PI, kind: 'speed_40' },
  { x: 130.6, z: 595, rotY: Math.PI, kind: 'road_block' },

  // West Highway Northbound & Southbound
  { x: -130.6, z: 205, rotY: 0, kind: 'road_block' },
  { x: -130.6, z: 162, rotY: 0, kind: 'flyover' },
  { x: -130.6, z: 96, rotY: 0, kind: 'school_zone' },
  { x: -130.6, z: -116, rotY: 0, kind: 'rail_cross' },
  { x: -130.6, z: -440, rotY: 0, kind: 'speed_80' },
  { x: -149.4, z: -320, rotY: Math.PI, kind: 'road_block' },
  { x: -149.4, z: -180, rotY: Math.PI, kind: 'rail_cross' },
  { x: -149.4, z: 92, rotY: Math.PI, kind: 'flyover' },
  { x: -149.4, z: 342, rotY: Math.PI, kind: 'uturn' },

  // Central Boulevard East-West signs
  { x: 74, z: -9.5, rotY: Math.PI / 2, kind: 'school_zone' },
  { x: 58, z: -9.5, rotY: Math.PI / 2, kind: 'speed_40' },
  { x: -46, z: 9.5, rotY: -Math.PI / 2, kind: 'road_block' },
  { x: -86, z: 9.5, rotY: -Math.PI / 2, kind: 'speed_60' },
  { x: 64, z: 9.5, rotY: -Math.PI / 2, kind: 'speed_60' },
];

/**
 * Standard highway guardrails, Jersey side barricades & median divider blocks
 * spanning the long 1.64 km North-South highways and East-West avenues.
 */
export const ROAD_BARRICADES: RoadBarricadeSpec[] = (() => {
  const list: RoadBarricadeSpec[] = [];
  const sideOffset = ROAD_HALF + 0.38;

  // Long North-South highways (x = -140, +140)
  ROAD_X_LINES.forEach((rx, rIdx) => {
    for (let z = -740; z <= 740; z += 20) {
      // Keep intersections, railway crossing, river bridges, flyover piers & U-turn bays clear
      if (ROAD_Z_LINES.some((rz) => Math.abs(z - rz) < 18)) continue;
      if (Math.abs(z - RAIL_TRACK_Z) < 15) continue;
      if (isInRiver(z, 6)) continue;
      if (UTURN_Z_LIST.some((uz) => Math.abs(z - uz) < 14)) continue;

      const leftX = rx - sideOffset;
      const rightX = rx + sideOffset;
      const k = Math.abs(Math.round(z / 20));
      if (!isProtectedZone(leftX, z) && isBarricadeClearOfJTurn(leftX, z, 0.31, 5.75)) {
        const style: BarricadeStyle =
          (rIdx + k) % 4 === 0 ? 'jersey_rw' : k % 2 === 0 ? 'guardrail' : 'jersey_yb';
        list.push({ x: leftX, z, w: 0.62, d: 11.5, h: style === 'guardrail' ? 0.92 : 0.96, axis: 'z', style });
      }
      if (!isProtectedZone(rightX, z) && isBarricadeClearOfJTurn(rightX, z, 0.31, 5.75)) {
        const style: BarricadeStyle =
          (rIdx + k) % 4 === 1 ? 'jersey_rw' : k % 2 === 1 ? 'guardrail' : 'jersey_yb';
        list.push({ x: rightX, z, w: 0.62, d: 11.5, h: style === 'guardrail' ? 0.92 : 0.96, axis: 'z', style });
      }

      // Median road dividers along the long highway stretches (U-turn openings kept cleanly open)
      if (k % 5 !== 0 && !isProtectedZone(rx, z)) {
        list.push({ x: rx, z, w: 0.68, d: 14.0, h: 0.62, axis: 'z', style: 'median' });
      }
    }
  });

  // East-West cross avenues (z = -260, 0, +260)
  ROAD_Z_LINES.forEach((rz, rIdx) => {
    for (let x = -280; x <= 280; x += 22) {
      if (ROAD_X_LINES.some((rx) => Math.abs(x - rx) < 18)) continue;

      const topZ = rz - sideOffset;
      const botZ = rz + sideOffset;
      const k = Math.abs(Math.round(x / 22));
      if (!isProtectedZone(x, topZ) && isBarricadeClearOfJTurn(x, topZ, 5.5, 0.31)) {
        const style: BarricadeStyle =
          (rIdx + k) % 3 === 0 ? 'jersey_yb' : k % 2 === 0 ? 'guardrail' : 'jersey_rw';
        list.push({ x, z: topZ, w: 11.0, d: 0.62, h: style === 'guardrail' ? 0.92 : 0.96, axis: 'x', style });
      }
      if (!isProtectedZone(x, botZ) && isBarricadeClearOfJTurn(x, botZ, 5.5, 0.31)) {
        const style: BarricadeStyle =
          (rIdx + k) % 3 === 1 ? 'jersey_rw' : k % 2 === 1 ? 'guardrail' : 'jersey_yb';
        list.push({ x, z: botZ, w: 11.0, d: 0.62, h: style === 'guardrail' ? 0.92 : 0.96, axis: 'x', style });
      }

      if (Math.abs(x) < 120 && k % 4 !== 0 && !isProtectedZone(x, rz) && isBarricadeClearOfJTurn(x, rz, 7.0, 0.34)) {
        list.push({ x, z: rz, w: 14.0, d: 0.68, h: 0.62, axis: 'x', style: 'median' });
      }
    }
  });

  return list;
})();

export const BARRICADE_COLLIDERS: AABB[] = [
  ...ROAD_BARRICADES.map((b) => ({
    minX: b.x - b.w / 2,
    maxX: b.x + b.w / 2,
    minZ: b.z - b.d / 2,
    maxZ: b.z + b.d / 2,
  })),
  ...ROAD_BLOCKERS.map((b) => ({
    minX: b.x - (b.rotY ? b.d : b.w) / 2,
    maxX: b.x + (b.rotY ? b.d : b.w) / 2,
    minZ: b.z - (b.rotY ? b.w : b.d) / 2,
    maxZ: b.z + (b.rotY ? b.w : b.d) / 2,
  })),
  ...POLICE_POSTS.map((p) => {
    const hw = Math.abs(Math.sin(p.cruiserRotY)) > 0.5 ? 2.2 : 1.05;
    const hd = Math.abs(Math.sin(p.cruiserRotY)) > 0.5 ? 1.05 : 2.2;
    return {
      minX: p.cruiserX - hw,
      maxX: p.cruiserX + hw,
      minZ: p.cruiserZ - hd,
      maxZ: p.cruiserZ + hd,
    };
  }),
  ...TAXI_STAND.ambulanceSlots.map((a) => ({
    minX: a.x - 2.7,
    maxX: a.x + 2.7,
    minZ: a.z - 1.08,
    maxZ: a.z + 1.08,
  })),
  ...TAXI_STAND.taxiSlots.map((t) => ({
    minX: t.x - 2.18,
    maxX: t.x + 2.18,
    minZ: t.z - 1.02,
    maxZ: t.z + 1.02,
  })),
];

// Streetlights spaced smoothly along the long 1.64 km highways and cross avenues
export function getStreetlightPlacements(): StreetlightPlacement[] {
  const poles: StreetlightPlacement[] = [];
  const off = ROAD_HALF + 1.6;

  // Along North-South long highways
  for (const rx of ROAD_X_LINES) {
    for (let z = -750; z <= 750; z += 36) {
      if (ROAD_Z_LINES.some((rz) => Math.abs(z - rz) < 16)) continue;
      if (Math.abs(z - RAIL_TRACK_Z) < 14) continue;
      if (FLYOVER_Z_LIST.some((fz) => Math.abs(z - fz) < 14)) continue;
      if (isInRiver(z, 4)) continue;
      if (!isProtectedZone(rx - off, z) && !isNearJTurn(rx - off, z)) {
        poles.push({ x: rx - off, z, rotY: 0 }); // arm reaches east (+X)
      }
      if (!isProtectedZone(rx + off, z) && !isNearJTurn(rx + off, z)) {
        poles.push({ x: rx + off, z, rotY: Math.PI }); // arm reaches west (-X)
      }
    }
  }

  // Along East-West cross avenues
  for (const rz of ROAD_Z_LINES) {
    for (let x = -280; x <= 280; x += 38) {
      if (ROAD_X_LINES.some((rx) => Math.abs(x - rx) < 16)) continue;
      if (!isProtectedZone(x, rz - off) && !isNearJTurn(x, rz - off, 1.8)) {
        poles.push({ x, z: rz - off, rotY: -Math.PI / 2 }); // arm reaches south (+Z)
      }
      if (!isProtectedZone(x, rz + off) && !isNearJTurn(x, rz + off, 1.8)) {
        poles.push({ x, z: rz + off, rotY: Math.PI / 2 }); // arm reaches north (-Z)
      }
    }
  }

  return poles;
}

import { AMBULANCE_COLORS, SaveData, VEHICLE_CATALOG, VehicleId } from './types';

const STORAGE_KEY = 'ambulance_driver_save_v1';

export function getDefaultSaveData(): SaveData {
  return {
    coins: 300,
    highestUnlockedLevel: 1,
    unlockedLevelIds: ['s1_l1'],
    ownedVehicles: ['ambulance_4w'],
    selectedVehicle: 'ambulance_4w',
    selectedColorId: AMBULANCE_COLORS[0].id,
    bestTimes: {},
    settings: {
      steeringMode: 'buttons',
      steeringScale: 1.0,
      fontScale: 1.0,
      volume: 0.75,
      muted: false,
      steeringSensitivity: 1.0,
      showKeyHints: true,
      overtakeMode: 'steady_lanes',
    },
  };
}

export function loadSaveData(): SaveData {
  const defaults = getDefaultSaveData();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaults;
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const validColor = AMBULANCE_COLORS.some((c) => c.id === parsed.selectedColorId)
      ? parsed.selectedColorId!
      : defaults.selectedColorId;
    const validIds = new Set(VEHICLE_CATALOG.map((v) => v.id));
    const parsedOwned = Array.isArray(parsed.ownedVehicles)
      ? parsed.ownedVehicles.filter((id): id is VehicleId => validIds.has(id as VehicleId))
      : [];
    const owned: VehicleId[] = Array.from(new Set(['ambulance_4w' as VehicleId, ...parsedOwned]));
    const bestTimes =
      parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {};
    const legacyFromBest = Object.keys(bestTimes).reduce((maxLvl, id) => {
      const m = /^(?:s1_l|lvl_)(\d+)$/.exec(id);
      return m ? Math.max(maxLvl, Math.min(1000, Number(m[1]) + 1)) : maxLvl;
    }, 1);
    const highest =
      typeof parsed.highestUnlockedLevel === 'number' && Number.isFinite(parsed.highestUnlockedLevel)
        ? Math.max(1, Math.min(1000, Math.floor(parsed.highestUnlockedLevel)))
        : legacyFromBest;
    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : defaults.coins,
      highestUnlockedLevel: Math.max(highest, legacyFromBest),
      unlockedLevelIds: Array.isArray(parsed.unlockedLevelIds)
        ? Array.from(new Set(['s1_l1', ...parsed.unlockedLevelIds]))
        : defaults.unlockedLevelIds,
      ownedVehicles: owned,
      selectedVehicle:
        parsed.selectedVehicle && owned.includes(parsed.selectedVehicle)
          ? parsed.selectedVehicle
          : 'ambulance_4w',
      selectedColorId: validColor,
      bestTimes: parsed.bestTimes && typeof parsed.bestTimes === 'object' ? parsed.bestTimes : {},
      settings: {
        steeringMode:
          parsed.settings?.steeringMode === 'wheel' || parsed.settings?.steeringMode === 'tilt'
            ? parsed.settings.steeringMode
            : 'buttons',
        steeringScale:
          typeof parsed.settings?.steeringScale === 'number' && Number.isFinite(parsed.settings.steeringScale)
            ? Math.min(1.5, Math.max(0.7, parsed.settings.steeringScale))
            : defaults.settings.steeringScale,
        fontScale:
          typeof parsed.settings?.fontScale === 'number' && Number.isFinite(parsed.settings.fontScale)
            ? Math.min(1.25, Math.max(0.85, parsed.settings.fontScale))
            : defaults.settings.fontScale,
        volume:
          typeof parsed.settings?.volume === 'number'
            ? Math.min(1, Math.max(0, parsed.settings.volume))
            : defaults.settings.volume,
        muted: Boolean(parsed.settings?.muted),
        steeringSensitivity:
          typeof parsed.settings?.steeringSensitivity === 'number'
            ? Math.min(1.5, Math.max(0.6, parsed.settings.steeringSensitivity))
            : defaults.settings.steeringSensitivity,
        showKeyHints:
          typeof parsed.settings?.showKeyHints === 'boolean'
            ? parsed.settings.showKeyHints
            : defaults.settings.showKeyHints,
        overtakeMode:
          parsed.settings?.overtakeMode === 'siren_yield' ? 'siren_yield' : 'steady_lanes',
      },
    };
  } catch {
    return defaults;
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage quota or private mode fallback: keep in memory silently
  }
}

export function clearSaveData(): SaveData {
  const defaults = getDefaultSaveData();
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
  return defaults;
}

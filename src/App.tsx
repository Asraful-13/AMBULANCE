import { useCallback, useEffect, useRef, useState } from 'react';
import { GameHud } from './components/GameHud';
import {
  Garage,
  LevelSelect,
  MainMenu,
  MissionResultScreen,
  PauseMenu,
  SettingsScreen,
} from './components/MenuScreens';
import { AmbulanceGameEngine } from './game/engine';
import { clearSaveData, loadSaveData, persistSaveData } from './game/storage';
import {
  ControlState,
  GameSettings,
  GearMode,
  HudSnapshot,
  LEVELS,
  LevelDefinition,
  MissionResult,
  SaveData,
  ScreenId,
  TOTAL_LEVELS,
  VEHICLE_CATALOG,
  VehicleId,
  getLevelByNumber,
} from './game/types';

const INITIAL_HUD: HudSnapshot = {
  speedKmh: 0,
  engineOn: false,
  gear: 'D',
  sirenOn: false,
  overtakeSignalOn: false,
  headlightsOn: false,
  indicator: 'off',
  indicatorBlinkLit: false,
  cameraMode: 'behind',
  phase: 'to_patient',
  timeRemainingSec: 240,
  patientHealth: 100,
  coinsEarnedRun: 350,
  crashes: 0,
  redLightsRun: 0,
  distanceToTargetM: 0,
  targetBearingDeg: 0,
  zoneProgress: 0,
  inTargetZone: false,
  promptText: null,
  alertText: null,
  alertTone: null,
  playerX: 143.8,
  playerZ: 390,
  playerYaw: 0,
  targetX: -24,
  targetZ: -12,
  traffic: [],
  signals: [],
  nearestSignalState: null,
  cameraRotated: false,
  autoRotate360: false,
  timeOfDayMode: 'auto',
  isNight: false,
  trainX: -240,
  railGatesClosed: false,
  fuelPct: 100,
  fuelTimeLeftSec: 118,
  inFuelStation: false,
  fuelStationName: null,
  refuelCostCoins: 0,
  nearestFuelDistM: 0,
  levelNumber: 1,
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<AmbulanceGameEngine | null>(null);
  const screenRef = useRef<ScreenId>('menu');
  const prevScreenRef = useRef<ScreenId>('menu');

  const [save, setSave] = useState<SaveData>(() => loadSaveData());
  const [previewVehicleId, setPreviewVehicleId] = useState<VehicleId>(() => loadSaveData().selectedVehicle);
  const [screen, setScreenState] = useState<ScreenId>('menu');
  const [activeLevel, setActiveLevel] = useState<LevelDefinition>(LEVELS[0]);
  const [hud, setHud] = useState<HudSnapshot>(INITIAL_HUD);
  const [result, setResult] = useState<MissionResult | null>(null);
  const [dismissRotateHint, setDismissRotateHint] = useState(false);
  const [isPortrait, setIsPortrait] = useState(
    () => typeof window !== 'undefined' && window.innerHeight > window.innerWidth && window.innerWidth < 768
  );

  const saveRef = useRef(save);
  saveRef.current = save;

  const setScreen = useCallback((next: ScreenId) => {
    prevScreenRef.current = screenRef.current;
    screenRef.current = next;
    setScreenState(next);
    engineRef.current?.setScreen(next);
  }, []);

  const updateSave = useCallback((updater: (prev: SaveData) => SaveData) => {
    setSave((prev) => {
      const next = updater(prev);
      persistSaveData(next);
      return next;
    });
  }, []);

  // Initialize Three.js engine once
  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new AmbulanceGameEngine(container, {
      onHudUpdate: (snapshot) => {
        setHud({ ...snapshot });
      },
      onMissionComplete: (res) => {
        updateSave((prev) => {
          const prevBest = prev.bestTimes[res.levelId];
          const isNewBest = prevBest === undefined || res.timeTakenSec < prevBest;
          res.isNewBest = isNewBest;
          const nextUnlock = Math.min(TOTAL_LEVELS, res.level + 1);
          return {
            ...prev,
            coins: prev.coins + res.totalCoinsEarned,
            highestUnlockedLevel: Math.max(prev.highestUnlockedLevel || 1, nextUnlock),
            unlockedLevelIds: prev.unlockedLevelIds.includes(`lvl_${nextUnlock}`)
              ? prev.unlockedLevelIds
              : prev.unlockedLevelIds.length < 30
              ? [...prev.unlockedLevelIds, nextUnlock <= 5 ? `s1_l${nextUnlock}` : `lvl_${nextUnlock}`]
              : prev.unlockedLevelIds,
            bestTimes: isNewBest
              ? { ...prev.bestTimes, [res.levelId]: res.timeTakenSec }
              : prev.bestTimes,
          };
        });
        setResult({ ...res });
        screenRef.current = 'complete';
        setScreenState('complete');
      },
      onMissionFailed: (res) => {
        setResult({ ...res });
        screenRef.current = 'failed';
        setScreenState('failed');
      },
    });

    engine.setAmbulanceModel(saveRef.current.selectedVehicle, saveRef.current.selectedColorId);
    engine.applySettings(
      saveRef.current.settings.volume,
      saveRef.current.settings.muted,
      saveRef.current.settings.steeringSensitivity,
      saveRef.current.settings.overtakeMode
    );
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
    };
  }, [updateSave]);

  // Sync orientation hint on narrow portrait phones
  useEffect(() => {
    const check = () => {
      setIsPortrait(window.innerHeight > window.innerWidth && window.innerWidth < 768);
    };
    window.addEventListener('resize', check);
    window.addEventListener('orientationchange', check);
    return () => {
      window.removeEventListener('resize', check);
      window.removeEventListener('orientationchange', check);
    };
  }, []);

  // Apply customizable UI font size across menus and HUD
  useEffect(() => {
    const scale = Math.max(0.85, Math.min(1.25, save.settings.fontScale || 1));
    document.documentElement.style.fontSize = `${(16 * scale).toFixed(2)}px`;
    return () => {
      document.documentElement.style.fontSize = '16px';
    };
  }, [save.settings.fontScale]);

  // Keyboard controls for desktop testing & play
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.repeat && ['KeyE', 'KeyG', 'KeyQ', 'KeyZ', 'Digit1', 'KeyC', 'KeyP', 'Escape'].includes(e.code)) {
        return;
      }
      const engine = engineRef.current;
      if (!engine) return;

      if (e.code === 'Escape' || e.code === 'KeyP') {
        if (screenRef.current === 'playing') setScreen('paused');
        else if (screenRef.current === 'paused') setScreen('playing');
        return;
      }

      if (screenRef.current !== 'playing') return;

      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          e.preventDefault();
          engine.setControl({ throttle: true });
          break;
        case 'KeyS':
        case 'ArrowDown':
        case 'Space':
          e.preventDefault();
          engine.setControl({ brake: true });
          break;
        case 'KeyA':
        case 'ArrowLeft':
          e.preventDefault();
          engine.setControl({ steerLeft: true });
          break;
        case 'KeyD':
        case 'ArrowRight':
          e.preventDefault();
          engine.setControl({ steerRight: true });
          break;
        case 'KeyE':
          if (hudEngineRef.current) engine.stopEngine();
          else engine.startEngine();
          break;
        case 'KeyG':
        case 'ShiftLeft':
        case 'ShiftRight':
          engine.toggleGear();
          break;
        case 'KeyQ':
          engine.toggleIndicator('left');
          break;
        case 'KeyZ':
          engine.toggleIndicator('right');
          break;
        case 'Digit1':
          engine.toggleSiren();
          break;
        case 'KeyV':
          engine.toggleOvertakeSignal();
          break;
        case 'Digit2':
          engine.setControl({ hornNormal: true });
          break;
        case 'Digit3':
          engine.setControl({ hornAir: true });
          break;
        case 'KeyC':
          engine.cycleCamera();
          break;
        case 'KeyR':
          engine.resetCameraOrbit();
          break;
        case 'KeyF':
          if (hudFuelRef.current.inFuelStation) {
            const spent = engine.refuelToFull(saveRef.current.coins);
            if (spent > 0) updateSave((prev) => ({ ...prev, coins: Math.max(0, prev.coins - spent) }));
          } else if (hudFuelRef.current.fuelPct <= 0.1) {
            const spent = engine.emergencyRefill(saveRef.current.coins);
            if (spent > 0) updateSave((prev) => ({ ...prev, coins: Math.max(0, prev.coins - spent) }));
          }
          break;
        default:
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      const engine = engineRef.current;
      if (!engine) return;
      switch (e.code) {
        case 'KeyW':
        case 'ArrowUp':
          engine.setControl({ throttle: false });
          break;
        case 'KeyS':
        case 'ArrowDown':
        case 'Space':
          engine.setControl({ brake: false });
          break;
        case 'KeyA':
        case 'ArrowLeft':
          engine.setControl({ steerLeft: false });
          break;
        case 'KeyD':
        case 'ArrowRight':
          engine.setControl({ steerRight: false });
          break;
        case 'Digit2':
          engine.setControl({ hornNormal: false });
          break;
        case 'Digit3':
          engine.setControl({ hornAir: false });
          break;
        default:
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [setScreen, updateSave]);

  const hudEngineRef = useRef(false);
  hudEngineRef.current = hud.engineOn;

  const hudFuelRef = useRef({ inFuelStation: false, fuelPct: 100 });
  hudFuelRef.current = { inFuelStation: hud.inFuelStation, fuelPct: hud.fuelPct };

  const handleRefuel = useCallback(() => {
    const spent = engineRef.current?.refuelToFull(saveRef.current.coins) ?? 0;
    if (spent > 0) {
      updateSave((prev) => ({ ...prev, coins: Math.max(0, prev.coins - spent) }));
    }
  }, [updateSave]);

  const handleEmergencyRefill = useCallback(() => {
    const spent = engineRef.current?.emergencyRefill(saveRef.current.coins) ?? 0;
    if (spent > 0) {
      updateSave((prev) => ({ ...prev, coins: Math.max(0, prev.coins - spent) }));
    }
  }, [updateSave]);

  const startLevel = useCallback(
    (level: LevelDefinition) => {
      setPreviewVehicleId(saveRef.current.selectedVehicle);
      engineRef.current?.setAmbulanceModel(
        saveRef.current.selectedVehicle,
        saveRef.current.selectedColorId
      );
      setActiveLevel(level);
      setResult(null);
      screenRef.current = 'playing';
      setScreenState('playing');
      engineRef.current?.sound.unlock();
      engineRef.current?.startMission(level);
    },
    []
  );

  const handleControl = useCallback((partial: Partial<ControlState>) => {
    engineRef.current?.setControl(partial);
  }, []);

  const handleSelectColor = useCallback(
    (colorId: string) => {
      engineRef.current?.setAmbulanceColor(colorId);
      updateSave((prev) => ({ ...prev, selectedColorId: colorId }));
    },
    [updateSave]
  );

  const handlePreviewVehicle = useCallback(
    (vehicleId: VehicleId) => {
      setPreviewVehicleId(vehicleId);
      engineRef.current?.setAmbulanceModel(vehicleId, saveRef.current.selectedColorId);
      if (saveRef.current.ownedVehicles.includes(vehicleId)) {
        updateSave((prev) =>
          prev.selectedVehicle === vehicleId ? prev : { ...prev, selectedVehicle: vehicleId }
        );
      }
    },
    [updateSave]
  );

  const handleBuyOrSelectVehicle = useCallback(
    (vehicleId: VehicleId) => {
      const item = VEHICLE_CATALOG.find((v) => v.id === vehicleId);
      if (!item || !item.availableNow) return;
      setPreviewVehicleId(vehicleId);
      updateSave((prev) => {
        if (prev.ownedVehicles.includes(vehicleId)) {
          engineRef.current?.setAmbulanceModel(vehicleId, prev.selectedColorId);
          return { ...prev, selectedVehicle: vehicleId };
        }
        if (prev.coins < item.price) return prev;
        engineRef.current?.setAmbulanceModel(vehicleId, prev.selectedColorId);
        return {
          ...prev,
          coins: prev.coins - item.price,
          ownedVehicles: [...prev.ownedVehicles, vehicleId],
          selectedVehicle: vehicleId,
        };
      });
    },
    [updateSave]
  );

  const handleUpdateSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      updateSave((prev) => {
        const nextSettings = { ...prev.settings, ...patch };
        engineRef.current?.applySettings(
          nextSettings.volume,
          nextSettings.muted,
          nextSettings.steeringSensitivity,
          nextSettings.overtakeMode
        );
        return { ...prev, settings: nextSettings };
      });
    },
    [updateSave]
  );

  const handleResetSave = useCallback(() => {
    const fresh = clearSaveData();
    setSave(fresh);
    setPreviewVehicleId(fresh.selectedVehicle);
    engineRef.current?.setAmbulanceModel(fresh.selectedVehicle, fresh.selectedColorId);
    engineRef.current?.applySettings(
      fresh.settings.volume,
      fresh.settings.muted,
      fresh.settings.steeringSensitivity,
      fresh.settings.overtakeMode
    );
  }, []);

  return (
    <div className="relative w-full h-dvh overflow-hidden bg-slate-950 touch-game">
      {/* Dedicated isolated WebGL canvas container */}
      <div ref={mountRef} className="fixed inset-0 w-full h-full z-0" />

      {/* Active Gameplay HUD */}
      {screen === 'playing' && (
        <GameHud
          hud={hud}
          totalCoins={save.coins}
          steeringMode={save.settings.steeringMode}
          steeringScale={save.settings.steeringScale}
          showKeyHints={save.settings.showKeyHints}
          onControl={handleControl}
          onStartEngine={() => engineRef.current?.startEngine()}
          onStopEngine={() => engineRef.current?.stopEngine()}
          onToggleGear={(g: GearMode) => engineRef.current?.toggleGear(g)}
          onToggleSiren={() => engineRef.current?.toggleSiren()}
          onToggleOvertakeSignal={() => engineRef.current?.toggleOvertakeSignal()}
          onToggleHeadlights={() => engineRef.current?.toggleHeadlights()}
          onToggleIndicator={(side) => engineRef.current?.toggleIndicator(side)}
          onCycleCamera={() => engineRef.current?.cycleCamera() ?? 'behind'}
          onToggle360={() => engineRef.current?.toggleAutoRotate360()}
          onResetCamera={() => engineRef.current?.resetCameraOrbit()}
          onCycleTimeOfDay={() => engineRef.current?.cycleTimeOfDay()}
          onRefuel={handleRefuel}
          onEmergencyRefill={handleEmergencyRefill}
          onPause={() => setScreen('paused')}
        />
      )}

      {/* Main Menu */}
      {screen === 'menu' && (
        <MainMenu
          save={save}
          previewVehicleId={previewVehicleId}
          currentLevel={save.highestUnlockedLevel || 1}
          onPreviewVehicle={handlePreviewVehicle}
          onUnlockOrSelectVehicle={handleBuyOrSelectVehicle}
          onPlayQuick={() => startLevel(getLevelByNumber(save.highestUnlockedLevel || 1))}
          onOpenLevels={() => setScreen('levels')}
          onOpenGarage={() => setScreen('garage')}
          onOpenSettings={() => setScreen('settings')}
        />
      )}

      {/* Level Select */}
      {screen === 'levels' && (
        <LevelSelect
          save={save}
          onSelectLevel={startLevel}
          onBack={() => setScreen('menu')}
        />
      )}

      {/* Garage (live rotating 3D ambulance + 10 colors + 8 playable vehicle designs) */}
      {screen === 'garage' && (
        <Garage
          save={save}
          previewVehicleId={previewVehicleId}
          onSelectColor={handleSelectColor}
          onPreviewVehicle={handlePreviewVehicle}
          onBuyOrSelectVehicle={handleBuyOrSelectVehicle}
          onOrbitDelta={(dx, dy) => engineRef.current?.setGarageOrbitDelta(dx, dy)}
          onBack={() => {
            setPreviewVehicleId(saveRef.current.selectedVehicle);
            engineRef.current?.setAmbulanceModel(
              saveRef.current.selectedVehicle,
              saveRef.current.selectedColorId
            );
            setScreen('menu');
          }}
        />
      )}

      {/* Settings */}
      {screen === 'settings' && (
        <SettingsScreen
          settings={save.settings}
          onUpdate={handleUpdateSettings}
          onResetSave={handleResetSave}
          onBack={() => setScreen(prevScreenRef.current === 'paused' ? 'paused' : 'menu')}
        />
      )}

      {/* Pause */}
      {screen === 'paused' && (
        <PauseMenu
          onResume={() => setScreen('playing')}
          onRestart={() => startLevel(activeLevel)}
          onOpenSettings={() => setScreen('settings')}
          onMainMenu={() => setScreen('menu')}
        />
      )}

      {/* Mission Complete / Failed */}
      {(screen === 'complete' || screen === 'failed') && result && (
        <MissionResultScreen
          result={result}
          onReplay={() => startLevel(activeLevel)}
          onNextLevel={
            result.success && result.level < TOTAL_LEVELS
              ? () => startLevel(getLevelByNumber(result.level + 1))
              : undefined
          }
          onMenu={() => setScreen('menu')}
        />
      )}

      {/* Friendly Landscape Recommendation on narrow portrait phones */}
      {isPortrait && !dismissRotateHint && (
        <div className="fixed inset-x-3 bottom-3 z-50 px-3.5 py-2.5 rounded-xl bg-slate-950/94 border border-amber-400/50 text-amber-100 text-xs flex items-center justify-between gap-3 shadow-2xl">
          <span>Rotate your phone to landscape mode for the best driving layout.</span>
          <button
            type="button"
            onClick={() => setDismissRotateHint(true)}
            className="px-2.5 py-1 rounded bg-amber-400 text-slate-950 font-bold whitespace-nowrap cursor-pointer"
          >
            OK
          </button>
        </div>
      )}
    </div>
  );
}

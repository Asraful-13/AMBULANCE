import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  Coins,
  Lock,
  Play,
  RotateCcw,
  Settings,
  ShieldCheck,
  Trophy,
  Volume2,
  VolumeX,
  Wrench,
} from 'lucide-react';
import {
  AMBULANCE_COLORS,
  GameSettings,
  LEVELS,
  LevelDefinition,
  MissionResult,
  SaveData,
  StageNumber,
  VEHICLE_CATALOG,
  VehicleId,
} from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

/* ── Main Menu ──────────────────────────────────────────────────────── */

interface MainMenuProps {
  coins: number;
  onPlayQuick: () => void;
  onOpenLevels: () => void;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
}

export function MainMenu({
  coins,
  onPlayQuick,
  onOpenLevels,
  onOpenGarage,
  onOpenSettings,
}: MainMenuProps) {
  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-5 sm:p-8 pointer-events-none">
      {/* Top row: Brand + Coins */}
      <div className="flex items-start justify-between">
        <div className="px-3.5 py-2.5 rounded-2xl bg-slate-950/84 border border-white/15 flex items-center gap-3.5 pointer-events-auto shadow-xl">
          <img
            src="/ambulance-101-icon.jpg"
            alt="Ambulance 101"
            referrerPolicy="no-referrer"
            className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl object-cover border border-red-400/50 shadow-md shrink-0"
          />
          <div>
            <div className="text-[11px] font-semibold text-red-400 tracking-wide">
              Emergency Rescue Simulator
            </div>
            <h1 className="font-display text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight mt-0.5">
              Ambulance 101
            </h1>
          </div>
        </div>
        <div className="flex items-center gap-2 pointer-events-auto">
          <PWAInstallButton />
          <div className="px-3.5 py-2 rounded-xl bg-slate-950/86 border border-white/15 flex items-center gap-2">
            <Coins className="w-5 h-5 text-amber-400" />
            <span className="font-display text-lg font-bold tabular-nums text-amber-300">{coins}</span>
          </div>
        </div>
      </div>

      {/* Bottom action cluster — keeps 3D ambulance in full center view */}
      <div className="flex flex-wrap items-center justify-between gap-3 pointer-events-auto">
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={onPlayQuick}
            className="h-12 px-7 rounded-xl bg-red-600 hover:bg-red-500 active:scale-95 text-white font-display text-lg font-bold flex items-center gap-2 shadow-xl transition cursor-pointer whitespace-nowrap"
          >
            <Play className="w-5 h-5 fill-current" />
            <span>Play Level 1</span>
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            className="h-12 px-5 rounded-xl bg-slate-950/88 hover:bg-slate-800 active:scale-95 border border-white/20 text-white font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
          >
            <span>Levels</span>
          </button>

          <button
            type="button"
            onClick={onOpenGarage}
            className="h-12 px-5 rounded-xl bg-slate-950/88 hover:bg-slate-800 active:scale-95 border border-white/20 text-white font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
          >
            <Wrench className="w-4 h-4 text-amber-400" />
            <span>Garage</span>
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className="h-12 px-4 rounded-xl bg-slate-950/88 hover:bg-slate-800 active:scale-95 border border-white/20 text-white font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-4 h-4 text-sky-300" />
            <span>Settings</span>
          </button>
        </div>

        <div className="text-xs text-slate-200 bg-slate-950/75 border border-white/10 px-3 py-1.5 rounded-lg">
          Best in landscape · Multi-touch &amp; Keyboard supported
        </div>
      </div>
    </div>
  );
}

/* ── Level Select ───────────────────────────────────────────────────── */

interface LevelSelectProps {
  save: SaveData;
  onSelectLevel: (level: LevelDefinition) => void;
  onBack: () => void;
}

const STAGE_META: Record<StageNumber, { title: string; vehicle: string; note: string }> = {
  1: { title: 'Stage 1 · City Ambulance', vehicle: '4-Wheeler · Light Traffic', note: 'Level 1 ready to play' },
  2: { title: 'Stage 2 · Heavy Rescue', vehicle: '10-Wheeler · Heavy Traffic', note: 'Next build phase' },
  3: { title: 'Stage 3 · Air Ambulance', vehicle: 'Helicopter · Rooftop Helipads', note: 'Next build phase' },
};

export function LevelSelect({ save, onSelectLevel, onBack }: LevelSelectProps) {
  const [stage, setStage] = useState<StageNumber>(1);
  const stageLevels = LEVELS.filter((l) => l.stage === stage);
  const meta = STAGE_META[stage];

  return (
    <div className="fixed inset-0 z-20 flex flex-col p-4 sm:p-6 bg-slate-950/78">
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-3 rounded-lg bg-slate-900 border border-white/20 text-white flex items-center gap-1.5 text-sm font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <h2 className="font-display text-2xl font-bold text-white">Select Mission</h2>
        </div>

        <div className="px-3 py-1.5 rounded-lg bg-slate-900 border border-white/15 flex items-center gap-1.5">
          <Coins className="w-4 h-4 text-amber-400" />
          <span className="font-display font-bold tabular-nums text-amber-300">{save.coins}</span>
        </div>
      </div>

      {/* Stage selector tabs */}
      <div className="flex items-center gap-2 mb-3 overflow-x-auto">
        {([1, 2, 3] as StageNumber[]).map((st) => (
          <button
            key={st}
            type="button"
            onClick={() => setStage(st)}
            className={`px-4 py-2 rounded-lg text-sm font-semibold whitespace-nowrap border transition cursor-pointer ${
              stage === st
                ? 'bg-red-600 border-red-400 text-white'
                : 'bg-slate-900 border-white/15 text-slate-300 hover:bg-slate-800'
            }`}
          >
            Stage {st}
          </button>
        ))}
        <span className="text-xs text-slate-300 pl-2 whitespace-nowrap">
          {meta.vehicle} · {meta.note}
        </span>
      </div>

      {/* Grid of 5 levels */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 overflow-y-auto pb-4">
        {stageLevels.map((lvl) => {
          const playable = lvl.availableNow && save.unlockedLevelIds.includes(lvl.id);
          const best = save.bestTimes[lvl.id];
          return (
            <button
              key={lvl.id}
              type="button"
              disabled={!playable}
              onClick={() => playable && onSelectLevel(lvl)}
              className={`text-left p-4 rounded-xl border flex flex-col justify-between gap-3 transition ${
                playable
                  ? 'bg-slate-900/95 border-emerald-400/60 hover:bg-slate-800 cursor-pointer shadow-lg'
                  : 'bg-slate-900/65 border-white/10 opacity-65 cursor-not-allowed'
              }`}
            >
              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <span>Level {lvl.level}</span>
                  {!playable && <Lock className="w-3.5 h-3.5" />}
                  {playable && <span className="text-emerald-400 font-semibold">Playable</span>}
                </div>
                <div className="font-display text-lg font-bold text-white leading-tight">{lvl.title}</div>
                <p className="text-xs text-slate-300 mt-1.5 leading-snug">{lvl.description}</p>
              </div>
              <div className="pt-2 border-t border-white/10 flex items-center justify-between text-xs tabular-nums">
                <span className="text-amber-300 font-semibold">{lvl.baseReward} coins</span>
                <span className="text-slate-400">{best ? `Best ${best}s` : `${lvl.timeLimitSec}s limit`}</span>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ── Garage ─────────────────────────────────────────────────────────── */

interface GarageProps {
  save: SaveData;
  onSelectColor: (colorId: string) => void;
  onBuyOrSelectVehicle: (vehicleId: VehicleId) => void;
  onOrbitDelta: (dxRadians: number, dyRadians?: number) => void;
  onBack: () => void;
}

export function Garage({
  save,
  onSelectColor,
  onBuyOrSelectVehicle,
  onOrbitDelta,
  onBack,
}: GarageProps) {
  const dragPosRef = useRef<{ x: number; y: number } | null>(null);

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-5 pointer-events-none">
      {/* Top header */}
      <div className="flex items-center justify-between pointer-events-auto">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="h-10 px-3 rounded-lg bg-slate-950/88 border border-white/20 text-white flex items-center gap-1.5 text-sm font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div className="px-3 py-1.5 rounded-lg bg-slate-950/82 border border-white/15">
            <h2 className="font-display text-lg font-bold text-white leading-none">Garage</h2>
          </div>
        </div>
        <div className="px-3.5 py-1.5 rounded-lg bg-slate-950/88 border border-white/15 flex items-center gap-1.5">
          <Coins className="w-4 h-4 text-amber-400" />
          <span className="font-display font-bold tabular-nums text-amber-300">{save.coins}</span>
        </div>
      </div>

      {/* Drag area over live 3D ambulance preview */}
      <div
        className="flex-1 pointer-events-auto touch-game cursor-grab active:cursor-grabbing"
        onPointerDown={(e) => {
          dragPosRef.current = { x: e.clientX, y: e.clientY };
          e.currentTarget.setPointerCapture(e.pointerId);
        }}
        onPointerMove={(e) => {
          if (dragPosRef.current === null) return;
          const dx = e.clientX - dragPosRef.current.x;
          const dy = e.clientY - dragPosRef.current.y;
          dragPosRef.current = { x: e.clientX, y: e.clientY };
          onOrbitDelta(-dx * 0.009, dy * 0.006);
        }}
        onPointerUp={() => {
          dragPosRef.current = null;
        }}
        onPointerCancel={() => {
          dragPosRef.current = null;
        }}
      />

      {/* Bottom customization dock: 10 Colors + Vehicle Unlocks */}
      <div className="pointer-events-auto bg-slate-950/90 border border-white/15 rounded-xl p-3.5 sm:p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        {/* Paint Swatches */}
        <div>
          <div className="text-xs font-semibold text-slate-300 mb-2">
            Ambulance Color ({AMBULANCE_COLORS.length} options)
          </div>
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            {AMBULANCE_COLORS.map((c) => {
              const active = save.selectedColorId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  title={c.name}
                  onClick={() => onSelectColor(c.id)}
                  className={`w-9 h-9 rounded-lg border-2 shrink-0 flex items-center justify-center transition cursor-pointer ${
                    active ? 'border-amber-400 scale-105' : 'border-white/25 hover:border-white/60'
                  }`}
                  style={{ backgroundColor: c.hex }}
                >
                  {active && (
                    <Check
                      className="w-4 h-4 stroke-[3]"
                      style={{ color: c.id === 'rescue_white' || c.id === 'safety_yellow' ? '#0f172a' : '#fff' }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Vehicles */}
        <div className="flex items-center gap-2 overflow-x-auto">
          {VEHICLE_CATALOG.map((v) => {
            const owned = save.ownedVehicles.includes(v.id);
            const selected = save.selectedVehicle === v.id;
            const canAfford = save.coins >= v.price;
            return (
              <button
                key={v.id}
                type="button"
                disabled={!v.availableNow}
                onClick={() => v.availableNow && onBuyOrSelectVehicle(v.id)}
                className={`min-w-[148px] px-3 py-2 rounded-lg border text-left transition ${
                  selected
                    ? 'bg-emerald-950/85 border-emerald-400 text-white'
                    : v.availableNow
                    ? 'bg-slate-900 border-white/20 text-white hover:bg-slate-800 cursor-pointer'
                    : 'bg-slate-900/65 border-white/10 text-slate-400 cursor-not-allowed'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold">Stage {v.stage}</span>
                  {!v.availableNow && <Lock className="w-3 h-3" />}
                </div>
                <div className="flex items-center gap-2 mt-1">
                  {v.id === 'ambulance_4w' && (
                    <img
                      src="/assets/aistudio/image_b043c2af.png"
                      alt="Ambulance Van"
                      className="w-12 h-9 object-contain rounded bg-white/95 p-0.5 shrink-0"
                    />
                  )}
                  <div className="min-w-0">
                    <div className="font-display text-sm font-bold leading-tight truncate">{v.name}</div>
                    <div className="text-[11px] mt-0.5 tabular-nums opacity-85">
                      {selected
                        ? 'Equipped'
                        : owned
                        ? 'Select'
                        : !v.availableNow
                        ? `${v.price} coins · Soon`
                        : canAfford
                        ? `Buy · ${v.price}`
                        : `${v.price} coins`}
                    </div>
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ── Settings ───────────────────────────────────────────────────────── */

interface SettingsScreenProps {
  settings: GameSettings;
  onUpdate: (next: Partial<GameSettings>) => void;
  onResetSave: () => void;
  onBack: () => void;
}

export function SettingsScreen({ settings, onUpdate, onResetSave, onBack }: SettingsScreenProps) {
  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-slate-950/78">
      <div className="w-full max-w-md rounded-xl bg-slate-900 border border-white/15 p-5 shadow-2xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display text-2xl font-bold text-white">Settings</h2>
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3 rounded-lg bg-slate-800 hover:bg-slate-700 text-sm font-semibold text-white cursor-pointer"
          >
            Done
          </button>
        </div>

        <div className="space-y-4">
          {/* Steering Option (3 modes: Normal Steering Wheel · Arrow Buttons · Mobile Tilt) */}
          <div>
            <div className="text-sm font-semibold text-slate-200 mb-2">Steering Control</div>
            <div className="grid grid-cols-3 gap-2">
              <button
                type="button"
                onClick={() => onUpdate({ steeringMode: 'wheel' })}
                className={`py-2.5 px-2 rounded-lg border text-xs font-semibold cursor-pointer leading-tight ${
                  settings.steeringMode === 'wheel'
                    ? 'bg-red-600 border-red-400 text-white shadow'
                    : 'bg-slate-800 border-white/15 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Normal Steering
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ steeringMode: 'buttons' })}
                className={`py-2.5 px-2 rounded-lg border text-xs font-semibold cursor-pointer leading-tight ${
                  settings.steeringMode === 'buttons'
                    ? 'bg-red-600 border-red-400 text-white shadow'
                    : 'bg-slate-800 border-white/15 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Arrow Buttons
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ steeringMode: 'tilt' })}
                className={`py-2.5 px-2 rounded-lg border text-xs font-semibold cursor-pointer leading-tight ${
                  settings.steeringMode === 'tilt'
                    ? 'bg-red-600 border-red-400 text-white shadow'
                    : 'bg-slate-800 border-white/15 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Mobile Tilt
              </button>
            </div>
          </div>

          {/* Volume */}
          <div>
            <div className="flex items-center justify-between text-sm text-slate-200 mb-1.5">
              <span className="font-semibold">Sound Effects Volume</span>
              <button
                type="button"
                onClick={() => onUpdate({ muted: !settings.muted })}
                className="flex items-center gap-1 text-xs font-semibold text-amber-300 cursor-pointer"
              >
                {settings.muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                <span>{settings.muted ? 'Muted' : `${Math.round(settings.volume * 100)}%`}</span>
              </button>
            </div>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={settings.volume}
              onChange={(e) => onUpdate({ volume: Number(e.target.value), muted: false })}
              className="game-slider w-full"
            />
          </div>

          {/* Sensitivity */}
          <div>
            <div className="flex items-center justify-between text-sm text-slate-200 mb-1.5">
              <span className="font-semibold">Steering Sensitivity</span>
              <span className="font-display tabular-nums text-xs text-slate-300">
                {settings.steeringSensitivity.toFixed(1)}×
              </span>
            </div>
            <input
              type="range"
              min={0.6}
              max={1.5}
              step={0.1}
              value={settings.steeringSensitivity}
              onChange={(e) => onUpdate({ steeringSensitivity: Number(e.target.value) })}
              className="game-slider w-full"
            />
          </div>

          {/* Reset local progress */}
          <div className="pt-3 border-t border-white/10 flex items-center justify-between">
            <span className="text-xs text-slate-400">Saved locally on this device</span>
            <button
              type="button"
              onClick={onResetSave}
              className="text-xs font-semibold text-red-400 hover:text-red-300 cursor-pointer"
            >
              Reset Progress
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Pause ──────────────────────────────────────────────────────────── */

interface PauseMenuProps {
  onResume: () => void;
  onRestart: () => void;
  onOpenSettings: () => void;
  onMainMenu: () => void;
}

export function PauseMenu({ onResume, onRestart, onOpenSettings, onMainMenu }: PauseMenuProps) {
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/75">
      <div className="w-full max-w-xs rounded-xl bg-slate-900 border border-white/20 p-5 flex flex-col gap-2.5 shadow-2xl">
        <h2 className="font-display text-2xl font-bold text-white text-center mb-1">Paused</h2>
        <button
          type="button"
          onClick={onResume}
          className="h-11 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
        >
          Resume
        </button>
        <button
          type="button"
          onClick={onRestart}
          className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>Restart Mission</span>
        </button>
        <button
          type="button"
          onClick={onOpenSettings}
          className="h-11 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
        >
          Settings
        </button>
        <button
          type="button"
          onClick={onMainMenu}
          className="h-11 rounded-lg bg-slate-950 border border-white/15 hover:bg-slate-800 text-slate-200 font-semibold cursor-pointer"
        >
          Main Menu
        </button>
      </div>
    </div>
  );
}

/* ── Mission Complete / Failed ──────────────────────────────────────── */

interface ResultScreenProps {
  result: MissionResult;
  onReplay: () => void;
  onMenu: () => void;
}

export function MissionResultScreen({ result, onReplay, onMenu }: ResultScreenProps) {
  const isWin = result.success;
  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-slate-950/80">
      <div className="w-full max-w-md rounded-xl bg-slate-900 border border-white/20 p-5 shadow-2xl">
        <div className="flex items-center gap-3 mb-3">
          <div
            className={`w-12 h-12 rounded-xl flex items-center justify-center ${
              isWin ? 'bg-emerald-500/20 text-emerald-400' : 'bg-red-500/20 text-red-400'
            }`}
          >
            {isWin ? (
              <Trophy className="w-7 h-7" />
            ) : result.failReason === 'accident' ? (
              <AlertTriangle className="w-7 h-7" />
            ) : (
              <ShieldCheck className="w-7 h-7" />
            )}
          </div>
          <div>
            <div className="text-xs text-slate-400">
              Ambulance 101 · Stage {result.stage} · Level {result.level}
            </div>
            <h2 className="font-display text-2xl font-bold text-white leading-none">
              {isWin ? 'Mission Complete' : result.failReason === 'accident' ? 'Game Over' : 'Mission Failed'}
            </h2>
          </div>
        </div>

        {!isWin && (
          <p className="text-sm text-red-200 mb-3">
            {result.failReason === 'accident'
              ? 'Accident! Drive carefully and try again.'
              : result.failReason === 'time_up'
              ? 'Time ran out before reaching the hospital bay.'
              : 'Patient health dropped to zero due to collisions or red light penalties.'}
          </p>
        )}

        <div className="space-y-1.5 text-sm border-y border-white/10 py-3 my-3 tabular-nums">
          <div className="flex justify-between">
            <span className="text-slate-300">Time Taken</span>
            <span className="font-display font-bold text-white">{result.timeTakenSec}s</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-300">Patient Health</span>
            <span className="font-display font-bold text-white">{result.patientHealth}%</span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-300">Crashes / Red Lights</span>
            <span className="font-display font-bold text-white">
              {result.crashes} / {result.redLightsRun}
            </span>
          </div>
          {isWin && (
            <>
              <div className="flex justify-between pt-1.5 border-t border-white/10">
                <span className="text-slate-300">Base Reward</span>
                <span className="text-amber-300 font-semibold">+{result.baseReward}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-300 flex items-center gap-1.5">
                  Speed Bonus
                  {result.speedTier && (
                    <span className="text-[11px] font-bold text-emerald-300 bg-emerald-500/15 border border-emerald-400/30 rounded px-1.5 py-0.5">
                      {result.speedTier}
                    </span>
                  )}
                </span>
                <span className="text-emerald-300 font-bold">+{result.speedBonus}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-300">Safe Driving Bonus</span>
                <span className="text-emerald-300 font-semibold">+{result.safeBonus}</span>
              </div>
              {result.penalties > 0 && (
                <div className="flex justify-between">
                  <span className="text-slate-300">Penalties</span>
                  <span className="text-red-400 font-semibold">-{result.penalties}</span>
                </div>
              )}
              <div className="flex justify-between pt-2 border-t border-white/15 text-base font-bold">
                <span className="text-white">Total Coins Earned</span>
                <span className="font-display text-amber-300 flex items-center gap-1">
                  <Coins className="w-4 h-4" />+{result.totalCoinsEarned}
                </span>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onReplay}
            className="flex-1 h-11 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
          >
            {isWin ? 'Play Again' : 'Try Again'}
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="flex-1 h-11 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
          >
            Main Menu
          </button>
        </div>
      </div>
    </div>
  );
}

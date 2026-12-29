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
  LEVEL_TIERS,
  LevelDefinition,
  MissionResult,
  SaveData,
  TOTAL_LEVELS,
  VEHICLE_CATALOG,
  VehicleId,
  getLevelByNumber,
} from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

/* ── Main Menu ──────────────────────────────────────────────────────── */

interface MainMenuProps {
  coins: number;
  currentLevel: number;
  onPlayQuick: () => void;
  onOpenLevels: () => void;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
}

export function MainMenu({
  coins,
  currentLevel,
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
            <span>Play Level {currentLevel}</span>
          </button>

          <button
            type="button"
            onClick={onOpenLevels}
            className="h-12 px-5 rounded-xl bg-slate-950/88 hover:bg-slate-800 active:scale-95 border border-white/20 text-white font-semibold flex items-center gap-2 transition cursor-pointer whitespace-nowrap"
          >
            <span>Levels (1000)</span>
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

const LEVELS_PER_PAGE = 25;

function difficultyTone(tierIdx: number): string {
  if (tierIdx <= 1) return 'text-emerald-300';
  if (tierIdx <= 3) return 'text-sky-300';
  if (tierIdx <= 5) return 'text-amber-300';
  if (tierIdx <= 7) return 'text-orange-300';
  return 'text-red-300';
}

export function LevelSelect({ save, onSelectLevel, onBack }: LevelSelectProps) {
  const highest = Math.max(1, Math.min(TOTAL_LEVELS, save.highestUnlockedLevel || 1));
  const initialTier = Math.min(9, Math.floor((highest - 1) / 100));
  const initialPage = Math.floor(((highest - 1) % 100) / LEVELS_PER_PAGE);

  const [tierIdx, setTierIdx] = useState<number>(initialTier);
  const [pageIdx, setPageIdx] = useState<number>(initialPage);
  const [jumpInput, setJumpInput] = useState<string>('');

  const tier = LEVEL_TIERS[tierIdx];
  const startIdx = tierIdx * 100 + pageIdx * LEVELS_PER_PAGE;
  const pageLevels = LEVELS.slice(startIdx, startIdx + LEVELS_PER_PAGE);

  const handleJump = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Math.floor(Number(jumpInput));
    if (!Number.isFinite(num) || num < 1 || num > TOTAL_LEVELS) return;
    const t = Math.min(9, Math.floor((num - 1) / 100));
    const p = Math.floor(((num - 1) % 100) / LEVELS_PER_PAGE);
    setTierIdx(t);
    setPageIdx(p);
    setJumpInput('');
    if (num <= highest) {
      onSelectLevel(getLevelByNumber(num));
    }
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col p-3 sm:p-5 bg-slate-950/88">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3 rounded-lg bg-slate-900 border border-white/20 text-white flex items-center gap-1.5 text-sm font-semibold hover:bg-slate-800 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
          <div>
            <h2 className="font-display text-xl sm:text-2xl font-bold text-white leading-none">
              Select Level (1–{TOTAL_LEVELS})
            </h2>
            <div className="text-[11px] text-emerald-300 font-semibold mt-0.5 tabular-nums">
              Unlocked: {highest} / {TOTAL_LEVELS}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <form onSubmit={handleJump} className="flex items-center gap-1">
            <input
              type="number"
              min={1}
              max={TOTAL_LEVELS}
              value={jumpInput}
              onChange={(e) => setJumpInput(e.target.value)}
              placeholder="Jump #"
              className="w-20 h-9 px-2 rounded-lg bg-slate-900 border border-white/20 text-white text-xs tabular-nums placeholder:text-slate-500 focus:outline-none focus:border-amber-400"
            />
            <button
              type="submit"
              className="h-9 px-2.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-white/15 text-xs font-semibold text-white cursor-pointer"
            >
              Go
            </button>
          </form>
          <div className="h-9 px-3 rounded-lg bg-slate-900 border border-white/15 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-display font-bold tabular-nums text-amber-300">{save.coins}</span>
          </div>
        </div>
      </div>

      {/* 10 Difficulty Tier Tabs (1-100 .. 901-1000) */}
      <div className="flex items-center gap-1.5 mb-2.5 overflow-x-auto pb-1">
        {LEVEL_TIERS.map((t) => {
          const active = t.index === tierIdx;
          const unlocked = highest >= t.start;
          return (
            <button
              key={t.index}
              type="button"
              onClick={() => {
                setTierIdx(t.index);
                setPageIdx(0);
              }}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap border transition cursor-pointer shrink-0 ${
                active
                  ? 'bg-red-600 border-red-400 text-white'
                  : unlocked
                  ? 'bg-slate-900 border-white/20 text-slate-200 hover:bg-slate-800'
                  : 'bg-slate-900/60 border-white/10 text-slate-500 hover:bg-slate-800/70'
              }`}
            >
              {t.start}–{t.end}
            </button>
          );
        })}
      </div>

      {/* Tier Info + Page Selector (4 pages x 25 = 100 levels per tier) */}
      <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5 text-xs">
        <div className="flex items-center gap-2">
          <span className="font-display text-sm font-bold text-white">{tier.name}</span>
          <span className={`font-semibold ${difficultyTone(tierIdx)}`}>· {tier.difficulty}</span>
          <span className="text-slate-400 hidden sm:inline">
            · Levels {startIdx + 1}–{startIdx + pageLevels.length}
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          {[0, 1, 2, 3].map((p) => {
            const pStart = tierIdx * 100 + p * LEVELS_PER_PAGE + 1;
            const pEnd = pStart + LEVELS_PER_PAGE - 1;
            return (
              <button
                key={p}
                type="button"
                onClick={() => setPageIdx(p)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold tabular-nums border cursor-pointer transition ${
                  pageIdx === p
                    ? 'bg-amber-400 text-slate-950 border-amber-300'
                    : 'bg-slate-900 text-slate-300 border-white/15 hover:bg-slate-800'
                }`}
              >
                {pStart}–{pEnd}
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Responsive Grid of 25 Levels */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2 overflow-y-auto pb-4 pr-1">
        {pageLevels.map((lvl) => {
          const unlocked = lvl.level <= highest;
          const isCurrent = lvl.level === highest;
          const best = save.bestTimes[lvl.id];
          const cleared = best !== undefined;
          return (
            <button
              key={lvl.id}
              type="button"
              disabled={!unlocked}
              onClick={() => unlocked && onSelectLevel(lvl)}
              className={`text-left p-2.5 rounded-xl border flex flex-col justify-between gap-1.5 transition ${
                isCurrent
                  ? 'bg-slate-900 border-amber-400 ring-1 ring-amber-400/50 hover:bg-slate-800 cursor-pointer shadow-lg'
                  : cleared
                  ? 'bg-slate-900/95 border-emerald-400/55 hover:bg-slate-800 cursor-pointer'
                  : unlocked
                  ? 'bg-slate-900/90 border-white/20 hover:bg-slate-800 cursor-pointer'
                  : 'bg-slate-900/55 border-white/10 opacity-55 cursor-not-allowed'
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-display text-sm font-bold text-white tabular-nums">
                  L{lvl.level}
                </span>
                {!unlocked ? (
                  <Lock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
                ) : cleared ? (
                  <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                ) : (
                  <span className="text-[10px] font-bold text-amber-300">GO</span>
                )}
              </div>
              <div className="text-[11px] text-slate-300 truncate leading-tight">
                {lvl.recommendedTime === 'night' ? 'Night · ' : ''}
                {lvl.timeLimitSec}s · {lvl.trafficSpeedMult}×
              </div>
              <div className="flex items-center justify-between text-[10px] tabular-nums pt-1 border-t border-white/10">
                <span className="text-amber-300 font-semibold">{lvl.baseReward}c</span>
                <span className={cleared ? 'text-emerald-300' : 'text-slate-400'}>
                  {cleared ? `${best}s` : `${Math.round(lvl.fuelBurnMult * 100)}% fuel`}
                </span>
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
  const steeringPct = Math.round(settings.steeringScale * 100);
  const fontPct = Math.round(settings.fontScale * 100);

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-3 sm:p-4 bg-slate-950/78">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-xl bg-slate-900 border border-white/15 p-4 sm:p-5 shadow-2xl">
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

          {/* Steering Size (Wheel & Arrow Buttons Small / Normal / Large) */}
          <div>
            <div className="flex items-center justify-between text-sm text-slate-200 mb-1.5">
              <span className="font-semibold">Steering Size</span>
              <span className="font-display tabular-nums text-xs text-amber-300 font-bold">
                {steeringPct}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 mb-2">
              {[
                { label: 'Small', value: 0.75 },
                { label: 'Normal', value: 1.0 },
                { label: 'Large', value: 1.35 },
              ].map((preset) => {
                const active = Math.abs(settings.steeringScale - preset.value) < 0.04;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onUpdate({ steeringScale: preset.value })}
                    className={`py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                      active
                        ? 'bg-amber-400 border-amber-200 text-slate-950'
                        : 'bg-slate-800 border-white/15 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <input
              type="range"
              min={0.7}
              max={1.5}
              step={0.05}
              value={settings.steeringScale}
              onChange={(e) => onUpdate({ steeringScale: Number(e.target.value) })}
              className="game-slider w-full"
            />
          </div>

          {/* UI Font / Text Size (Small / Normal / Large) */}
          <div>
            <div className="flex items-center justify-between text-sm text-slate-200 mb-1.5">
              <span className="font-semibold">Game Font Size</span>
              <span className="font-display tabular-nums text-xs text-sky-300 font-bold">
                {fontPct}%
              </span>
            </div>
            <div className="grid grid-cols-3 gap-1.5 mb-2">
              {[
                { label: 'Small', value: 0.85 },
                { label: 'Normal', value: 1.0 },
                { label: 'Large', value: 1.2 },
              ].map((preset) => {
                const active = Math.abs(settings.fontScale - preset.value) < 0.03;
                return (
                  <button
                    key={preset.label}
                    type="button"
                    onClick={() => onUpdate({ fontScale: preset.value })}
                    className={`py-1.5 rounded-lg border text-xs font-semibold cursor-pointer transition ${
                      active
                        ? 'bg-sky-400 border-sky-200 text-slate-950'
                        : 'bg-slate-800 border-white/15 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
            <input
              type="range"
              min={0.85}
              max={1.25}
              step={0.05}
              value={settings.fontScale}
              onChange={(e) => onUpdate({ fontScale: Number(e.target.value) })}
              className="game-slider w-full"
            />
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
  onNextLevel?: () => void;
  onMenu: () => void;
}

export function MissionResultScreen({ result, onReplay, onNextLevel, onMenu }: ResultScreenProps) {
  const isWin = result.success;
  const hasNext = isWin && onNextLevel && result.level < TOTAL_LEVELS;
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
              Ambulance 101 · Level {result.level} / {TOTAL_LEVELS}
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

        <div className="flex items-center gap-2">
          {hasNext && (
            <button
              type="button"
              onClick={onNextLevel}
              className="flex-1 h-11 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold cursor-pointer"
            >
              Next: L{result.level + 1} →
            </button>
          )}
          <button
            type="button"
            onClick={onReplay}
            className="flex-1 h-11 rounded-lg bg-red-600 hover:bg-red-500 text-white font-bold cursor-pointer"
          >
            {isWin ? 'Replay' : 'Try Again'}
          </button>
          <button
            type="button"
            onClick={onMenu}
            className="px-4 h-11 rounded-lg bg-slate-800 hover:bg-slate-700 text-white font-semibold cursor-pointer"
          >
            Menu
          </button>
        </div>
      </div>
    </div>
  );
}

import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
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
  getVehicleSpec,
} from '../game/types';
import { PWAInstallButton } from './PWAInstallButton';

/* ── Main Menu ──────────────────────────────────────────────────────── */

interface MainMenuProps {
  save: SaveData;
  previewVehicleId: VehicleId;
  currentLevel: number;
  onPreviewVehicle: (vehicleId: VehicleId) => void;
  onUnlockOrSelectVehicle: (vehicleId: VehicleId) => void;
  onPlayQuick: () => void;
  onOpenLevels: () => void;
  onOpenGarage: () => void;
  onOpenSettings: () => void;
}

export function MainMenu({
  save,
  previewVehicleId,
  currentLevel,
  onPreviewVehicle,
  onUnlockOrSelectVehicle,
  onPlayQuick,
  onOpenLevels,
  onOpenGarage,
  onOpenSettings,
}: MainMenuProps) {
  const previewIdx = Math.max(
    0,
    VEHICLE_CATALOG.findIndex((v) => v.id === previewVehicleId)
  );
  const currentSpec = VEHICLE_CATALOG[previewIdx] ?? VEHICLE_CATALOG[0];
  const equippedSpec = getVehicleSpec(save.selectedVehicle);
  const isOwned = save.ownedVehicles.includes(currentSpec.id);
  const isEquipped = save.selectedVehicle === currentSpec.id;
  const canAfford = save.coins >= currentSpec.price;

  const stepVehicle = (dir: -1 | 1) => {
    const nextIdx = (previewIdx + dir + VEHICLE_CATALOG.length) % VEHICLE_CATALOG.length;
    onPreviewVehicle(VEHICLE_CATALOG[nextIdx].id);
  };

  return (
    <div className="fixed inset-0 z-20 flex flex-col justify-between p-4 sm:p-6 pointer-events-none">
      {/* Top row: Brand + Points & Settings */}
      <div className="flex items-start justify-between gap-3">
        <div className="px-4 py-2.5 rounded-2xl bg-[#050912]/92 border border-white/15 flex items-center gap-3.5 pointer-events-auto shadow-[0_14px_34px_rgba(0,0,0,0.72),inset_0_1px_0_rgba(255,255,255,0.14)]">
          <img
            src="/ambulance-101-icon.jpg"
            alt="Ambulance 101"
            referrerPolicy="no-referrer"
            className="w-11 h-11 sm:w-13 sm:h-13 rounded-xl object-cover border-2 border-red-500/75 shadow-lg shrink-0"
          />
          <div>
            <div className="text-[11px] font-bold text-red-400 tracking-wider uppercase">
              Emergency Rescue Simulator
            </div>
            <h1 className="font-display text-xl sm:text-3xl font-bold tracking-tight text-white leading-tight">
              Ambulance 101
            </h1>
            <div className="text-[11px] font-medium text-slate-300 tabular-nums">
              Active Unit: {equippedSpec.name} · Level {currentLevel} / {TOTAL_LEVELS}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 pointer-events-auto">
          <PWAInstallButton />
          <div className="h-10 px-3.5 rounded-xl bg-[#050912]/92 border border-amber-400/35 shadow-[0_8px_22px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.12)] flex items-center gap-2">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-display text-base sm:text-lg font-bold tabular-nums text-amber-300">
              {save.coins}
            </span>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="h-10 px-3 rounded-xl bg-[#050912]/94 hover:bg-slate-800 active:scale-95 border border-white/25 text-white font-semibold flex items-center gap-1.5 shadow-[0_8px_20px_rgba(0,0,0,0.6),inset_0_1px_0_rgba(255,255,255,0.14)] transition cursor-pointer whitespace-nowrap"
          >
            <Settings className="w-4 h-4 text-sky-300" />
            <span className="hidden sm:inline text-sm">Settings</span>
          </button>
        </div>
      </div>

      {/* Bottom One-by-One Ambulance Showcase & Dispatch Dock — center 3D viewport stays open */}
      <div className="pointer-events-auto w-full max-w-5xl mx-auto rounded-2xl bg-[#050912]/94 border border-white/18 p-3 sm:p-4 shadow-[0_18px_46px_rgba(0,0,0,0.82),inset_0_1px_0_rgba(255,255,255,0.14)] flex flex-col gap-3">
        {/* Top Dock Row: One-by-One Fleet Stepper & Numbered Selector */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-2.5">
          {/* Left: Prev / Next arrows + Current Design Identity */}
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => stepVehicle(-1)}
              aria-label="Previous ambulance"
              className="w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="font-display text-base sm:text-lg font-bold text-white leading-tight truncate">
                  {String(currentSpec.order).padStart(2, '0')}. {currentSpec.name}
                </span>
                <span
                  className={`text-xs font-semibold whitespace-nowrap ${
                    isEquipped
                      ? 'text-emerald-300'
                      : isOwned
                      ? 'text-sky-300'
                      : canAfford
                      ? 'text-amber-300'
                      : 'text-slate-400'
                  }`}
                >
                  · {isEquipped ? 'Equipped' : isOwned ? 'Unlocked' : `Unlock ${currentSpec.price} Pts`}
                </span>
              </div>
              <div className="text-xs text-slate-300 mt-0.5 truncate tabular-nums">
                {currentSpec.designSummary} · Speed {currentSpec.speedStat} · Handling {currentSpec.handlingStat} · Armor {currentSpec.durabilityStat}
              </div>
            </div>

            <button
              type="button"
              onClick={() => stepVehicle(1)}
              aria-label="Next ambulance"
              className="w-10 h-10 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 border border-white/20 text-white flex items-center justify-center shrink-0 cursor-pointer transition"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>

          {/* Right: Interactive One-by-One Slot Tabs (1 .. 8) */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 shrink-0">
            {VEHICLE_CATALOG.map((v) => {
              const active = v.id === currentSpec.id;
              const unlocked = save.ownedVehicles.includes(v.id);
              return (
                <button
                  key={v.id}
                  type="button"
                  title={`${v.order}. ${v.name}`}
                  onClick={() => onPreviewVehicle(v.id)}
                  className={`h-9 min-w-[36px] px-2 rounded-lg border text-xs font-display font-bold tabular-nums flex items-center justify-center gap-1 transition cursor-pointer shrink-0 ${
                    active
                      ? 'bg-red-600 border-red-300 text-white shadow-[0_0_12px_rgba(220,38,38,0.5)]'
                      : unlocked
                      ? 'bg-slate-900 border-emerald-400/45 text-emerald-200 hover:bg-slate-800'
                      : 'bg-slate-900/70 border-white/15 text-slate-400 hover:bg-slate-800 hover:text-slate-200'
                  }`}
                >
                  <span>{v.order}</span>
                  {!unlocked && <Lock className="w-3 h-3 shrink-0" />}
                </button>
              );
            })}
          </div>
        </div>

        {/* Bottom Dock Row: Dispatch Play / Unlock CTA + Levels (1-1000) + Garage */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-white/12">
          <div className="flex flex-wrap items-center gap-2">
            {isOwned ? (
              <button
                type="button"
                onClick={onPlayQuick}
                className="h-11 px-6 rounded-xl bg-gradient-to-b from-red-500 to-red-700 hover:from-red-400 hover:to-red-600 active:scale-95 border border-red-300/70 text-white font-display text-base sm:text-lg font-bold flex items-center gap-2 shadow-[0_10px_24px_rgba(220,38,38,0.5),inset_0_1px_0_rgba(255,255,255,0.28)] transition cursor-pointer whitespace-nowrap"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>Play Level {currentLevel}</span>
              </button>
            ) : (
              <>
                <button
                  type="button"
                  disabled={!canAfford}
                  onClick={() => onUnlockOrSelectVehicle(currentSpec.id)}
                  className={`h-11 px-5 rounded-xl border font-display text-sm sm:text-base font-bold flex items-center gap-2 transition whitespace-nowrap ${
                    canAfford
                      ? 'bg-gradient-to-b from-amber-400 to-amber-600 hover:from-amber-300 hover:to-amber-500 active:scale-95 border-amber-200 text-slate-950 shadow-[0_8px_20px_rgba(245,158,11,0.4)] cursor-pointer'
                      : 'bg-slate-900 border-white/15 text-slate-400 cursor-not-allowed'
                  }`}
                >
                  <Coins className="w-4 h-4" />
                  <span>
                    {canAfford
                      ? `Unlock · ${currentSpec.price} Pts`
                      : `Need ${currentSpec.price} Pts (${currentSpec.price - save.coins} more)`}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={onPlayQuick}
                  className="h-11 px-4 rounded-xl bg-gradient-to-b from-red-600 to-red-700 hover:from-red-500 hover:to-red-600 active:scale-95 border border-red-400/60 text-white font-semibold text-sm flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
                >
                  <Play className="w-4 h-4 fill-current" />
                  <span>Play L{currentLevel} ({equippedSpec.name})</span>
                </button>
              </>
            )}

            <button
              type="button"
              onClick={onOpenLevels}
              className="h-11 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 border border-white/25 text-white text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <span>Levels (1–{TOTAL_LEVELS})</span>
            </button>

            <button
              type="button"
              onClick={onOpenGarage}
              className="h-11 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 active:scale-95 border border-white/25 text-white text-sm font-semibold flex items-center gap-1.5 transition cursor-pointer whitespace-nowrap"
            >
              <Wrench className="w-4 h-4 text-amber-400" />
              <span>Garage & Colors</span>
            </button>
          </div>

          <div className="hidden lg:block text-xs text-slate-400 whitespace-nowrap">
            Drag to rotate 3D view · Earn points in missions to unlock all 8 ambulances
          </div>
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
    <div className="fixed inset-0 z-20 flex flex-col p-3 sm:p-5 bg-[#040811]/94">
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
              {getVehicleSpec(save.selectedVehicle).name} · Unlocked: {highest} / {TOTAL_LEVELS}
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
  previewVehicleId: VehicleId;
  onSelectColor: (colorId: string) => void;
  onPreviewVehicle: (vehicleId: VehicleId) => void;
  onBuyOrSelectVehicle: (vehicleId: VehicleId) => void;
  onOrbitDelta: (dxRadians: number, dyRadians?: number) => void;
  onBack: () => void;
}

export function Garage({
  save,
  previewVehicleId,
  onSelectColor,
  onPreviewVehicle,
  onBuyOrSelectVehicle,
  onOrbitDelta,
  onBack,
}: GarageProps) {
  const dragPosRef = useRef<{ x: number; y: number } | null>(null);
  const previewIdx = Math.max(
    0,
    VEHICLE_CATALOG.findIndex((v) => v.id === previewVehicleId)
  );
  const previewSpec = VEHICLE_CATALOG[previewIdx] ?? VEHICLE_CATALOG[0];

  const stepGarage = (dir: -1 | 1) => {
    const nextIdx = (previewIdx + dir + VEHICLE_CATALOG.length) % VEHICLE_CATALOG.length;
    onPreviewVehicle(VEHICLE_CATALOG[nextIdx].id);
  };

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
          <div className="px-3 py-1.5 rounded-lg bg-slate-950/88 border border-white/15">
            <h2 className="font-display text-lg font-bold text-white leading-none">
              Garage · {String(previewSpec.order).padStart(2, '0')}. {previewSpec.name}
            </h2>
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

      {/* Bottom customization dock: 10 Colors + 8 Playable Ambulances One-by-One */}
      <div className="pointer-events-auto bg-[#050912]/94 border border-white/15 shadow-[0_14px_34px_rgba(0,0,0,0.75)] rounded-2xl p-3.5 sm:p-4 flex flex-col gap-3">
        {/* Paint Swatches */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 overflow-x-auto pb-0.5">
            <span className="text-xs font-semibold text-slate-300 whitespace-nowrap mr-1">
              Paint:
            </span>
            {AMBULANCE_COLORS.map((c) => {
              const active = save.selectedColorId === c.id;
              return (
                <button
                  key={c.id}
                  type="button"
                  title={c.name}
                  onClick={() => onSelectColor(c.id)}
                  className={`w-8 h-8 rounded-lg border-2 shrink-0 flex items-center justify-center transition cursor-pointer shadow-[inset_0_2px_4px_rgba(255,255,255,0.34),0_4px_10px_rgba(0,0,0,0.45)] ${
                    active ? 'border-amber-300 ring-2 ring-amber-400/50 scale-105' : 'border-white/30 hover:border-white/75'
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

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => stepGarage(-1)}
              aria-label="Previous ambulance design"
              className="h-8 w-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="text-xs font-display font-bold tabular-nums text-slate-200 px-1.5">
              {previewSpec.order} / {VEHICLE_CATALOG.length}
            </span>
            <button
              type="button"
              onClick={() => stepGarage(1)}
              aria-label="Next ambulance design"
              className="h-8 w-8 rounded-lg bg-slate-900 hover:bg-slate-800 border border-white/20 text-white flex items-center justify-center cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* All 8 Playable Ambulance Designs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {VEHICLE_CATALOG.map((v) => {
            const owned = save.ownedVehicles.includes(v.id);
            const selected = save.selectedVehicle === v.id;
            const previewing = previewVehicleId === v.id;
            const canAfford = save.coins >= v.price;
            return (
              <button
                key={v.id}
                type="button"
                onClick={() => {
                  onPreviewVehicle(v.id);
                  if (owned || canAfford) {
                    onBuyOrSelectVehicle(v.id);
                  }
                }}
                className={`min-w-[164px] px-3 py-2 rounded-xl border text-left transition cursor-pointer shrink-0 ${
                  selected
                    ? 'bg-emerald-950/85 border-emerald-400 text-white shadow-[0_0_14px_rgba(16,185,129,0.28)]'
                    : previewing
                    ? 'bg-slate-800 border-amber-400 text-white'
                    : owned
                    ? 'bg-slate-900 border-white/25 text-white hover:bg-slate-800'
                    : 'bg-slate-900/75 border-white/12 text-slate-200 hover:bg-slate-800'
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="font-semibold text-slate-400 tabular-nums">
                    #{String(v.order).padStart(2, '0')} · {v.wheelsLabel}
                  </span>
                  {!owned && <Lock className="w-3 h-3 text-amber-400 shrink-0" />}
                </div>
                <div className="font-display text-sm font-bold leading-tight truncate mt-0.5">
                  {v.name}
                </div>
                <div className="text-[11px] text-slate-300 mt-0.5 tabular-nums">
                  SPD {v.speedStat} · HND {v.handlingStat} · ARM {v.durabilityStat}
                </div>
                <div
                  className={`text-[11px] mt-1 font-semibold tabular-nums ${
                    selected
                      ? 'text-emerald-300'
                      : owned
                      ? 'text-sky-300'
                      : canAfford
                      ? 'text-amber-300'
                      : 'text-slate-400'
                  }`}
                >
                  {selected
                    ? 'Equipped'
                    : owned
                    ? 'Select Unit'
                    : canAfford
                    ? `Unlock · ${v.price} Pts`
                    : `${v.price} Pts`}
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
    <div className="fixed inset-0 z-20 flex items-center justify-center p-3 sm:p-4 bg-[#030710]/88">
      <div className="w-full max-w-md max-h-[92dvh] overflow-y-auto rounded-2xl bg-[#090f1d] border border-white/15 p-4 sm:p-5 shadow-[0_18px_46px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.12)]">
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

          {/* Traffic Lanes & Overtake Assist */}
          <div>
            <div className="flex items-center justify-between text-sm text-slate-200 mb-1.5">
              <span className="font-semibold">Traffic Overtake Assist</span>
              <span className="text-[11px] font-semibold text-emerald-300">
                {settings.overtakeMode === 'auto_yield' ? 'Auto Clear' : 'Siren / Pass'}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdate({ overtakeMode: 'auto_yield' })}
                className={`py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer leading-tight ${
                  settings.overtakeMode === 'auto_yield'
                    ? 'bg-emerald-600 border-emerald-400 text-white shadow'
                    : 'bg-slate-800 border-white/15 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Auto Pull-Aside
              </button>
              <button
                type="button"
                onClick={() => onUpdate({ overtakeMode: 'siren_only' })}
                className={`py-2 px-2.5 rounded-lg border text-xs font-semibold cursor-pointer leading-tight ${
                  settings.overtakeMode === 'siren_only'
                    ? 'bg-sky-600 border-sky-400 text-white shadow'
                    : 'bg-slate-800 border-white/15 text-slate-300 hover:bg-slate-700'
                }`}
              >
                Siren / Pass Only
              </button>
            </div>
            <p className="text-[11px] text-slate-400 mt-1.5 leading-snug">
              Traffic splits across Left &amp; Right lanes; buses and cars pull aside so your ambulance can overtake.
            </p>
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#030710]/86">
      <div className="w-full max-w-xs rounded-2xl bg-[#090f1d] border border-white/18 p-5 flex flex-col gap-2.5 shadow-[0_18px_46px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.12)]">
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
    <div className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#030710]/88">
      <div className="w-full max-w-md rounded-2xl bg-[#090f1d] border border-white/18 p-5 shadow-[0_18px_46px_rgba(0,0,0,0.85),inset_0_1px_0_rgba(255,255,255,0.12)]">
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

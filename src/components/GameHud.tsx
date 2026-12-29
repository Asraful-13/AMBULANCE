import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  ChevronLeft,
  ChevronRight,
  ChevronsUp,
  Coins,
  Fuel,
  Heart,
  Lightbulb,
  Megaphone,
  Moon,
  Navigation,
  OctagonX,
  Pause,
  Power,
  Rotate3d,
  Siren,
  Square,
  Sun,
  Volume2,
} from 'lucide-react';
import { CameraMode, ControlState, GearMode, HudSnapshot, SteeringMode } from '../game/types';
import { Minimap } from './Minimap';
import { SteeringWheel } from './SteeringWheel';
import { TiltSteering } from './TiltSteering';

interface GameHudProps {
  hud: HudSnapshot;
  totalCoins: number;
  steeringMode: SteeringMode;
  steeringScale: number;
  showKeyHints: boolean;
  onControl: (partial: Partial<ControlState>) => void;
  onStartEngine: () => void;
  onStopEngine: () => void;
  onToggleGear: (next: GearMode) => void;
  onToggleSiren: () => void;
  onToggleOvertakeSignal: () => void;
  onToggleHeadlights: () => void;
  onToggleIndicator: (side: 'left' | 'right') => void;
  onCycleCamera: () => CameraMode;
  onToggle360: () => void;
  onResetCamera: () => void;
  onCycleTimeOfDay: () => void;
  onRefuel: () => void;
  onEmergencyRefill: () => void;
  onPause: () => void;
}

function formatTimer(sec: number): string {
  const s = Math.max(0, Math.ceil(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${m}:${rem.toString().padStart(2, '0')}`;
}

export function GameHud({
  hud,
  totalCoins,
  steeringMode,
  steeringScale,
  showKeyHints,
  onControl,
  onStartEngine,
  onStopEngine,
  onToggleGear,
  onToggleSiren,
  onToggleOvertakeSignal,
  onToggleHeadlights,
  onToggleIndicator,
  onCycleCamera,
  onToggle360,
  onResetCamera,
  onCycleTimeOfDay,
  onRefuel,
  onEmergencyRefill,
  onPause,
}: GameHudProps) {
  const bindHold = (key: 'throttle' | 'brake' | 'steerLeft' | 'steerRight' | 'hornNormal' | 'hornAir') => ({
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      onControl({ [key]: true });
    },
    onPointerUp: (e: React.PointerEvent<HTMLButtonElement>) => {
      e.preventDefault();
      onControl({ [key]: false });
    },
    onPointerCancel: () => {
      onControl({ [key]: false });
    },
  });

  const healthColor =
    hud.patientHealth > 60
      ? 'bg-gradient-to-r from-emerald-600 to-emerald-400'
      : hud.patientHealth > 30
      ? 'bg-gradient-to-r from-amber-600 to-amber-400'
      : 'bg-gradient-to-r from-red-700 to-red-500';
  const fuelPctRounded = Math.round(Math.max(0, Math.min(100, hud.fuelPct)));
  const fuelColor =
    hud.fuelPct > 50
      ? 'bg-gradient-to-r from-emerald-600 to-emerald-400'
      : hud.fuelPct >= 20
      ? 'bg-gradient-to-r from-amber-600 to-amber-400'
      : 'bg-gradient-to-r from-red-700 to-red-500';
  const cameraLabel = hud.cameraMode === 'behind' ? 'Behind' : hud.cameraMode === 'driver' ? 'Driver' : 'Top';

  return (
    <div className="pointer-events-none fixed inset-0 z-10 safe-hud flex flex-col justify-between">
      {/* TOP BAR: Mini-map · Objective/Timer/Health · Coins/Cam/Pause */}
      <div className="flex items-start justify-between gap-2">
        {/* Top-Left: Mini-map */}
        <div className="pointer-events-auto">
          <Minimap hud={hud} />
        </div>

        {/* Top-Center: Direction Arrow + Timer + Patient Health */}
        <div className="flex flex-col items-center gap-1.5 min-w-0">
          <div className="flex items-center gap-2.5 sm:gap-3.5 px-3.5 py-1.5 rounded-xl bg-[#060b14]/94 border border-white/15 shadow-[0_10px_28px_rgba(0,0,0,0.65),inset_0_1px_0_rgba(255,255,255,0.12)]">
            {/* Rotating Direction Arrow + Mission Phase */}
            <div className="flex items-center gap-1.5">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center border ${
                  hud.phase === 'to_hospital' || hud.phase === 'dropping_off'
                    ? 'bg-red-900/65 border-red-400/75 text-red-300 shadow-[0_0_10px_rgba(220,38,38,0.45)]'
                    : 'bg-emerald-900/65 border-emerald-400/75 text-emerald-300 shadow-[0_0_10px_rgba(16,185,129,0.4)]'
                }`}
              >
                <Navigation
                  className="w-4 h-4 fill-current"
                  style={{ transform: `rotate(${hud.targetBearingDeg}deg)` }}
                />
              </div>
              <span
                className={`hidden sm:inline-block text-[10px] font-bold tracking-wider uppercase px-1.5 py-0.5 rounded border ${
                  hud.phase === 'to_hospital' || hud.phase === 'dropping_off'
                    ? 'bg-red-950/90 border-red-500/45 text-red-300'
                    : 'bg-emerald-950/90 border-emerald-500/45 text-emerald-300'
                }`}
              >
                {hud.phase === 'to_hospital' || hud.phase === 'dropping_off' ? 'Hospital' : 'Pickup'}
              </span>
            </div>

            {/* Timer & Level */}
            <div className="text-center">
              <div className="text-[10px] text-slate-400 font-semibold leading-none">
                L{hud.levelNumber} · Time
              </div>
              <div
                className={`font-display text-base sm:text-lg font-bold tabular-nums leading-tight ${
                  hud.timeRemainingSec < 25 ? 'text-red-400' : 'text-white'
                }`}
              >
                {formatTimer(hud.timeRemainingSec)}
              </div>
            </div>

            {/* Divider */}
            <div className="w-px h-7 bg-white/15" />

            {/* Patient Health Bar */}
            <div className="w-20 sm:w-28">
              <div className="flex items-center justify-between text-[10px] leading-none mb-1">
                <span className="flex items-center gap-0.5 text-slate-300 font-semibold">
                  <Heart className="w-3 h-3 text-red-500 fill-red-500" />
                  Health
                </span>
                <span className="font-display tabular-nums font-bold text-white">{hud.patientHealth}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-900 border border-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${healthColor}`}
                  style={{ width: `${Math.max(0, Math.min(100, hud.patientHealth))}%` }}
                />
              </div>
            </div>

            {/* Divider */}
            <div className="w-px h-7 bg-white/15" />

            {/* Diesel Fuel Gauge + Time Left */}
            <div className="w-24 sm:w-28">
              <div className="flex items-center justify-between text-[10px] leading-none mb-1 gap-1">
                <span
                  className={`flex items-center gap-0.5 font-semibold ${
                    hud.fuelPct < 20 ? 'text-red-400' : hud.fuelPct < 50 ? 'text-amber-300' : 'text-emerald-300'
                  }`}
                >
                  <Fuel className="w-3 h-3" />
                  Diesel
                </span>
                <span className="font-display tabular-nums font-bold text-white whitespace-nowrap">
                  {fuelPctRounded}% · {formatTimer(hud.fuelTimeLeftSec)}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-900 border border-white/10 overflow-hidden">
                <div
                  className={`h-full transition-all duration-150 ${fuelColor}`}
                  style={{ width: `${fuelPctRounded}%` }}
                />
              </div>
            </div>
          </div>

          {/* Upcoming traffic signal indicator when approaching an intersection */}
          {hud.nearestSignalState && (
            <div
              className={`px-2.5 py-1 rounded-md bg-slate-950/95 flex items-center gap-2 text-[11px] font-bold border ${
                hud.nearestSignalState === 'red'
                  ? 'border-red-500/90 shadow-[0_0_12px_rgba(255,10,10,0.6)]'
                  : hud.nearestSignalState === 'yellow'
                  ? 'border-amber-500/90 shadow-[0_0_12px_rgba(255,170,0,0.55)]'
                  : 'border-emerald-500/90 shadow-[0_0_12px_rgba(0,217,72,0.5)]'
              }`}
            >
              {/* Miniature 3-aspect train-style signal */}
              <div className="flex items-center gap-1 px-1 py-0.5 rounded bg-black border border-white/15">
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    hud.nearestSignalState === 'red' ? 'bg-red-600 shadow-[0_0_8px_#ff0a0a]' : 'bg-red-950/70'
                  }`}
                />
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    hud.nearestSignalState === 'yellow' ? 'bg-amber-400 shadow-[0_0_8px_#ffaa00]' : 'bg-amber-950/70'
                  }`}
                />
                <span
                  className={`w-2.5 h-2.5 rounded-full ${
                    hud.nearestSignalState === 'green' ? 'bg-emerald-500 shadow-[0_0_8px_#00d948]' : 'bg-emerald-950/70'
                  }`}
                />
              </div>
              <span
                className={
                  hud.nearestSignalState === 'red'
                    ? 'text-red-400'
                    : hud.nearestSignalState === 'yellow'
                    ? 'text-amber-300'
                    : 'text-emerald-400'
                }
              >
                {hud.nearestSignalState === 'red' ? 'RED — STOP' : hud.nearestSignalState === 'yellow' ? 'YELLOW' : 'GREEN — GO'}
              </span>
            </div>
          )}
        </div>

        {/* Top-Right: Coins + Camera + Pause */}
        <div className="pointer-events-auto flex items-center gap-1.5 sm:gap-2">
          <div className="px-2.5 py-1.5 rounded-xl bg-[#060b14]/94 border border-amber-400/30 shadow-[0_6px_16px_rgba(0,0,0,0.6)] flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-display text-sm sm:text-base font-bold tabular-nums text-amber-300">
              {totalCoins}
            </span>
          </div>

          <button
            type="button"
            onClick={onCycleTimeOfDay}
            aria-label="Toggle day or night mode"
            className={`h-9 px-2.5 rounded-xl border flex items-center gap-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap active:scale-95 shadow-md ${
              hud.isNight
                ? 'bg-indigo-950/95 border-amber-300/60 text-amber-200'
                : 'bg-[#060b14]/94 hover:bg-slate-800 border-white/20 text-amber-300'
            }`}
          >
            {hud.isNight ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            <span className="hidden sm:inline">
              {hud.timeOfDayMode === 'auto' ? 'Auto' : hud.timeOfDayMode === 'night' ? 'Night' : 'Day'}
            </span>
          </button>

          <button
            type="button"
            onClick={hud.cameraRotated && !hud.autoRotate360 ? onResetCamera : onToggle360}
            aria-label={hud.cameraRotated && !hud.autoRotate360 ? 'Reset 360 camera' : 'Toggle 360 degree rotation'}
            className={`h-9 px-2.5 rounded-xl border flex items-center gap-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap active:scale-95 shadow-md ${
              hud.autoRotate360
                ? 'bg-sky-700 border-sky-300 text-white'
                : hud.cameraRotated
                ? 'bg-amber-500 border-amber-200 text-slate-950'
                : 'bg-[#060b14]/94 hover:bg-slate-800 border-white/20 text-sky-200'
            }`}
          >
            <Rotate3d className="w-4 h-4" />
            <span className="hidden sm:inline">
              {hud.autoRotate360 ? 'Stop 360°' : hud.cameraRotated ? 'Reset' : '360°'}
            </span>
          </button>

          <button
            type="button"
            onClick={onCycleCamera}
            aria-label="Switch camera view"
            className="h-9 px-2.5 rounded-xl bg-[#060b14]/94 hover:bg-slate-800 active:scale-95 border border-white/20 text-white flex items-center gap-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap shadow-md"
          >
            <Camera className="w-4 h-4 text-sky-300" />
            <span className="hidden sm:inline">{cameraLabel}</span>
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="w-9 h-9 rounded-xl bg-[#060b14]/94 hover:bg-slate-800 active:scale-95 border border-white/20 text-white flex items-center justify-center transition cursor-pointer shadow-md"
          >
            <Pause className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* CENTER STATUS TOAST / PICKUP PROGRESS BAR (never blocks driving view!) */}
      <div className="flex flex-col items-center gap-1.5 my-auto pointer-events-none">
        {hud.alertText && (
          <div
            className={`px-3.5 py-1.5 rounded-lg text-xs sm:text-sm font-semibold border shadow-lg ${
              hud.alertTone === 'danger'
                ? 'bg-red-950/92 border-red-400/60 text-red-100'
                : hud.alertTone === 'warn'
                ? 'bg-amber-950/92 border-amber-400/60 text-amber-100'
                : 'bg-emerald-950/92 border-emerald-400/60 text-emerald-100'
            }`}
          >
            {hud.alertText}
          </div>
        )}

        {hud.promptText && (
          <div className="px-3 py-1 rounded-lg bg-slate-950/88 border border-white/20 text-xs font-semibold text-white shadow">
            {hud.promptText}
          </div>
        )}

        {hud.zoneProgress > 0 && (
          <div className="w-48 h-2.5 rounded-full bg-slate-900/90 border border-white/25 overflow-hidden shadow">
            <div
              className="h-full bg-emerald-400 transition-all duration-75"
              style={{ width: `${Math.round(hud.zoneProgress * 100)}%` }}
            />
          </div>
        )}

        {/* Petrol Pump Refuel Prompt (interactive button when parked in pump bay) */}
        {hud.inFuelStation && (
          <div className="pointer-events-auto flex flex-col items-center gap-1.5 px-4 py-2.5 rounded-xl bg-slate-950/94 border-2 border-emerald-400/80 shadow-[0_8px_28px_rgba(16,185,129,0.35)]">
            <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-300">
              <Fuel className="w-4 h-4" />
              <span>{hud.fuelStationName ?? 'Petrol Pump'} · Diesel {fuelPctRounded}%</span>
            </div>
            {hud.fuelPct >= 98 ? (
              <div className="px-3 py-1 rounded-lg bg-emerald-900/70 border border-emerald-400/50 text-xs font-bold text-emerald-100">
                Tank Full (100%)
              </div>
            ) : (
              <button
                type="button"
                onClick={onRefuel}
                className="px-4 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-400 active:scale-95 text-slate-950 text-xs sm:text-sm font-bold shadow cursor-pointer flex items-center gap-1.5 transition"
              >
                <Fuel className="w-4 h-4" />
                <span>
                  {totalCoins >= hud.refuelCostCoins
                    ? `Fill Diesel (${hud.refuelCostCoins} coins)`
                    : totalCoins >= 5
                    ? `Add Diesel (${totalCoins} coins)`
                    : `Need ${hud.refuelCostCoins} coins`}
                </span>
              </button>
            )}
          </div>
        )}

        {/* Emergency Refill when stranded at 0% outside a pump */}
        {!hud.inFuelStation && hud.fuelPct <= 0.1 && (
          <div className="pointer-events-auto flex flex-col items-center gap-1.5 px-4 py-2.5 rounded-xl bg-red-950/95 border-2 border-red-400 shadow-[0_8px_24px_rgba(239,68,68,0.45)]">
            <div className="text-xs font-bold text-red-100 flex items-center gap-1.5">
              <Fuel className="w-4 h-4 text-red-300" />
              <span>Out of Diesel! Engine Stopped</span>
            </div>
            <button
              type="button"
              onClick={onEmergencyRefill}
              className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 text-xs font-bold shadow cursor-pointer transition"
            >
              Emergency Diesel (40% · {Math.min(totalCoins, 50)} coins)
            </button>
          </div>
        )}

        {/* Low fuel distance hint to nearest petrol pump */}
        {!hud.inFuelStation && hud.fuelPct > 0.1 && hud.fuelPct < 25 && (
          <div className="px-3 py-1 rounded-lg bg-amber-950/92 border border-amber-400/70 text-[11px] font-bold text-amber-200 flex items-center gap-1.5 shadow">
            <Fuel className="w-3.5 h-3.5 text-amber-400" />
            <span>Nearest Petrol Pump · {hud.nearestFuelDistM}m</span>
          </div>
        )}
      </div>

      {/* BOTTOM CONTROLS: Multi-touch Left (Indicators + Steer) & Right (Engine/Gear/Horns + Pedals) */}
      <div className="flex items-end justify-between gap-2">
        {/* Bottom-Left Zone */}
        <div className="pointer-events-auto flex flex-col items-start gap-2">
          {/* Indicators */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onToggleIndicator('left')}
              aria-label="Left indicator"
              className={`touch-game h-10 px-3 rounded-lg border flex items-center gap-1 text-xs font-bold transition cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] ${
                hud.indicator === 'left' && hud.indicatorBlinkLit
                  ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                  : hud.indicator === 'left'
                  ? 'bg-amber-500/40 border-amber-400 text-amber-200'
                  : 'bg-slate-950/90 border-white/20 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>L</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleIndicator('right')}
              aria-label="Right indicator"
              className={`touch-game h-10 px-3 rounded-lg border flex items-center gap-1 text-xs font-bold transition cursor-pointer shadow-[inset_0_1px_0_rgba(255,255,255,0.18)] ${
                hud.indicator === 'right' && hud.indicatorBlinkLit
                  ? 'bg-amber-400 border-amber-200 text-slate-950 shadow-[0_0_12px_rgba(251,191,36,0.55)]'
                  : hud.indicator === 'right'
                  ? 'bg-amber-500/40 border-amber-400 text-amber-200'
                  : 'bg-slate-950/90 border-white/20 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <span>R</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Steering Option: Wheel · Arrow Buttons · Mobile Tilt */}
          {steeringMode === 'wheel' ? (
            <SteeringWheel scale={steeringScale} onChange={(val) => onControl({ steerWheelValue: val })} />
          ) : steeringMode === 'tilt' ? (
            <TiltSteering onChange={(val) => onControl({ steerWheelValue: val })} />
          ) : (
            (() => {
              const clampedScale = Math.max(0.7, Math.min(1.5, steeringScale));
              const btnPx = Math.round(70 * clampedScale);
              const iconPx = Math.round(32 * clampedScale);
              const gapPx = Math.round(10 * clampedScale);
              return (
                <div className="flex items-center" style={{ gap: `${gapPx}px` }}>
                  <button
                    type="button"
                    aria-label="Steer left"
                    {...bindHold('steerLeft')}
                    style={{ width: `${btnPx}px`, height: `${btnPx}px` }}
                    className="touch-game rounded-xl bg-slate-950/85 active:bg-amber-500/90 active:text-slate-950 border-2 border-white/25 text-white flex items-center justify-center shadow-lg cursor-pointer"
                  >
                    <ArrowLeft style={{ width: `${iconPx}px`, height: `${iconPx}px` }} />
                  </button>
                  <button
                    type="button"
                    aria-label="Steer right"
                    {...bindHold('steerRight')}
                    style={{ width: `${btnPx}px`, height: `${btnPx}px` }}
                    className="touch-game rounded-xl bg-slate-950/85 active:bg-amber-500/90 active:text-slate-950 border-2 border-white/25 text-white flex items-center justify-center shadow-lg cursor-pointer"
                  >
                    <ArrowRight style={{ width: `${iconPx}px`, height: `${iconPx}px` }} />
                  </button>
                </div>
              );
            })()
          )}
        </div>

        {/* Center-Bottom Speedometer Console */}
        <div className="hidden md:flex flex-col items-center px-4 py-2 rounded-xl bg-[#060b14]/94 border border-white/15 shadow-[0_10px_28px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.12)] min-w-[190px]">
          <div className="flex items-baseline gap-1.5">
            <span className="font-display text-3xl font-bold tabular-nums text-white leading-none">
              {hud.speedKmh}
            </span>
            <span className="text-[11px] font-bold tracking-wider text-amber-400">KM/H</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-slate-900 border border-white/10 overflow-hidden mt-1.5">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 via-amber-400 to-red-600 transition-all duration-75"
              style={{ width: `${Math.min(100, Math.round((hud.speedKmh / 140) * 100))}%` }}
            />
          </div>
          {showKeyHints && (
            <div className="text-[10px] text-slate-400 whitespace-nowrap mt-1">
              Drag 360° · Wheel Zoom · R Center · C Cam · WASD/Arrows · E Engine
            </div>
          )}
        </div>

        {/* Bottom-Right Zone: Individual floating round buttons curving along right corner + Motorsport Pedals */}
        <div className="pointer-events-auto flex flex-col items-end gap-2">
          {/* Upper row of individual round buttons right above pedals */}
          <div className="flex items-center gap-2">
            {/* START */}
            <button
              type="button"
              onClick={onStartEngine}
              aria-label="Start engine"
              className={`touch-game w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex flex-col items-center justify-center text-[8px] font-bold leading-none transition cursor-pointer active:scale-90 ${
                hud.engineOn
                  ? 'bg-emerald-500/40 border-emerald-300 text-emerald-100 shadow-[0_0_12px_rgba(16,185,129,0.6),inset_0_1px_0_rgba(255,255,255,0.28)]'
                  : 'bg-emerald-600/95 border-emerald-200 text-white hover:bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.7),inset_0_1px_0_rgba(255,255,255,0.3)]'
              }`}
            >
              <Power className="w-3.5 h-3.5 mb-0.5" />
              <span>START</span>
            </button>

            {/* STOP */}
            <button
              type="button"
              onClick={onStopEngine}
              aria-label="Stop engine"
              className={`touch-game w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex flex-col items-center justify-center text-[8px] font-bold leading-none transition cursor-pointer active:scale-90 ${
                !hud.engineOn
                  ? 'bg-slate-900/95 border-white/20 text-slate-400 shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.14)]'
                  : 'bg-red-800/95 border-red-300 text-red-50 hover:bg-red-700 shadow-[0_4px_14px_rgba(185,28,28,0.5),inset_0_1px_0_rgba(255,255,255,0.25)]'
              }`}
            >
              <Square className="w-3 h-3 fill-current mb-0.5" />
              <span>STOP</span>
            </button>

            {/* LIGHT (Ambulance Headlights ON/OFF) */}
            <button
              type="button"
              onClick={onToggleHeadlights}
              aria-label="Toggle ambulance lights"
              className={`touch-game w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex flex-col items-center justify-center text-[8px] font-bold leading-none transition cursor-pointer active:scale-90 ${
                hud.headlightsOn
                  ? 'bg-amber-400 border-amber-100 text-slate-950 shadow-[0_0_14px_rgba(251,191,36,0.8),inset_0_1px_0_rgba(255,255,255,0.45)]'
                  : 'bg-slate-950/92 border-amber-400/50 text-amber-200 hover:bg-slate-800 shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.16)]'
              }`}
            >
              <Lightbulb className="w-3.5 h-3.5 mb-0.5" />
              <span>LIGHT</span>
            </button>

            {/* PASS (Overtake Lane Clear) */}
            <button
              type="button"
              onClick={onToggleOvertakeSignal}
              aria-label="Toggle overtake clear-lane signal"
              className={`touch-game w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex flex-col items-center justify-center text-[8px] font-bold leading-none cursor-pointer transition active:scale-90 ${
                hud.overtakeSignalOn
                  ? 'bg-sky-500 border-white text-slate-950 shadow-[0_0_16px_rgba(56,189,248,0.9),inset_0_1px_0_rgba(255,255,255,0.45)]'
                  : 'bg-slate-950/92 border-sky-400/65 text-sky-200 hover:bg-slate-800 shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.16)]'
              }`}
            >
              <ChevronsUp className="w-4 h-4 mb-0.5" />
              <span>PASS</span>
            </button>

            {/* SIREN */}
            <button
              type="button"
              onClick={onToggleSiren}
              aria-label="Toggle siren"
              className={`touch-game w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex flex-col items-center justify-center text-[8px] font-bold leading-none cursor-pointer transition active:scale-90 ${
                hud.sirenOn
                  ? 'bg-red-600 border-white text-white shadow-[0_0_18px_rgba(255,0,0,0.95),inset_0_1px_0_rgba(255,255,255,0.35)]'
                  : 'bg-red-950/92 border-red-500/75 text-red-200 hover:bg-red-900 shadow-[0_4px_12px_rgba(0,0,0,0.5),inset_0_1px_0_rgba(255,255,255,0.16)]'
              }`}
            >
              <Siren className="w-4 h-4 mb-0.5" />
              <span>SIREN</span>
            </button>
          </div>

          {/* Lower row: separate round HORN / AIR / D-R beside the 3 metallic pedals */}
          <div className="flex items-end gap-2 sm:gap-2.5">
            {/* Separate round action buttons tucked cleanly on the left of the pedals */}
            <div className="flex items-end gap-2 pb-1">
              <button
                type="button"
                aria-label="Toggle drive or reverse gear"
                onClick={() => onToggleGear(hud.gear === 'D' ? 'R' : 'D')}
                className={`touch-game w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 flex flex-col items-center justify-center leading-none cursor-pointer transition active:scale-90 shadow-[0_4px_12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.38)] ${
                  hud.gear === 'D'
                    ? 'bg-sky-500/95 border-sky-200 text-slate-950'
                    : 'bg-amber-400 border-amber-100 text-slate-950'
                }`}
              >
                <span className="font-display text-sm font-bold leading-none">{hud.gear}</span>
                <span className="text-[7px] font-bold tracking-wide mt-0.5">
                  {hud.gear === 'D' ? 'FWD' : 'REV'}
                </span>
              </button>

              <button
                type="button"
                aria-label="Horn"
                {...bindHold('hornNormal')}
                className="touch-game w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 bg-slate-950/92 active:bg-sky-400 active:text-slate-950 border-sky-400/70 text-sky-200 flex flex-col items-center justify-center text-[8px] font-bold leading-none cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.18)] transition active:scale-90"
              >
                <Volume2 className="w-3.5 h-3.5 mb-0.5" />
                <span>HORN</span>
              </button>

              <button
                type="button"
                aria-label="Air horn"
                {...bindHold('hornAir')}
                className="touch-game w-11 h-11 sm:w-12 sm:h-12 rounded-full border-2 bg-slate-950/92 active:bg-amber-400 active:text-slate-950 border-amber-400/75 text-amber-200 flex flex-col items-center justify-center text-[8px] font-bold leading-none cursor-pointer shadow-[0_4px_12px_rgba(0,0,0,0.55),inset_0_1px_0_rgba(255,255,255,0.18)] transition active:scale-90"
              >
                <Megaphone className="w-3.5 h-3.5 mb-0.5" />
                <span>AIR</span>
              </button>
            </div>

          {/* Stylish Metallic Motorsport Pedals: BRAKE · BACKWARD (REV) · FORWARD (GAS) */}
          <div className="flex items-end gap-2">
            {/* BRAKE Pedal */}
            <button
              type="button"
              aria-label="Brake"
              {...bindHold('brake')}
              className="touch-game w-14 h-[68px] sm:w-[62px] sm:h-[78px] rounded-xl bg-[repeating-linear-gradient(180deg,rgba(127,29,29,0.96)_0px,rgba(127,29,29,0.96)_7px,rgba(69,10,10,0.98)_7px,rgba(69,10,10,0.98)_12px)] active:bg-[repeating-linear-gradient(180deg,#ef4444_0px,#ef4444_7px,#b91c1c_7px,#b91c1c_12px)] border-2 border-red-400/90 shadow-[0_6px_16px_rgba(220,38,38,0.45),inset_0_2px_4px_rgba(255,255,255,0.28)] active:translate-y-0.5 active:scale-95 text-red-50 font-display text-[10px] sm:text-[11px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform"
            >
              <OctagonX className="w-5 h-5 drop-shadow" />
              <span className="tracking-wider drop-shadow">BRAKE</span>
            </button>

            {/* BACKWARD / REVERSE Pedal */}
            <button
              type="button"
              aria-label="Reverse backward"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                onControl({ reversePedal: true, drivePedal: false });
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                onControl({ reversePedal: false });
              }}
              onPointerCancel={() => {
                onControl({ reversePedal: false });
              }}
              className="touch-game w-14 h-[80px] sm:w-[60px] sm:h-[90px] rounded-xl bg-[repeating-linear-gradient(180deg,rgba(146,64,14,0.96)_0px,rgba(146,64,14,0.96)_7px,rgba(69,26,3,0.98)_7px,rgba(69,26,3,0.98)_12px)] active:bg-[repeating-linear-gradient(180deg,#f59e0b_0px,#f59e0b_7px,#b45309_7px,#b45309_12px)] border-2 border-amber-400/90 shadow-[0_6px_16px_rgba(245,158,11,0.4),inset_0_2px_4px_rgba(255,255,255,0.28)] active:translate-y-0.5 active:scale-95 text-amber-50 font-display text-[10px] sm:text-[11px] font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform"
            >
              <ArrowDown className="w-5 h-5 drop-shadow" />
              <span className="tracking-wider drop-shadow">REV</span>
            </button>

            {/* FORWARD / GAS Pedal */}
            <button
              type="button"
              aria-label="Forward accelerator"
              onPointerDown={(e) => {
                e.preventDefault();
                e.currentTarget.setPointerCapture(e.pointerId);
                onControl({ drivePedal: true, reversePedal: false });
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                onControl({ drivePedal: false });
              }}
              onPointerCancel={() => {
                onControl({ drivePedal: false });
              }}
              className="touch-game w-16 h-[96px] sm:w-[70px] sm:h-[112px] rounded-xl bg-[repeating-linear-gradient(180deg,rgba(6,95,70,0.96)_0px,rgba(6,95,70,0.96)_8px,rgba(2,44,34,0.98)_8px,rgba(2,44,34,0.98)_14px)] active:bg-[repeating-linear-gradient(180deg,#10b981_0px,#10b981_8px,#047857_8px,#047857_14px)] border-2 border-emerald-300/95 shadow-[0_8px_20px_rgba(16,185,129,0.5),inset_0_2px_5px_rgba(255,255,255,0.34)] active:translate-y-0.5 active:scale-95 text-emerald-50 font-display text-[11px] sm:text-xs font-bold flex flex-col items-center justify-center gap-1 cursor-pointer transition-transform"
            >
              <ArrowUp className="w-6 h-6 drop-shadow" />
              <span className="tracking-wider drop-shadow">GAS</span>
              <span className="text-[10px] font-sans font-bold text-emerald-200 tabular-nums md:hidden">
                {hud.speedKmh}
              </span>
            </button>
          </div>
          </div>
        </div>
      </div>
    </div>
  );
}

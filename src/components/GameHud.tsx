import React from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Camera,
  ChevronLeft,
  ChevronRight,
  Coins,
  Fuel,
  Heart,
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
  showKeyHints: boolean;
  onControl: (partial: Partial<ControlState>) => void;
  onStartEngine: () => void;
  onStopEngine: () => void;
  onToggleGear: (next: GearMode) => void;
  onToggleSiren: () => void;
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
  showKeyHints,
  onControl,
  onStartEngine,
  onStopEngine,
  onToggleGear,
  onToggleSiren,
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
    hud.patientHealth > 60 ? 'bg-emerald-500' : hud.patientHealth > 30 ? 'bg-amber-400' : 'bg-red-500';
  const fuelPctRounded = Math.round(Math.max(0, Math.min(100, hud.fuelPct)));
  const fuelColor =
    hud.fuelPct > 50
      ? 'bg-emerald-500'
      : hud.fuelPct >= 20
      ? 'bg-amber-400'
      : 'bg-red-500 animate-pulse';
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
          <div className="flex items-center gap-2.5 sm:gap-3.5 px-3 py-1.5 rounded-lg bg-slate-950/88 border border-white/15 shadow-lg">
            {/* Rotating Direction Arrow */}
            <div className="flex items-center gap-1.5">
              <div
                className={`w-7 h-7 rounded-full flex items-center justify-center border ${
                  hud.phase === 'to_hospital' || hud.phase === 'dropping_off'
                    ? 'bg-red-500/20 border-red-400/60 text-red-400'
                    : 'bg-emerald-500/20 border-emerald-400/60 text-emerald-400'
                }`}
              >
                <Navigation
                  className="w-4 h-4 fill-current"
                  style={{ transform: `rotate(${hud.targetBearingDeg}deg)` }}
                />
              </div>
            </div>

            {/* Timer */}
            <div className="text-center">
              <div className="text-[10px] text-slate-400 leading-none">Time</div>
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
                <span className="flex items-center gap-0.5 text-slate-300">
                  <Heart className="w-3 h-3 text-red-400 fill-red-400" />
                  Health
                </span>
                <span className="font-display tabular-nums font-bold text-white">{hud.patientHealth}%</span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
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
                  ডিজেল
                </span>
                <span className="font-display tabular-nums font-bold text-white whitespace-nowrap">
                  {fuelPctRounded}% · {formatTimer(hud.fuelTimeLeftSec)}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-slate-800 overflow-hidden">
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
          <div className="px-2.5 py-1.5 rounded-lg bg-slate-950/88 border border-white/15 flex items-center gap-1.5">
            <Coins className="w-4 h-4 text-amber-400" />
            <span className="font-display text-sm sm:text-base font-bold tabular-nums text-amber-300">
              {totalCoins}
            </span>
          </div>

          <button
            type="button"
            onClick={onCycleTimeOfDay}
            aria-label="Toggle day or night mode"
            className={`h-9 px-2 rounded-lg border flex items-center gap-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap active:scale-95 ${
              hud.isNight
                ? 'bg-indigo-900/90 border-amber-300/60 text-amber-200'
                : 'bg-slate-950/88 hover:bg-slate-800 border-white/20 text-amber-300'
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
            className={`h-9 px-2.5 rounded-lg border flex items-center gap-1 text-xs font-semibold transition cursor-pointer whitespace-nowrap active:scale-95 ${
              hud.autoRotate360
                ? 'bg-sky-600 border-sky-300 text-white'
                : hud.cameraRotated
                ? 'bg-amber-500/90 border-amber-200 text-slate-950'
                : 'bg-slate-950/88 hover:bg-slate-800 border-white/20 text-sky-200'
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
            className="h-9 px-2.5 rounded-lg bg-slate-950/88 hover:bg-slate-800 active:scale-95 border border-white/20 text-white flex items-center gap-1.5 text-xs font-semibold transition cursor-pointer whitespace-nowrap"
          >
            <Camera className="w-4 h-4 text-sky-300" />
            <span className="hidden sm:inline">{cameraLabel}</span>
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            className="w-9 h-9 rounded-lg bg-slate-950/88 hover:bg-slate-800 active:scale-95 border border-white/20 text-white flex items-center justify-center transition cursor-pointer"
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
              <span>{hud.fuelStationName ?? 'পেট্রোল পাম্প'} · ডিজেল {fuelPctRounded}%</span>
            </div>
            {hud.fuelPct >= 98 ? (
              <div className="px-3 py-1 rounded-lg bg-emerald-900/70 border border-emerald-400/50 text-xs font-bold text-emerald-100">
                ডিজেল ফুল আছে (100%)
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
                    ? `ডিজেল ফুল করুন (${hud.refuelCostCoins} টোকেন)`
                    : totalCoins >= 5
                    ? `ডিজেল ভরুন (${totalCoins} টোকেন)`
                    : `টোকেন কম (${hud.refuelCostCoins} লাগবে)`}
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
              <span>ডিজেল শেষ! ইঞ্জিন বন্ধ</span>
            </div>
            <button
              type="button"
              onClick={onEmergencyRefill}
              className="px-4 py-1.5 rounded-lg bg-amber-400 hover:bg-amber-300 active:scale-95 text-slate-950 text-xs font-bold shadow cursor-pointer transition"
            >
              জরুরি ডিজেল নিন (40% · {Math.min(totalCoins, 50)} টোকেন)
            </button>
          </div>
        )}

        {/* Low fuel distance hint to nearest petrol pump */}
        {!hud.inFuelStation && hud.fuelPct > 0.1 && hud.fuelPct < 25 && (
          <div className="px-3 py-1 rounded-lg bg-amber-950/92 border border-amber-400/70 text-[11px] font-bold text-amber-200 flex items-center gap-1.5 shadow">
            <Fuel className="w-3.5 h-3.5 text-amber-400" />
            <span>কাছের পেট্রোল পাম্প · {hud.nearestFuelDistM}m</span>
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
              className={`touch-game h-10 px-3 rounded-lg border flex items-center gap-1 text-xs font-bold transition cursor-pointer ${
                hud.indicator === 'left' && hud.indicatorBlinkLit
                  ? 'bg-amber-400 border-amber-200 text-slate-950'
                  : hud.indicator === 'left'
                  ? 'bg-amber-500/40 border-amber-400 text-amber-200'
                  : 'bg-slate-950/85 border-white/20 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <ChevronLeft className="w-4 h-4" />
              <span>L</span>
            </button>
            <button
              type="button"
              onClick={() => onToggleIndicator('right')}
              aria-label="Right indicator"
              className={`touch-game h-10 px-3 rounded-lg border flex items-center gap-1 text-xs font-bold transition cursor-pointer ${
                hud.indicator === 'right' && hud.indicatorBlinkLit
                  ? 'bg-amber-400 border-amber-200 text-slate-950'
                  : hud.indicator === 'right'
                  ? 'bg-amber-500/40 border-amber-400 text-amber-200'
                  : 'bg-slate-950/85 border-white/20 text-slate-200 hover:bg-slate-800'
              }`}
            >
              <span>R</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Steering Option: Wheel · Arrow Buttons · Mobile Tilt */}
          {steeringMode === 'wheel' ? (
            <SteeringWheel onChange={(val) => onControl({ steerWheelValue: val })} />
          ) : steeringMode === 'tilt' ? (
            <TiltSteering onChange={(val) => onControl({ steerWheelValue: val })} />
          ) : (
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                aria-label="Steer left"
                {...bindHold('steerLeft')}
                className="touch-game w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-xl bg-slate-950/85 active:bg-amber-500/90 active:text-slate-950 border-2 border-white/25 text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                <ArrowLeft className="w-8 h-8" />
              </button>
              <button
                type="button"
                aria-label="Steer right"
                {...bindHold('steerRight')}
                className="touch-game w-16 h-16 sm:w-[74px] sm:h-[74px] rounded-xl bg-slate-950/85 active:bg-amber-500/90 active:text-slate-950 border-2 border-white/25 text-white flex items-center justify-center shadow-lg cursor-pointer"
              >
                <ArrowRight className="w-8 h-8" />
              </button>
            </div>
          )}
        </div>

        {/* Center-Bottom Speedometer (compact) */}
        <div className="hidden md:flex flex-col items-center px-3.5 py-1.5 rounded-lg bg-slate-950/85 border border-white/15">
          <div className="flex items-baseline gap-1">
            <span className="font-display text-2xl font-bold tabular-nums text-white leading-none">
              {hud.speedKmh}
            </span>
            <span className="text-[10px] font-semibold text-slate-400">km/h</span>
          </div>
          {showKeyHints && (
            <div className="text-[10px] text-slate-400 whitespace-nowrap mt-0.5">
              Drag 360° · Wheel Zoom · R Center · C Cam · WASD/Arrows · E Engine
            </div>
          )}
        </div>

        {/* Bottom-Right Zone: Circular Cockpit Control Pod + Stylish Motorsport Pedals */}
        <div className="pointer-events-auto flex items-end gap-2.5 sm:gap-3.5">
          {/* Circular Dial Pod housing Start · Stop · D/R Reverse · Siren · Horn · Air Horn */}
          <div className="relative w-[138px] h-[138px] sm:w-[154px] sm:h-[154px] rounded-full bg-slate-950/92 border-2 border-slate-500/65 shadow-[0_8px_28px_rgba(0,0,0,0.7),inset_0_0_22px_rgba(56,189,248,0.14)] shrink-0">
            {/* Subtle inner concentric dial ring */}
            <div className="absolute inset-2 rounded-full border border-white/10 pointer-events-none" />

            {/* Top: START (left) & STOP (right) */}
            <button
              type="button"
              onClick={onStartEngine}
              aria-label="Start engine"
              className={`touch-game absolute top-2 left-1/2 -translate-x-[108%] w-11 h-11 rounded-full border flex flex-col items-center justify-center text-[9px] font-bold leading-none transition cursor-pointer active:scale-90 ${
                hud.engineOn
                  ? 'bg-emerald-500/35 border-emerald-400 text-emerald-200 shadow-[0_0_10px_rgba(16,185,129,0.55)]'
                  : 'bg-emerald-600 border-emerald-200 text-white hover:bg-emerald-500 shadow-[0_0_12px_rgba(16,185,129,0.75)]'
              }`}
            >
              <Power className="w-3.5 h-3.5 mb-0.5" />
              <span>START</span>
            </button>

            <button
              type="button"
              onClick={onStopEngine}
              aria-label="Stop engine"
              className={`touch-game absolute top-2 left-1/2 translate-x-[8%] w-11 h-11 rounded-full border flex flex-col items-center justify-center text-[9px] font-bold leading-none transition cursor-pointer active:scale-90 ${
                !hud.engineOn
                  ? 'bg-slate-800/90 border-white/20 text-slate-400'
                  : 'bg-red-800/95 border-red-300/80 text-red-50 hover:bg-red-700'
              }`}
            >
              <Square className="w-3 h-3 fill-current mb-0.5" />
              <span>STOP</span>
            </button>

            {/* Left: Normal HORN */}
            <button
              type="button"
              aria-label="Horn"
              {...bindHold('hornNormal')}
              className="touch-game absolute left-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full border bg-slate-900/95 active:bg-sky-500 active:text-slate-950 border-sky-400/50 text-sky-200 flex flex-col items-center justify-center text-[8px] font-bold leading-none cursor-pointer shadow"
            >
              <Volume2 className="w-3.5 h-3.5 mb-0.5" />
              <span>HORN</span>
            </button>

            {/* Center Core: SIREN toggle */}
            <button
              type="button"
              onClick={onToggleSiren}
              aria-label="Toggle siren"
              className={`touch-game absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-12 h-12 rounded-full border-2 flex flex-col items-center justify-center text-[8px] font-bold leading-none cursor-pointer transition active:scale-90 ${
                hud.sirenOn
                  ? 'bg-red-600 border-white text-white shadow-[0_0_18px_rgba(255,0,0,0.95)]'
                  : 'bg-red-950/90 border-red-500/70 text-red-200 hover:bg-red-900'
              }`}
            >
              <Siren className="w-4 h-4 mb-0.5" />
              <span>SIREN</span>
            </button>

            {/* Right: Loud AIR HORN */}
            <button
              type="button"
              aria-label="Air horn"
              {...bindHold('hornAir')}
              className="touch-game absolute right-1.5 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full border bg-slate-900/95 active:bg-amber-400 active:text-slate-950 border-amber-400/60 text-amber-200 flex flex-col items-center justify-center text-[8px] font-bold leading-none cursor-pointer shadow"
            >
              <Megaphone className="w-3.5 h-3.5 mb-0.5" />
              <span>AIR</span>
            </button>

            {/* Bottom Arc inside circle: D / R (Forward / Reverse) gear switch */}
            <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex items-center bg-slate-900 border border-white/25 rounded-full p-0.5 shadow-inner">
              <button
                type="button"
                onClick={() => onToggleGear('D')}
                aria-label="Drive gear"
                className={`h-7 w-9 rounded-full text-[11px] font-display font-bold cursor-pointer transition ${
                  hud.gear === 'D' ? 'bg-sky-400 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                D
              </button>
              <button
                type="button"
                onClick={() => onToggleGear('R')}
                aria-label="Reverse gear"
                className={`h-7 w-9 rounded-full text-[11px] font-display font-bold cursor-pointer transition ${
                  hud.gear === 'R' ? 'bg-amber-400 text-slate-950 shadow' : 'text-slate-400 hover:text-white'
                }`}
              >
                R
              </button>
            </div>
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
                onToggleGear('R');
                onControl({ throttle: true });
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                onControl({ throttle: false });
              }}
              onPointerCancel={() => {
                onControl({ throttle: false });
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
                onToggleGear('D');
                onControl({ throttle: true });
              }}
              onPointerUp={(e) => {
                e.preventDefault();
                onControl({ throttle: false });
              }}
              onPointerCancel={() => {
                onControl({ throttle: false });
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
  );
}

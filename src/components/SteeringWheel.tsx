import React, { useRef, useState } from 'react';

interface SteeringWheelProps {
  onChange: (value: number) => void; // -1 (left) to +1 (right)
  scale?: number;
}

const MAX_DEG = 105;

export function SteeringWheel({ onChange, scale = 1 }: SteeringWheelProps) {
  const wheelRef = useRef<HTMLDivElement | null>(null);
  const activePointerId = useRef<number | null>(null);
  const startAngleRef = useRef<number>(0);
  const currentDegRef = useRef<number>(0);
  const [deg, setDeg] = useState(0);

  const getPointerAngle = (e: React.PointerEvent<HTMLDivElement>): number => {
    const rect = wheelRef.current!.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    return Math.atan2(e.clientY - cy, e.clientX - cx) * (180 / Math.PI);
  };

  const normalizeDelta = (d: number): number => {
    while (d > 180) d -= 360;
    while (d < -180) d += 360;
    return d;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.preventDefault();
    if (activePointerId.current !== null) return;
    activePointerId.current = e.pointerId;
    e.currentTarget.setPointerCapture(e.pointerId);
    startAngleRef.current = getPointerAngle(e) - currentDegRef.current;
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activePointerId.current) return;
    e.preventDefault();
    const angle = getPointerAngle(e);
    const rawDelta = normalizeDelta(angle - startAngleRef.current);
    const clamped = Math.max(-MAX_DEG, Math.min(MAX_DEG, rawDelta));
    currentDegRef.current = clamped;
    setDeg(clamped);
    onChange(clamped / MAX_DEG);
  };

  const handleRelease = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerId !== activePointerId.current) return;
    activePointerId.current = null;
    currentDegRef.current = 0;
    setDeg(0);
    onChange(0);
  };

  const wheelPx = Math.round(132 * Math.max(0.7, Math.min(1.5, scale)));

  return (
    <div
      ref={wheelRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handleRelease}
      onPointerCancel={handleRelease}
      role="slider"
      aria-label="Steering wheel"
      aria-valuemin={-100}
      aria-valuemax={100}
      aria-valuenow={Math.round((deg / MAX_DEG) * 100)}
      className="touch-game relative rounded-full cursor-grab active:cursor-grabbing flex items-center justify-center"
      style={{
        width: `${wheelPx}px`,
        height: `${wheelPx}px`,
        transform: `rotate(${deg}deg)`,
        transition: activePointerId.current === null ? 'transform 160ms ease-out' : 'none',
      }}
    >
      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-[0_10px_18px_rgba(0,0,0,0.75)] pointer-events-none">
        <defs>
          <linearGradient id="swRim" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#334155" />
            <stop offset="50%" stopColor="#0f172a" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>
          <linearGradient id="swSpoke" x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#64748b" />
            <stop offset="45%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#0f172a" />
          </linearGradient>
          <radialGradient id="swHub" cx="50%" cy="38%" r="60%">
            <stop offset="0%" stopColor="#1e293b" />
            <stop offset="100%" stopColor="#050912" />
          </radialGradient>
        </defs>
        {/* Outer shadow collar & leather rim */}
        <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(2,6,14,0.92)" strokeWidth="16" />
        <circle cx="60" cy="60" r="50" fill="none" stroke="url(#swRim)" strokeWidth="12" />
        <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(226,232,240,0.35)" strokeWidth="1.2" />
        {/* Grip texture accents at 9 & 3 o'clock */}
        <path d="M12 46 A48 48 0 0 0 12 74" fill="none" stroke="#020617" strokeWidth="13" strokeLinecap="round" opacity="0.65" />
        <path d="M108 46 A48 48 0 0 1 108 74" fill="none" stroke="#020617" strokeWidth="13" strokeLinecap="round" opacity="0.65" />
        {/* Deep crimson top center alignment stripe */}
        <rect x="55" y="3" width="10" height="14" rx="2" fill="#dc2626" stroke="#fca5a5" strokeWidth="0.7" />
        {/* Brushed metallic spokes */}
        <path d="M14 54 L45 57 L45 66 L15 70 Z" fill="url(#swSpoke)" stroke="#475569" strokeWidth="1" />
        <path d="M106 54 L75 57 L75 66 L105 70 Z" fill="url(#swSpoke)" stroke="#475569" strokeWidth="1" />
        <rect x="52" y="70" width="16" height="36" rx="3" fill="url(#swSpoke)" stroke="#475569" strokeWidth="1" />
        {/* Center horn hub & medical emblem */}
        <circle cx="60" cy="60" r="20" fill="url(#swHub)" stroke="#64748b" strokeWidth="2.5" />
        <circle cx="60" cy="60" r="16" fill="none" stroke="rgba(220,38,38,0.65)" strokeWidth="1" />
        <path d="M56.5 51.5 h7 v5 h5 v7 h-5 v5 h-7 v-5 h-5 v-7 h5 z" fill="#dc2626" />
      </svg>
    </div>
  );
}

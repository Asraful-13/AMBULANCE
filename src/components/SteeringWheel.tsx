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
      <svg viewBox="0 0 120 120" className="w-full h-full drop-shadow-xl pointer-events-none">
        {/* Outer rim */}
        <circle cx="60" cy="60" r="50" fill="none" stroke="rgba(15,23,42,0.88)" strokeWidth="14" />
        <circle cx="60" cy="60" r="50" fill="none" stroke="#475569" strokeWidth="10" />
        <circle cx="60" cy="60" r="50" fill="none" stroke="#94a3b8" strokeWidth="1.5" opacity="0.5" />
        {/* Top center alignment stripe */}
        <rect x="55" y="4" width="10" height="12" rx="2" fill="#ef4444" />
        {/* Spokes */}
        <path d="M16 58 L46 60 L16 68 Z" fill="#334155" />
        <path d="M104 58 L74 60 L104 68 Z" fill="#334155" />
        <rect x="53" y="68" width="14" height="36" rx="3" fill="#334155" />
        {/* Center horn hub */}
        <circle cx="60" cy="60" r="19" fill="#0f172a" stroke="#64748b" strokeWidth="2.5" />
        <path d="M57 52 h6 v5 h5 v6 h-5 v5 h-6 v-5 h-5 v-6 h5 z" fill="#ef4444" />
      </svg>
    </div>
  );
}

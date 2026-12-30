import React from 'react';
import { VehicleId } from '../game/types';

interface AmbulanceSilhouetteProps {
  vehicleId: VehicleId;
  bodyHex: string;
  accentHex: string;
  locked?: boolean;
}

export function AmbulanceSilhouette({
  vehicleId,
  bodyHex,
  accentHex,
  locked = false,
}: AmbulanceSilhouetteProps) {
  const opacity = locked ? 0.62 : 1;

  const renderWheel = (cx: number, cy = 50, r = 7.2) => (
    <g key={cx}>
      <circle cx={cx} cy={cy} r={r} fill="#0f172a" stroke="#334155" strokeWidth="1.4" />
      <circle cx={cx} cy={cy} r={r * 0.52} fill="#cbd5e1" />
      <circle cx={cx} cy={cy} r={r * 0.2} fill="#475569" />
    </g>
  );

  const renderCross = (x: number, y: number, size = 8) => (
    <g fill={accentHex}>
      <rect x={x - size * 0.18} y={y - size * 0.5} width={size * 0.36} height={size} rx="0.8" />
      <rect x={x - size * 0.5} y={y - size * 0.18} width={size} height={size * 0.36} rx="0.8" />
    </g>
  );

  return (
    <svg
      viewBox="0 0 130 62"
      className="w-full h-14 sm:h-16 select-none"
      style={{ opacity }}
      aria-hidden="true"
    >
      {/* Ground shadow */}
      <ellipse cx="65" cy="57" rx="52" ry="2.6" fill="rgba(0,0,0,0.55)" />

      {vehicleId === 'ambulance_4w' && (
        <g>
          {/* Sprinter Van Body */}
          <path
            d="M16 48 L16 20 Q16 15 21 15 L84 15 Q92 15 98 24 L112 31 Q115 33 115 38 L115 48 Z"
            fill={bodyHex}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.2"
          />
          <rect x="17" y="34" width="97" height="3.5" fill={accentHex} />
          <path d="M84 18 L95 25 L103 30 L84 30 Z" fill="#0f172a" opacity="0.85" />
          <rect x="44" y="11" width="16" height="4" rx="1.2" fill="#ef4444" />
          <rect x="60" y="11" width="8" height="4" rx="1.2" fill="#38bdf8" />
          {renderCross(46, 25, 9)}
          {renderWheel(34)}
          {renderWheel(96)}
        </g>
      )}

      {vehicleId === 'ambulance_suv' && (
        <g>
          {/* Rapid Interceptor SUV */}
          <path
            d="M16 47 L19 25 Q21 18 28 18 L74 18 Q82 18 90 27 L110 31 Q114 33 114 39 L114 47 Z"
            fill={bodyHex}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.2"
          />
          <rect x="18" y="35" width="95" height="3.2" fill={accentHex} />
          <path d="M62 20 L80 20 L89 28 L62 28 Z" fill="#0f172a" opacity="0.85" />
          <rect x="28" y="21" width="28" height="7" rx="1.5" fill="#0f172a" opacity="0.72" />
          <rect x="48" y="14" width="18" height="4" rx="1.2" fill="#ef4444" />
          <rect x="112" y="34" width="4" height="12" rx="1" fill="#94a3b8" />
          {renderCross(43, 41, 6.5)}
          {renderWheel(35, 49, 7.6)}
          {renderWheel(95, 49, 7.6)}
        </g>
      )}

      {vehicleId === 'ambulance_box' && (
        <g>
          {/* Modular Type-I Box */}
          <rect
            x="14"
            y="12"
            width="66"
            height="36"
            rx="2.5"
            fill={bodyHex}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.2"
          />
          <path
            d="M80 48 L80 21 L94 21 L101 30 L114 32 L114 48 Z"
            fill={bodyHex}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.2"
          />
          <rect x="14" y="33" width="99" height="3.8" fill={accentHex} />
          <path d="M84 23 L93 23 L99 30 L84 30 Z" fill="#0f172a" opacity="0.85" />
          <rect x="22" y="8.5" width="12" height="3.5" rx="1" fill="#ef4444" />
          <rect x="64" y="8.5" width="12" height="3.5" rx="1" fill="#38bdf8" />
          {renderCross(46, 22, 10)}
          {renderWheel(34)}
          {renderWheel(98)}
        </g>
      )}

      {vehicleId === 'ambulance_pickup' && (
        <g>
          {/* Outback 4x4 Lifted Rescue */}
          <path
            d="M15 44 L15 20 L62 20 L64 17 L88 17 L96 27 L114 29 L114 44 Z"
            fill={bodyHex}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.2"
          />
          <rect x="16" y="32" width="97" height="3.2" fill={accentHex} />
          <path d="M68 19 L87 19 L94 27 L68 27 Z" fill="#0f172a" opacity="0.85" />
          <rect x="24" y="16" width="32" height="3" rx="1" fill="#64748b" />
          <rect x="69" y="13" width="14" height="3.8" rx="1" fill="#ef4444" />
          {renderCross(39, 25, 8.5)}
          {renderWheel(34, 48.5, 8.3)}
          {renderWheel(97, 48.5, 8.3)}
        </g>
      )}

      {vehicleId === 'ambulance_6x6' && (
        <g>
          {/* Tactical 6x6 Armored Medic (3 wheels side) */}
          <path
            d="M12 47 L12 16 L84 16 L96 25 L116 30 L116 47 Z"
            fill={bodyHex}
            stroke="rgba(255,255,255,0.24)"
            strokeWidth="1.2"
          />
          <rect x="13" y="33" width="102" height="3.5" fill={accentHex} />
          <path d="M84 19 L95 25 L102 29 L84 29 Z" fill="#0f172a" opacity="0.85" />
          <rect x="34" y="12" width="22" height="4" rx="1.2" fill="#ef4444" />
          {renderCross(46, 24, 9.5)}
          {renderWheel(28, 50, 7.2)}
          {renderWheel(52, 50, 7.2)}
          {renderWheel(99, 50, 7.2)}
        </g>
      )}

      {vehicleId === 'ambulance_aero' && (
        <g>
          {/* Turbo Aero Wedge + Rear Wing */}
          <path
            d="M18 48 L22 25 L66 19 Q82 19 96 29 L116 34 L116 48 Z"
            fill={bodyHex}
            stroke="rgba(255,255,255,0.24)"
            strokeWidth="1.2"
          />
          {/* Rear aero wing */}
          <path d="M16 17 L29 17 L27 21 L18 25 Z" fill={accentHex} />
          <rect x="20" y="36" width="95" height="3" fill={accentHex} />
          <path d="M68 21 L82 21 L95 30 L68 30 Z" fill="#0f172a" opacity="0.85" />
          <rect x="52" y="15.5" width="14" height="3.5" rx="1" fill="#ef4444" />
          {renderCross(44, 29, 8)}
          {renderWheel(36, 50, 7.4)}
          {renderWheel(97, 50, 7.4)}
        </g>
      )}

      {vehicleId === 'ambulance_10w' && (
        <g>
          {/* Mobile ICU Command (Cab-over + 4 wheels on side) */}
          <rect
            x="10"
            y="11"
            width="80"
            height="37"
            rx="2"
            fill={bodyHex}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.2"
          />
          <path
            d="M92 48 L92 16 L111 16 Q116 16 117 22 L117 48 Z"
            fill={bodyHex}
            stroke="rgba(255,255,255,0.22)"
            strokeWidth="1.2"
          />
          <rect x="10" y="33" width="107" height="3.8" fill={accentHex} />
          <rect x="96" y="19" width="18" height="10" rx="1.5" fill="#0f172a" opacity="0.85" />
          <rect x="20" y="7.5" width="16" height="3.5" rx="1" fill="#ef4444" />
          <rect x="96" y="12.5" width="12" height="3.5" rx="1" fill="#38bdf8" />
          {renderCross(50, 22, 10.5)}
          {renderWheel(24, 50.5, 6.4)}
          {renderWheel(41, 50.5, 6.4)}
          {renderWheel(78, 50.5, 6.4)}
          {renderWheel(104, 50.5, 6.4)}
        </g>
      )}

      {vehicleId === 'ambulance_vip' && (
        <g>
          {/* Royal Apex Widebody Flagship */}
          <path
            d="M12 48 L15 21 Q17 15 24 15 L88 15 Q96 15 104 26 L117 31 L117 48 Z"
            fill={bodyHex}
            stroke="rgba(251,191,36,0.55)"
            strokeWidth="1.4"
          />
          <rect x="14" y="34" width="102" height="3.8" fill="#fbbf24" />
          <path d="M74 18 L92 18 L102 28 L74 28 Z" fill="#0f172a" opacity="0.88" />
          <rect x="30" y="11" width="10" height="4" rx="1" fill="#ef4444" />
          <rect x="47" y="10.5" width="14" height="4.5" rx="1.2" fill="#fbbf24" />
          <rect x="68" y="11" width="10" height="4" rx="1" fill="#38bdf8" />
          {renderCross(44, 24.5, 9.5)}
          {renderWheel(34, 50, 7.6)}
          {renderWheel(99, 50, 7.6)}
        </g>
      )}
    </svg>
  );
}

import { useCallback, useEffect, useRef, useState } from 'react';
import { Smartphone } from 'lucide-react';

interface TiltSteeringProps {
  onChange: (value: number) => void; // -1 (left) to +1 (right)
}

type OrientationPermissionState = 'unknown' | 'granted' | 'needs_prompt' | 'unsupported';

interface DeviceOrientationEventWithPermission extends DeviceOrientationEvent {
  requestPermission?: () => Promise<'granted' | 'denied'>;
}

export function TiltSteering({ onChange }: TiltSteeringProps) {
  const [permState, setPermState] = useState<OrientationPermissionState>('unknown');
  const [tiltVal, setTiltVal] = useState(0);
  const zeroOffsetRef = useRef<number | null>(null);
  const smoothedRef = useRef(0);

  const readTiltAxis = useCallback((e: DeviceOrientationEvent): number | null => {
    const beta = e.beta; // front-back tilt (-180..180)
    const gamma = e.gamma; // left-right tilt (-90..90)
    if (beta === null && gamma === null) return null;
    const angle =
      typeof screen !== 'undefined' && screen.orientation
        ? screen.orientation.angle
        : (window as unknown as { orientation?: number }).orientation ?? 0;

    if (angle === 90) return beta ?? 0;
    if (angle === -90 || angle === 270) return -(beta ?? 0);
    if (angle === 180) return -(gamma ?? 0);
    return gamma ?? 0;
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined' || !('DeviceOrientationEvent' in window)) {
      setPermState('unsupported');
      return;
    }
    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    if (typeof ctor.requestPermission === 'function') {
      setPermState('needs_prompt');
    } else {
      setPermState('granted');
    }
    return () => {
      onChange(0);
    };
  }, [onChange]);

  useEffect(() => {
    if (permState !== 'granted') return;

    const handleOrientation = (e: DeviceOrientationEvent) => {
      const raw = readTiltAxis(e);
      if (raw === null) return;
      if (zeroOffsetRef.current === null) {
        zeroOffsetRef.current = raw;
      }
      const delta = raw - zeroOffsetRef.current;
      // Deadzone of 2.5 deg, full lock at 24 deg for smooth comfortable driving
      const dead = 2.5;
      let norm = 0;
      if (Math.abs(delta) > dead) {
        norm = Math.sign(delta) * Math.min(1, (Math.abs(delta) - dead) / 21.5);
      }
      smoothedRef.current = smoothedRef.current * 0.65 + norm * 0.35;
      setTiltVal(smoothedRef.current);
      onChange(smoothedRef.current);
    };

    window.addEventListener('deviceorientation', handleOrientation);
    return () => {
      window.removeEventListener('deviceorientation', handleOrientation);
      onChange(0);
    };
  }, [permState, readTiltAxis, onChange]);

  const requestTiltPermission = async () => {
    const ctor = window.DeviceOrientationEvent as unknown as DeviceOrientationEventWithPermission;
    if (typeof ctor?.requestPermission === 'function') {
      try {
        const res = await ctor.requestPermission();
        if (res === 'granted') {
          zeroOffsetRef.current = null;
          setPermState('granted');
        } else {
          setPermState('unsupported');
        }
      } catch {
        setPermState('unsupported');
      }
    }
  };

  const recalibrate = () => {
    zeroOffsetRef.current = null;
    smoothedRef.current = 0;
    setTiltVal(0);
    onChange(0);
  };

  if (permState === 'needs_prompt') {
    return (
      <button
        type="button"
        onClick={() => void requestTiltPermission()}
        className="touch-game h-16 px-4 rounded-2xl bg-slate-950/92 border-2 border-amber-400/70 text-amber-200 flex items-center gap-2 text-xs font-bold shadow-xl cursor-pointer active:scale-95"
      >
        <Smartphone className="w-5 h-5" />
        <span>Enable Phone Tilt</span>
      </button>
    );
  }

  return (
    <div className="touch-game px-3 py-2.5 rounded-2xl bg-slate-950/90 border border-white/25 shadow-xl flex flex-col items-center gap-1.5 w-[144px] sm:w-[162px]">
      <div className="w-full flex items-center justify-between text-[10px] font-bold text-slate-300">
        <span className="flex items-center gap-1">
          <Smartphone
            className="w-3.5 h-3.5 text-amber-400 transition-transform duration-75"
            style={{ transform: `rotate(${tiltVal * 28}deg)` }}
          />
          <span>Tilt</span>
        </span>
        <button
          type="button"
          onClick={recalibrate}
          className="px-1.5 py-0.5 rounded bg-slate-800 hover:bg-slate-700 text-sky-300 cursor-pointer"
        >
          Center
        </button>
      </div>

      {/* Horizontal tilt steering indicator rail */}
      <div className="relative w-full h-4 rounded-full bg-slate-900 border border-white/15 overflow-hidden">
        <div className="absolute inset-y-0 left-1/2 w-px bg-white/30" />
        <div
          className="absolute top-0.5 bottom-0.5 w-4 rounded-full bg-amber-400 shadow-[0_0_8px_#facc15] transition-[left] duration-75"
          style={{ left: `calc(50% + ${tiltVal * 42}% - 8px)` }}
        />
      </div>

      {permState === 'unsupported' && (
        <div className="text-[9px] text-amber-300/90 leading-tight text-center">
          No gyro sensor (use A/D keys)
        </div>
      )}
    </div>
  );
}

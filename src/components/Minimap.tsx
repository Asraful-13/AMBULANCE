import { useEffect, useRef } from 'react';
import {
  BUILDINGS,
  FLYOVER_Z_LIST,
  FUEL_STATIONS,
  HOSPITAL_DROPOFF,
  JTURN_RAMPS,
  POLICE_POSTS,
  RAIL_CROSSINGS,
  RAIL_TRACK_Z,
  RIVER_WIDTH,
  RIVER_Z,
  ROAD_EXTENT_X,
  ROAD_EXTENT_Z,
  ROAD_WIDTH,
  ROAD_X_LINES,
  ROAD_Z_LINES,
  TAXI_STAND,
  UTURN_Z_LIST,
  getRoadStyle,
} from '../game/cityLayout';
import { HudSnapshot } from '../game/types';

interface MinimapProps {
  hud: HudSnapshot;
}

export function Minimap({ hud }: MinimapProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const size = 128;
    const half = size / 2;
    const scale = 0.18; // world meters -> pixels (shows expansive 710m corridor view)

    ctx.clearRect(0, 0, size, size);

    // Deep obsidian map base
    ctx.fillStyle = '#070b14';
    ctx.fillRect(0, 0, size, size);

    ctx.save();
    ctx.translate(half, half);

    // Helper: world coords relative to player
    const wx = (x: number) => (x - hud.playerX) * scale;
    const wz = (z: number) => (z - hud.playerZ) * scale;

    // Scenic East-West River band behind roads
    const riverY = wz(RIVER_Z);
    const riverH = RIVER_WIDTH * scale;
    if (riverY + riverH / 2 > -half && riverY - riverH / 2 < half) {
      ctx.fillStyle = '#0369a1';
      ctx.fillRect(wx(-ROAD_EXTENT_X - 80), riverY - riverH / 2, (ROAD_EXTENT_X * 2 + 160) * scale, riverH);
    }

    // Draw expanded highway & avenue network with deep distinct surface tint per road
    const rw = ROAD_WIDTH * scale;
    const roadColorFor = (axis: 'x' | 'z', coord: number) => {
      const style = getRoadStyle(axis, coord);
      if (style === 'concrete_highway') return '#3f3b38';
      if (style === 'city_boulevard') return '#1e293b';
      if (style === 'ring_tarmac') return '#0f2942';
      return '#1a2230';
    };
    for (const rx of ROAD_X_LINES) {
      ctx.fillStyle = roadColorFor('z', rx);
      ctx.fillRect(wx(rx) - rw / 2, wz(-ROAD_EXTENT_Z), rw, ROAD_EXTENT_Z * 2 * scale);
    }
    for (const rz of ROAD_Z_LINES) {
      ctx.fillStyle = roadColorFor('x', rz);
      ctx.fillRect(wx(-ROAD_EXTENT_X), wz(rz) - rw / 2, ROAD_EXTENT_X * 2 * scale, rw);
    }

    // Sweeping curved C-turn & J-turn bypass roads
    for (const jt of JTURN_RAMPS) {
      const isWideC = Math.abs(jt.zEnd - jt.zStart) >= 180;
      const cpX = wx(jt.outX);
      const y1 = wz(jt.zStart + (jt.zEnd - jt.zStart) * 0.12);
      const y2 = wz(jt.zEnd - (jt.zEnd - jt.zStart) * 0.12);
      ctx.strokeStyle = isWideC ? '#64748b' : '#475569';
      ctx.lineWidth = Math.max(2.4, (isWideC ? 12 : 9) * scale);
      ctx.beginPath();
      ctx.moveTo(wx(jt.x + jt.side * 4), wz(jt.zStart));
      ctx.bezierCurveTo(cpX, y1, cpX, y2, wx(jt.x + jt.side * 4), wz(jt.zEnd));
      ctx.stroke();

      ctx.strokeStyle = 'rgba(250,204,21,0.5)';
      ctx.lineWidth = 0.8;
      ctx.beginPath();
      ctx.moveTo(wx(jt.x + jt.side * 4), wz(jt.zStart));
      ctx.bezierCurveTo(cpX, y1, cpX, y2, wx(jt.x + jt.side * 4), wz(jt.zEnd));
      ctx.stroke();
    }

    // All 4 Elevated Express Flyover Overpass bars
    const flyColors = ['#0284c7', '#059669', '#d97706', '#dc2626'];
    FLYOVER_Z_LIST.forEach((fz, idx) => {
      const flyY = wz(fz);
      if (flyY > -half - 8 && flyY < half + 8) {
        ctx.fillStyle = flyColors[idx % flyColors.length];
        ctx.fillRect(wx(-240), flyY - 2.0, 480 * scale, 4.0);
      }
    });

    // Marked U-turn median bay dots
    ctx.fillStyle = '#38bdf8';
    for (const rx of ROAD_X_LINES) {
      for (const uz of UTURN_Z_LIST) {
        const ux = wx(rx);
        const uy = wz(uz);
        if (Math.abs(ux) > half || Math.abs(uy) > half) continue;
        ctx.fillRect(ux - 1.5, uy - 1.5, 3, 3);
      }
    }

    // Center dashed hint
    ctx.strokeStyle = 'rgba(250,204,21,0.45)';
    ctx.lineWidth = 1;
    for (const rx of ROAD_X_LINES) {
      ctx.beginPath();
      ctx.moveTo(wx(rx), wz(-ROAD_EXTENT_Z));
      ctx.lineTo(wx(rx), wz(ROAD_EXTENT_Z));
      ctx.stroke();
    }
    for (const rz of ROAD_Z_LINES) {
      ctx.beginPath();
      ctx.moveTo(wx(-ROAD_EXTENT_X), wz(rz));
      ctx.lineTo(wx(ROAD_EXTENT_X), wz(rz));
      ctx.stroke();
    }

    // East-West Railway line & sleepers hint
    const railY = wz(RAIL_TRACK_Z);
    if (railY > -half - 6 && railY < half + 6) {
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(wx(-ROAD_EXTENT_X - 40), railY);
      ctx.lineTo(wx(ROAD_EXTENT_X + 40), railY);
      ctx.stroke();

      ctx.strokeStyle = '#cbd5e1';
      ctx.lineWidth = 1;
      ctx.setLineDash([3, 3]);
      ctx.beginPath();
      ctx.moveTo(wx(-ROAD_EXTENT_X - 40), railY);
      ctx.lineTo(wx(ROAD_EXTENT_X + 40), railY);
      ctx.stroke();
      ctx.setLineDash([]);

      // Crossing gate status indicators
      for (const rc of RAIL_CROSSINGS) {
        const cx = wx(rc.x);
        if (Math.abs(cx) > half + 6) continue;
        ctx.fillStyle = hud.railGatesClosed ? '#ff0a0a' : '#facc15';
        ctx.beginPath();
        ctx.arc(cx, railY, hud.railGatesClosed ? 3.2 : 2.2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Live moving Express Passenger Train bar
      const trX = wx(hud.trainX - 48);
      const trW = 96 * scale;
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(trX, railY - 2.4, trW, 4.8);
      ctx.fillStyle = '#facc15';
      ctx.fillRect(trX + trW - 4, railY - 2.4, 4, 4.8);
    }

    // Draw buildings (park green, hospital red-tinted, rest slate)
    for (const b of BUILDINGS) {
      const bx = wx(b.x - b.w / 2);
      const bz = wz(b.z - b.d / 2);
      const bw = b.w * scale;
      const bd = b.d * scale;
      if (bx + bw < -half || bx > half || bz + bd < -half || bz > half) continue;
      if (b.kind === 'hospital') ctx.fillStyle = '#dc2626';
      else if (b.kind === 'park') ctx.fillStyle = '#166534';
      else ctx.fillStyle = '#111827';
      ctx.fillRect(bx, bz, bw, bd);
    }

    // Hospital H badge
    const hx = wx(HOSPITAL_DROPOFF.x);
    const hz = wz(HOSPITAL_DROPOFF.z);
    if (Math.abs(hx) < half + 10 && Math.abs(hz) < half + 10) {
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('H', hx, hz);
    }

    // Taxi & Ambulance Stand S badge
    const stx = wx(TAXI_STAND.x);
    const stz = wz(TAXI_STAND.z);
    if (Math.abs(stx) < half + 8 && Math.abs(stz) < half + 8) {
      ctx.fillStyle = '#facc15';
      ctx.fillRect(stx - 5.5, stz - 5.5, 11, 11);
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(stx - 5.5, stz - 5.5, 11, 11);
      ctx.fillStyle = '#0f172a';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('S', stx, stz + 0.5);
    }

    // Diesel Petrol Pump badges ('P' in bright emerald)
    let nearestPumpIdx = 0;
    let nearestPumpDist = Infinity;
    for (let i = 0; i < FUEL_STATIONS.length; i++) {
      const d = Math.hypot(FUEL_STATIONS[i].bayX - hud.playerX, FUEL_STATIONS[i].bayZ - hud.playerZ);
      if (d < nearestPumpDist) {
        nearestPumpDist = d;
        nearestPumpIdx = i;
      }
    }
    const maxPumpR = half - 9;
    for (let i = 0; i < FUEL_STATIONS.length; i++) {
      const fs = FUEL_STATIONS[i];
      let fx = wx(fs.bayX);
      let fz = wz(fs.bayZ);
      const fd = Math.hypot(fx, fz);
      const shouldClamp = hud.fuelPct < 35 && i === nearestPumpIdx && fd > maxPumpR;
      if (shouldClamp) {
        fx = (fx / fd) * maxPumpR;
        fz = (fz / fd) * maxPumpR;
      } else if (Math.abs(fx) > half + 8 || Math.abs(fz) > half + 8) {
        continue;
      }
      ctx.fillStyle = '#10b981';
      ctx.fillRect(fx - 5, fz - 5, 10, 10);
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1;
      ctx.strokeRect(fx - 5, fz - 5, 10, 10);
      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 8px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('P', fx, fz + 0.5);
    }

    // Signals
    for (const s of hud.signals) {
      const sx = wx(s.x);
      const sz = wz(s.z);
      if (Math.abs(sx) > half || Math.abs(sz) > half) continue;
      ctx.fillStyle = s.nsState === 'green' ? '#00e65a' : s.nsState === 'yellow' ? '#ffd600' : '#ff2222';
      ctx.fillRect(sx - 2, sz - 2, 4, 4);
    }

    // Roadside police checkpoint markers
    const pFlash = Math.floor(performance.now() / 220) % 2 === 0;
    for (const pp of POLICE_POSTS) {
      const px = wx(pp.cruiserX);
      const pz = wz(pp.cruiserZ);
      if (Math.abs(px) > half || Math.abs(pz) > half) continue;
      ctx.fillStyle = pFlash ? '#ff1744' : '#2979ff';
      ctx.beginPath();
      ctx.arc(px, pz, 2.7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Traffic dots
    for (const t of hud.traffic) {
      const tx = wx(t.x);
      const tz = wz(t.z);
      if (Math.abs(tx) > half || Math.abs(tz) > half) continue;
      if (t.kind === 'hydra' || t.kind === 'farana') {
        ctx.fillStyle = t.kind === 'hydra' ? '#facc15' : '#f97316';
        ctx.fillRect(tx - 3.5, tz - 3.5, 7, 7);
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = 1;
        ctx.strokeRect(tx - 3.5, tz - 3.5, 7, 7);
        continue;
      }
      ctx.fillStyle =
        t.kind === 'police'
          ? pFlash ? '#ff1744' : '#2979ff'
          : t.kind === 'bus'
          ? '#f59e0b'
          : t.kind === 'taxi'
          ? '#facc15'
          : t.kind === 'truck'
          ? '#94a3b8'
          : '#38bdf8';
      ctx.beginPath();
      ctx.arc(tx, tz, t.kind === 'bus' || t.kind === 'truck' ? 2.6 : t.kind === 'police' ? 2.4 : 1.9, 0, Math.PI * 2);
      ctx.fill();
    }

    // Target objective marker (clamped to minimap border so player always sees direction!)
    let tx = wx(hud.targetX);
    let tz = wz(hud.targetZ);
    const d = Math.hypot(tx, tz);
    const maxR = half - 8;
    if (d > maxR) {
      tx = (tx / d) * maxR;
      tz = (tz / d) * maxR;
    }
    const isHospital = hud.phase === 'to_hospital' || hud.phase === 'dropping_off';
    ctx.fillStyle = isHospital ? '#ef4444' : '#22c55e';
    ctx.beginPath();
    ctx.arc(tx, tz, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 1.5;
    ctx.stroke();

    // Player ambulance directional arrow in center
    ctx.rotate(-hud.playerYaw);
    ctx.fillStyle = '#facc15';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(4.5, 5);
    ctx.lineTo(0, 2.5);
    ctx.lineTo(-4.5, 5);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1;
    ctx.stroke();

    ctx.restore();
  }, [hud]);

  const isHospital = hud.phase === 'to_hospital' || hud.phase === 'dropping_off';

  return (
    <div className="flex flex-col items-start gap-1">
      <div className="relative overflow-hidden rounded-xl border-2 border-slate-600/80 bg-[#050912] shadow-[0_10px_24px_rgba(0,0,0,0.7),inset_0_1px_0_rgba(255,255,255,0.16)] w-[106px] h-[106px] sm:w-[122px] sm:h-[122px]">
        <canvas ref={canvasRef} width={128} height={128} className="w-full h-full block" />
        <div className="absolute top-1 left-1.5 px-1 rounded bg-[#050912]/85 text-[9px] font-bold tracking-wider text-amber-300 border border-amber-400/30 pointer-events-none">
          N
        </div>
      </div>
      <div className="px-2 py-0.5 rounded-md bg-[#060b14]/94 border border-white/15 shadow-md text-[11px] font-semibold leading-tight whitespace-nowrap flex items-center gap-1.5">
        <span className={isHospital ? 'text-red-400 font-bold' : 'text-emerald-400 font-bold'}>
          {isHospital ? 'Hospital' : 'Patient'}
        </span>
        <span className="text-white/35">·</span>
        <span className="font-display tabular-nums text-white">{hud.distanceToTargetM}m</span>
      </div>
    </div>
  );
}

/**
 * Procedural Web Audio API synthesizer for Ambulance Driver.
 * Zero external audio files required.
 */
export class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private volume = 0.75;
  private muted = false;

  // Engine loop nodes (deep diesel ambulance idle)
  private engineOscA: OscillatorNode | null = null;
  private engineOscB: OscillatorNode | null = null;
  private engineNoise: AudioBufferSourceNode | null = null;
  private engineNoiseGain: GainNode | null = null;
  private engineGain: GainNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineActive = false;

  // Siren loop nodes (modern pleasant Hi-Lo EMS ambulance siren)
  private sirenOsc: OscillatorNode | null = null;
  private sirenSubOsc: OscillatorNode | null = null;
  private sirenGain: GainNode | null = null;
  private sirenPhase = 0;
  private sirenActive = false;
  private sirenHiState = false;

  // Normal horn nodes (dual tone)
  private normHornOscA: OscillatorNode | null = null;
  private normHornOscB: OscillatorNode | null = null;
  private normHornGain: GainNode | null = null;
  private normHornActive = false;

  // Air horn nodes (deep brassy triad)
  private airHornOscs: OscillatorNode[] = [];
  private airHornGain: GainNode | null = null;
  private airHornActive = false;

  public unlock(): void {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setVolume(vol: number, muted: boolean): void {
    this.volume = Math.min(1, Math.max(0, vol));
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(this.muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
  }

  public setEngineOn(on: boolean): void {
    if (on === this.engineActive) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    if (on) {
      this.engineActive = true;
      this.playStarterCrank();

      // Deep warm diesel engine body filter
      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(140, now);
      filter.frequency.linearRampToValueAtTime(340, now + 0.56);
      filter.frequency.exponentialRampToValueAtTime(195, now + 1.02);
      filter.Q.value = 1.4;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.setValueAtTime(0.0001, now + 0.34);
      gain.gain.exponentialRampToValueAtTime(0.22, now + 0.54); // ignition catch flare!
      gain.gain.exponentialRampToValueAtTime(0.115, now + 1.02); // settles smoothly to idle

      // Dual detuned diesel oscillators (rich cylinder rumble)
      const oscA = this.ctx.createOscillator();
      oscA.type = 'sawtooth';
      oscA.frequency.setValueAtTime(32, now);
      oscA.frequency.setValueAtTime(32, now + 0.34);
      oscA.frequency.exponentialRampToValueAtTime(86, now + 0.55); // turbo catch bark
      oscA.frequency.exponentialRampToValueAtTime(42, now + 1.02); // warm deep idle

      const oscB = this.ctx.createOscillator();
      oscB.type = 'triangle';
      oscB.frequency.setValueAtTime(64, now);
      oscB.frequency.setValueAtTime(64, now + 0.34);
      oscB.frequency.exponentialRampToValueAtTime(170, now + 0.55);
      oscB.frequency.exponentialRampToValueAtTime(84, now + 1.02);

      // Subtle filtered diesel combustion breath noise loop
      const nLen = Math.floor(this.ctx.sampleRate * 1.5);
      const nBuf = this.ctx.createBuffer(1, nLen, this.ctx.sampleRate);
      const nData = nBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < nLen; i++) {
        const white = Math.random() * 2 - 1;
        nData[i] = (lastOut + 0.06 * white) / 1.06; // warm brown-ish diesel chug noise
        lastOut = nData[i];
        nData[i] *= 3.0;
      }
      const noise = this.ctx.createBufferSource();
      noise.buffer = nBuf;
      noise.loop = true;

      const noiseFilter = this.ctx.createBiquadFilter();
      noiseFilter.type = 'bandpass';
      noiseFilter.frequency.value = 135;
      noiseFilter.Q.value = 0.7;

      const noiseGain = this.ctx.createGain();
      noiseGain.gain.setValueAtTime(0.0001, now);
      noiseGain.gain.setValueAtTime(0.0001, now + 0.38);
      noiseGain.gain.linearRampToValueAtTime(0.09, now + 0.56);
      noiseGain.gain.linearRampToValueAtTime(0.042, now + 1.02);

      oscA.connect(filter);
      oscB.connect(filter);
      filter.connect(gain);
      gain.connect(this.masterGain);

      noise.connect(noiseFilter);
      noiseFilter.connect(noiseGain);
      noiseGain.connect(this.masterGain);

      oscA.start(now);
      oscB.start(now);
      noise.start(now);

      this.engineOscA = oscA;
      this.engineOscB = oscB;
      this.engineNoise = noise;
      this.engineNoiseGain = noiseGain;
      this.engineFilter = filter;
      this.engineGain = gain;
    } else {
      this.engineActive = false;
      this.stopEngineNodes(true);
    }
  }

  private stopEngineNodes(playSpindown: boolean): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const g = this.engineGain;
    const a = this.engineOscA;
    const b = this.engineOscB;
    const n = this.engineNoise;
    const ng = this.engineNoiseGain;
    this.engineGain = null;
    this.engineOscA = null;
    this.engineOscB = null;
    this.engineNoise = null;
    this.engineNoiseGain = null;
    this.engineFilter = null;

    if (g && a && b) {
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(Math.max(0.001, g.gain.value), now);
        if (playSpindown) {
          a.frequency.exponentialRampToValueAtTime(19, now + 0.38);
          b.frequency.exponentialRampToValueAtTime(38, now + 0.38);
        }
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.4);
        a.stop(now + 0.42);
        b.stop(now + 0.42);
      } catch {
        // ignore already stopped
      }
    }
    if (ng && n) {
      try {
        ng.gain.cancelScheduledValues(now);
        ng.gain.setValueAtTime(Math.max(0.0005, ng.gain.value), now);
        ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.32);
        n.stop(now + 0.34);
      } catch {
        // ignore
      }
    }
  }

  private playStarterCrank(): void {
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    // 1. Key-turn starter solenoid relay click
    const click = this.ctx.createOscillator();
    const clickG = this.ctx.createGain();
    click.type = 'square';
    click.frequency.setValueAtTime(1150, now);
    click.frequency.exponentialRampToValueAtTime(240, now + 0.025);
    clickG.gain.setValueAtTime(0.11, now);
    clickG.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
    click.connect(clickG);
    clickG.connect(this.masterGain);
    click.start(now);
    click.stop(now + 0.035);

    // 2. Rhythmic starter-motor crank pulses ("chug-chug-chug")
    const pulseStarts = [0.035, 0.16, 0.285];
    pulseStarts.forEach((offset, idx) => {
      const t = now + offset;
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      const filt = this.ctx!.createBiquadFilter();
      filt.type = 'bandpass';
      filt.frequency.value = 190 + idx * 35;
      filt.Q.value = 1.6;

      osc.type = 'sawtooth';
      const fBase = 68 + idx * 14;
      osc.frequency.setValueAtTime(fBase, t);
      osc.frequency.linearRampToValueAtTime(fBase + 38, t + 0.07);
      osc.frequency.linearRampToValueAtTime(fBase - 6, t + 0.11);

      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.16, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.001, t + 0.115);

      osc.connect(filt);
      filt.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.12);
    });

    // 3. Punchy turbo ignition catch puff noise ("VROO-mm!")
    const catchTime = now + 0.39;
    const bufLen = Math.floor(this.ctx.sampleRate * 0.28);
    const buf = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 1.5);
    }
    const burst = this.ctx.createBufferSource();
    burst.buffer = buf;
    const bFilt = this.ctx.createBiquadFilter();
    bFilt.type = 'bandpass';
    bFilt.frequency.setValueAtTime(320, catchTime);
    bFilt.frequency.exponentialRampToValueAtTime(110, catchTime + 0.26);
    bFilt.Q.value = 1.0;
    const bG = this.ctx.createGain();
    bG.gain.setValueAtTime(0.001, catchTime);
    bG.gain.linearRampToValueAtTime(0.18, catchTime + 0.045);
    bG.gain.exponentialRampToValueAtTime(0.0001, catchTime + 0.28);
    burst.connect(bFilt);
    bFilt.connect(bG);
    bG.connect(this.masterGain);
    burst.start(catchTime);
  }

  public updateEngine(speedNorm: number, throttle: boolean, dt: number): void {
    if (!this.ctx || !this.engineActive || !this.engineOscA || !this.engineOscB || !this.engineFilter || !this.engineGain) {
      return;
    }
    const now = this.ctx.currentTime;
    const clamped = Math.min(1.2, Math.max(0, speedNorm));
    const baseFreq = 40 + clamped * 96 + (throttle ? 16 : 0);
    this.engineOscA.frequency.setTargetAtTime(baseFreq, now, 0.08);
    this.engineOscB.frequency.setTargetAtTime(baseFreq * 1.99, now, 0.08);
    this.engineFilter.frequency.setTargetAtTime(175 + clamped * 410 + (throttle ? 150 : 0), now, 0.09);
    this.engineGain.gain.setTargetAtTime(0.09 + clamped * 0.08 + (throttle ? 0.025 : 0), now, 0.09);
    if (this.engineNoiseGain) {
      this.engineNoiseGain.gain.setTargetAtTime(0.036 + clamped * 0.032 + (throttle ? 0.015 : 0), now, 0.1);
    }

    if (this.sirenActive) {
      this.updateSiren(dt);
    }
  }

  public updateSiren(dt: number): void {
    if (!this.ctx || !this.sirenActive || !this.sirenOsc || !this.sirenSubOsc) return;
    const now = this.ctx.currentTime;
    // Authentic original Ambulance 101/108 rooftop PA hooter:
    // Cycles smoothly between dramatic Wail sweep (0..5.2s) and urgent rapid Hi-Lo/Yelp (5.2..9.2s)
    this.sirenPhase = (this.sirenPhase + dt) % 9.2;
    let targetHz = 780;
    let glideSec = 0.032;

    if (this.sirenPhase < 5.2) {
      // Classic sweeping ambulance Wail (620 Hz <-> 1280 Hz)
      const wailPos = (this.sirenPhase % 2.6) / 2.6;
      const tri = wailPos < 0.52 ? wailPos / 0.52 : 1 - (wailPos - 0.52) / 0.48;
      // Exponential-like curve mimics real air-raid / EMS horn rotor pitch curve
      const curved = Math.pow(Math.max(0, Math.min(1, tri)), 1.25);
      targetHz = 620 + curved * 660;
      glideSec = 0.03;
    } else {
      // Urgent alternating high-cut ambulance hooter ("Wee-Woo / Yelp")
      const yelpPhase = this.sirenPhase - 5.2;
      const hi = Math.floor(yelpPhase / 0.28) % 2 === 0;
      this.sirenHiState = hi;
      targetHz = hi ? 1040 : 760;
      glideSec = 0.018;
    }

    this.sirenOsc.frequency.setTargetAtTime(targetHz, now, glideSec);
    // Slight harmonic thickness & subtle octave shimmer matching a real megaphone speaker
    this.sirenSubOsc.frequency.setTargetAtTime(targetHz * 2.003, now, glideSec);
  }

  public setSirenOn(on: boolean): void {
    if (on === this.sirenActive) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    if (on) {
      this.sirenActive = true;
      this.sirenPhase = 0;
      this.sirenHiState = true;

      // Rooftop horn/megaphone speaker formant: cuts through traffic noise like a real hooter!
      const band = this.ctx.createBiquadFilter();
      band.type = 'bandpass';
      band.frequency.value = 1180;
      band.Q.value = 1.05;

      const lowpass = this.ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 2650;
      lowpass.Q.value = 0.9;

      const gain = this.ctx.createGain();
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(0.24, now + 0.05);

      // Subtle outdoor urban reflection echo so it sounds like a real open-road ambulance
      const delay = this.ctx.createDelay(0.4);
      delay.delayTime.value = 0.17;
      const echoGain = this.ctx.createGain();
      echoGain.gain.value = 0.2;

      const osc = this.ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.value = 660;

      const harm = this.ctx.createOscillator();
      harm.type = 'square';
      harm.frequency.value = 1322;
      const harmGain = this.ctx.createGain();
      harmGain.gain.value = 0.2;

      osc.connect(band);
      harm.connect(harmGain);
      harmGain.connect(band);
      band.connect(lowpass);
      lowpass.connect(gain);
      gain.connect(this.masterGain);

      // Feed subtle echo into master
      gain.connect(delay);
      delay.connect(echoGain);
      echoGain.connect(this.masterGain);

      osc.start(now);
      harm.start(now);
      this.sirenOsc = osc;
      this.sirenSubOsc = harm;
      this.sirenGain = gain;
    } else {
      this.sirenActive = false;
      this.stopSirenNodes();
    }
  }

  private stopSirenNodes(): void {
    if (!this.ctx) return;
    const now = this.ctx.currentTime;
    const g = this.sirenGain;
    const a = this.sirenOsc;
    const b = this.sirenSubOsc;
    this.sirenGain = null;
    this.sirenOsc = null;
    this.sirenSubOsc = null;
    if (g && a && b) {
      try {
        g.gain.cancelScheduledValues(now);
        g.gain.setValueAtTime(Math.max(0.001, g.gain.value), now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);
        a.stop(now + 0.14);
        b.stop(now + 0.14);
      } catch {
        // ignore
      }
    }
  }

  public playRailBell(volumeScale = 1.0): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const vol = Math.min(1, Math.max(0.15, volumeScale));
    // Crisp dual-harmonic metallic railway crossing bell "ding"
    const freqs = [1180, 2740];
    freqs.forEach((f, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sine';
      osc.frequency.value = f;
      g.gain.setValueAtTime((idx === 0 ? 0.11 : 0.045) * vol, now);
      g.gain.exponentialRampToValueAtTime(0.0001, now + (idx === 0 ? 0.36 : 0.2));
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now);
      osc.stop(now + 0.38);
    });
  }

  public setNormalHorn(on: boolean): void {
    if (on === this.normHornActive) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    if (on) {
      this.normHornActive = true;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.16, now + 0.025);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1800;

      const a = this.ctx.createOscillator();
      a.type = 'sawtooth';
      a.frequency.value = 415; // classic car horn F# / G# dual tone

      const b = this.ctx.createOscillator();
      b.type = 'sawtooth';
      b.frequency.value = 515;

      a.connect(filter);
      b.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain);

      a.start(now);
      b.start(now);

      this.normHornOscA = a;
      this.normHornOscB = b;
      this.normHornGain = g;
    } else {
      this.normHornActive = false;
      const g = this.normHornGain;
      const a = this.normHornOscA;
      const b = this.normHornOscB;
      this.normHornGain = null;
      this.normHornOscA = null;
      this.normHornOscB = null;
      if (g && a && b) {
        try {
          g.gain.cancelScheduledValues(now);
          g.gain.setValueAtTime(Math.max(0.001, g.gain.value), now);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.06);
          a.stop(now + 0.08);
          b.stop(now + 0.08);
        } catch {
          // ignore
        }
      }
    }
  }

  public setAirHorn(on: boolean): void {
    if (on === this.airHornActive) return;
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;

    if (on) {
      this.airHornActive = true;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now);
      g.gain.linearRampToValueAtTime(0.24, now + 0.03);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 1450;
      filter.Q.value = 1.6;

      // Deep loud brassy air-horn triad
      const freqs = [155, 196, 233, 311];
      const oscs: OscillatorNode[] = [];
      freqs.forEach((f, idx) => {
        const osc = this.ctx!.createOscillator();
        osc.type = idx % 2 === 0 ? 'sawtooth' : 'square';
        osc.frequency.value = f;
        osc.detune.value = (idx - 1.5) * 6;
        const og = this.ctx!.createGain();
        og.gain.value = idx < 2 ? 0.35 : 0.2;
        osc.connect(og);
        og.connect(filter);
        osc.start(now);
        oscs.push(osc);
      });

      filter.connect(g);
      g.connect(this.masterGain);
      this.airHornOscs = oscs;
      this.airHornGain = g;
    } else {
      this.airHornActive = false;
      const g = this.airHornGain;
      const oscs = this.airHornOscs;
      this.airHornGain = null;
      this.airHornOscs = [];
      if (g) {
        try {
          g.gain.cancelScheduledValues(now);
          g.gain.setValueAtTime(Math.max(0.001, g.gain.value), now);
          g.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
          oscs.forEach((o) => o.stop(now + 0.16));
        } catch {
          // ignore
        }
      }
    }
  }

  public playIndicatorTick(lit: boolean): void {
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'triangle';
    osc.frequency.value = lit ? 920 : 680;
    g.gain.setValueAtTime(0.09, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.038);
  }

  public playCrash(intensity = 0.8): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const clamped = Math.min(1, Math.max(0.3, intensity));

    // Low impact thud
    const osc = this.ctx.createOscillator();
    const g = this.ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(34, now + 0.24);
    g.gain.setValueAtTime(0.34 * clamped, now);
    g.gain.exponentialRampToValueAtTime(0.0001, now + 0.28);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.3);

    // Metallic crunch noise burst
    const bufLen = Math.floor(this.ctx.sampleRate * 0.18);
    const buffer = this.ctx.createBuffer(1, bufLen, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / bufLen, 1.8);
    }
    const noise = this.ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 640;
    const ng = this.ctx.createGain();
    ng.gain.setValueAtTime(0.24 * clamped, now);
    ng.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    noise.connect(filter);
    filter.connect(ng);
    ng.connect(this.masterGain);
    noise.start(now);
  }

  public playRedLightPenalty(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    [0, 0.14].forEach((offset, idx) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'square';
      osc.frequency.value = idx === 0 ? 520 : 390;
      g.gain.setValueAtTime(0.001, now + offset);
      g.gain.linearRampToValueAtTime(0.11, now + offset + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.12);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(now + offset);
      osc.stop(now + offset + 0.13);
    });
  }

  public playPickupChime(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.085;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.18, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public playMissionComplete(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [523.25, 659.25, 783.99, 1046.5, 1318.5];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.1;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.2, t + 0.025);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.55);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.58);
    });
  }

  public playMissionFailed(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain) return;
    const now = this.ctx.currentTime;
    const notes = [330, 293.66, 246.94, 196];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'sawtooth';
      const filter = this.ctx!.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.value = 700;
      const t = now + i * 0.15;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.12, t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
      osc.connect(filter);
      filter.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.45);
    });
  }

  public playRefuelChime(): void {
    this.unlock();
    if (!this.ctx || !this.masterGain || this.muted) return;
    const now = this.ctx.currentTime;
    const notes = [440, 554.37, 659.25, 880];
    notes.forEach((freq, i) => {
      const osc = this.ctx!.createOscillator();
      const g = this.ctx!.createGain();
      osc.type = 'triangle';
      const t = now + i * 0.08;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(0.001, t);
      g.gain.linearRampToValueAtTime(0.14, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.34);
      osc.connect(g);
      g.connect(this.masterGain!);
      osc.start(t);
      osc.stop(t + 0.36);
    });
  }

  public silenceLoops(): void {
    this.setNormalHorn(false);
    this.setAirHorn(false);
    this.setSirenOn(false);
    this.engineActive = false;
    this.stopEngineNodes(false);
  }

  public dispose(): void {
    this.silenceLoops();
    if (this.ctx) {
      void this.ctx.close();
      this.ctx = null;
      this.masterGain = null;
    }
  }
}

type Waveform = OscillatorType;

class SoundEngine {
  private ctx: AudioContext | null = null;
  private _muted = false;

  private getCtx(): AudioContext | null {
    if (typeof window === "undefined") return null;
    try {
      if (!this.ctx) {
        const Ctx =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        this.ctx = new Ctx();
      }
      if (this.ctx.state === "suspended") this.ctx.resume();
      return this.ctx;
    } catch {
      return null;
    }
  }

  get muted() { return this._muted; }
  toggleMute() { this._muted = !this._muted; return !this._muted; }

  // ── Primitives ───────────────────────────────────────────────────────────────

  private tone(
    ctx: AudioContext,
    when: number,
    freq: number,
    vol: number,
    attack: number,
    decay: number,
    type: Waveform = "sine",
    freqEnd?: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    if (freqEnd !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(freqEnd, when + attack + decay);
    }
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(vol, when + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, when + attack + decay);
    osc.start(when);
    osc.stop(when + attack + decay + 0.05);
  }

  private noise(
    ctx: AudioContext,
    when: number,
    attack: number,
    decay: number,
    lowFreq: number,
    highFreq: number,
    vol: number
  ) {
    const totalDur = attack + decay + 0.05;
    const bufLen = Math.ceil(ctx.sampleRate * totalDur);
    const buffer = ctx.createBuffer(1, bufLen, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = "bandpass";
    const mid = Math.sqrt(lowFreq * highFreq);
    filter.frequency.value = mid;
    filter.Q.value = mid / Math.max(1, highFreq - lowFreq);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(vol, when + attack);
    gain.gain.exponentialRampToValueAtTime(0.001, when + attack + decay);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    src.start(when);
    src.stop(when + totalDur);
  }

  // ── Game events ──────────────────────────────────────────────────────────────

  roll() {
    const ctx = this.getCtx();
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    const clacks = 3 + Math.floor(Math.random() * 3);
    for (let i = 0; i < clacks; i++) {
      const t = now + i * 0.075 + Math.random() * 0.03;
      this.noise(ctx, t, 0.003, 0.07 + Math.random() * 0.05, 600, 2500, 0.22 + Math.random() * 0.18);
    }
  }

  select() {
    const ctx = this.getCtx();
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    this.tone(ctx, now, 1100, 0.13, 0.006, 0.09, "sine");
    this.tone(ctx, now + 0.04, 1650, 0.07, 0.005, 0.07, "sine");
  }

  bank() {
    const ctx = this.getCtx();
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    this.tone(ctx, now,         523, 0.22, 0.01, 0.45, "sine");
    this.tone(ctx, now + 0.07,  659, 0.20, 0.01, 0.50, "sine");
    this.tone(ctx, now + 0.14,  784, 0.18, 0.01, 0.55, "sine");
    this.tone(ctx, now + 0.22, 1047, 0.15, 0.01, 0.60, "sine");
  }

  bust() {
    const ctx = this.getCtx();
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    this.noise(ctx, now, 0.01, 0.18, 80, 400, 0.45);
    this.tone(ctx, now,        392, 0.22, 0.01, 0.25, "triangle");
    this.tone(ctx, now + 0.13, 330, 0.22, 0.01, 0.30, "triangle");
    this.tone(ctx, now + 0.27, 262, 0.28, 0.01, 0.55, "triangle");
    this.noise(ctx, now + 0.28, 0.01, 0.14, 60, 250, 0.3);
  }

  win() {
    const ctx = this.getCtx();
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    [523, 659, 784, 1047, 1319].forEach((freq, i) => {
      this.tone(ctx, now + i * 0.09, freq, 0.20, 0.01, 0.35 + i * 0.02, "sine");
    });
    const t = now + 5 * 0.09 + 0.1;
    [523, 659, 784, 1047].forEach((freq, i) => {
      this.tone(ctx, t + i * 0.02, freq, 0.18 - i * 0.02, 0.01, 0.9, "sine");
    });
  }

  lose() {
    const ctx = this.getCtx();
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    [392, 370, 330, 294, 262].forEach((freq, i) => {
      this.tone(ctx, now + i * 0.16, freq, 0.20 + i * 0.01, 0.01, 0.4 + i * 0.06, "triangle");
    });
  }

  tierEffect(tier: string) {
    const ctx = this.getCtx();
    if (!ctx || this._muted) return;
    const now = ctx.currentTime;
    switch (tier) {
      case "lucky":
        [1319, 1568, 2093, 2637].forEach((freq, i) => {
          this.tone(ctx, now + i * 0.055, freq, 0.11, 0.005, 0.12, "sine");
        });
        break;
      case "exploding":
        this.noise(ctx, now, 0.001, 0.12, 300, 8000, 0.65);
        this.noise(ctx, now + 0.06, 0.001, 0.08, 150, 4000, 0.4);
        break;
      case "wild":
        this.tone(ctx, now, 350, 0.18, 0.01, 0.38, "sine", 1400);
        this.tone(ctx, now + 0.05, 500, 0.12, 0.01, 0.28, "triangle", 2000);
        break;
      case "weighted":
        this.noise(ctx, now, 0.008, 0.28, 35, 180, 0.55);
        this.tone(ctx, now, 80, 0.25, 0.005, 0.22, "sine");
        break;
      case "odd_bias":
        // Alternating high-low ping-pong
        this.tone(ctx, now,        880, 0.10, 0.005, 0.09, "sine");
        this.tone(ctx, now + 0.07, 440, 0.10, 0.005, 0.09, "sine");
        this.tone(ctx, now + 0.14, 880, 0.08, 0.005, 0.07, "sine");
        break;
      case "even_bias":
        // Smooth, evenly spaced tones
        this.tone(ctx, now,        660, 0.11, 0.008, 0.12, "sine");
        this.tone(ctx, now + 0.09, 660, 0.09, 0.008, 0.10, "sine");
        break;
      case "combo_hunter":
        // Quick hunting dart — sharp noise burst
        this.noise(ctx, now, 0.002, 0.09, 500, 3000, 0.40);
        this.tone(ctx, now + 0.06, 1200, 0.09, 0.004, 0.08, "sine");
        break;
      case "sniper":
        // Held tension then sharp crack
        this.tone(ctx, now,        220, 0.08, 0.02, 0.40, "triangle");
        this.noise(ctx, now + 0.40, 0.001, 0.06, 1000, 6000, 0.55);
        break;
      case "precision":
        // Controlled double-tap
        this.tone(ctx, now,        990, 0.12, 0.005, 0.10, "sine");
        this.tone(ctx, now + 0.08, 990, 0.08, 0.005, 0.08, "sine");
        break;
      case "healing":
        // Soft rising recovery chime
        this.tone(ctx, now,        523, 0.10, 0.01, 0.18, "sine");
        this.tone(ctx, now + 0.09, 659, 0.10, 0.01, 0.20, "sine");
        this.tone(ctx, now + 0.18, 784, 0.09, 0.01, 0.22, "sine");
        break;
      case "amplifier":
        // Rising swell then dramatic burst
        this.tone(ctx, now,        440, 0.15, 0.01, 0.18, "sine", 1760);
        this.noise(ctx, now + 0.16, 0.001, 0.10, 800, 8000, 0.60);
        this.tone(ctx, now + 0.18, 880, 0.18, 0.005, 0.20, "sine");
        break;
      case "cursed":
        // Dark dissonant chord
        this.tone(ctx, now,        220, 0.18, 0.01, 0.35, "triangle");
        this.tone(ctx, now,        233, 0.12, 0.01, 0.30, "triangle"); // tritone dissonance
        this.noise(ctx, now + 0.05, 0.005, 0.18, 40, 200, 0.40);
        break;
      case "frozen":
        // High crystalline shimmer
        this.tone(ctx, now,        2093, 0.09, 0.003, 0.15, "sine");
        this.tone(ctx, now + 0.05, 2637, 0.08, 0.003, 0.13, "sine");
        this.tone(ctx, now + 0.10, 3136, 0.06, 0.003, 0.12, "sine");
        this.noise(ctx, now + 0.02, 0.003, 0.12, 3000, 8000, 0.15);
        break;
    }
  }
}

export const soundEngine = new SoundEngine();

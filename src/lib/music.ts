// Procedurally synthesized background music using Web Audio API.
// All sounds are generated on the fly — no audio files required.

type NoteSeq = Array<[number, number]>; // [freq_hz, beats]  freq=0 is a rest

interface Layer {
  notes: NoteSeq;
  wave: OscillatorType;
  vol: number;
  attack: number;
  release: number;
  filterFreq?: number;
  filterQ?: number;
  detune?: number;
}

interface TrackDef {
  bpm: number;
  layers: Layer[];
}

type TrackName = "map" | "battle" | "shop" | "forge";

// ─── Note sequences ────────────────────────────────────────────────────────────

// Map theme — D minor pentatonic, 75 BPM, 8-beat loop
const MAP_BASS: NoteSeq = [[73.42,2],[87.31,2],[98.00,2],[130.81,2]];
const MAP_MELODY: NoteSeq = [
  [293.66,0.5],[349.23,0.5],[440.00,0.5],[523.25,0.5],
  [440.00,0.5],[392.00,0.5],[349.23,1],
  [293.66,0.5],[349.23,0.5],[440.00,0.5],[587.33,0.5],
  [523.25,0.5],[440.00,0.5],[392.00,0.5],[0,0.5],
];
const MAP_PAD: NoteSeq = [[146.83,4],[196.00,4]];

// Battle theme — chiptune, D minor, 144 BPM, 16-beat loop
// Bass: octave-bounce arpeggio (Dm → Bb → Am → G)
const BATTLE_BASS: NoteSeq = [
  [73.42,0.5],[146.83,0.5],[87.31,0.5],[146.83,0.5],
  [73.42,0.5],[146.83,0.5],[87.31,0.5],[146.83,0.5],
  [58.27,0.5],[116.54,0.5],[73.42,0.5],[116.54,0.5],
  [58.27,0.5],[116.54,0.5],[73.42,0.5],[116.54,0.5],
  [55.00,0.5],[110.00,0.5],[65.41,0.5],[110.00,0.5],
  [55.00,0.5],[110.00,0.5],[65.41,0.5],[110.00,0.5],
  [49.00,0.5],[98.00,0.5],[58.27,0.5],[55.00,0.5],
  [49.00,0.5],[98.00,0.5],[58.27,0.5],[55.00,0.5],
];
// Melody: fast 16th-note runs
const BATTLE_MELODY: NoteSeq = [
  [587.33,0.25],[523.25,0.25],[440.00,0.25],[349.23,0.25],[293.66,0.25],[349.23,0.25],[440.00,0.5],
  [587.33,0.25],[523.25,0.25],[466.16,0.25],[392.00,0.25],[466.16,0.25],[523.25,0.25],[587.33,0.5],
  [440.00,0.25],[392.00,0.25],[349.23,0.25],[329.63,0.25],[293.66,0.25],[349.23,0.25],[440.00,0.5],
  [392.00,0.25],[440.00,0.25],[466.16,0.25],[440.00,0.25],[392.00,0.5],[349.23,0.25],[329.63,0.25],
  [587.33,0.5],[698.46,0.5],[659.25,0.25],[587.33,0.25],[523.25,0.25],[466.16,0.25],
  [440.00,0.5],[523.25,0.5],[466.16,0.25],[440.00,0.25],[392.00,0.25],[349.23,0.25],
  [440.00,0.25],[466.16,0.25],[523.25,0.25],[587.33,0.25],[659.25,0.25],[698.46,0.25],[784.00,0.5],
  [698.46,0.25],[659.25,0.25],[587.33,0.5],[440.00,0.5],[587.33,0.5],
];

// Shop theme — G major, 85 BPM, 8-beat loop
const SHOP_BASS: NoteSeq = [[98.00,2],[146.83,2],[130.81,2],[146.83,2]];
const SHOP_MELODY: NoteSeq = [
  [392.00,0.5],[440.00,0.5],[493.88,0.5],[587.33,0.5],
  [493.88,0.5],[440.00,0.5],[392.00,1],
  [440.00,0.5],[493.88,0.5],[523.25,0.5],[493.88,0.5],
  [440.00,1],[392.00,1],
];

// Forge theme — E minor, 80 BPM, 8-beat loop
const FORGE_BASS: NoteSeq = [[82.41,2],[98.00,2],[82.41,2],[123.47,2]];
const FORGE_MELODY: NoteSeq = [
  [329.63,1],[392.00,0.5],[493.88,0.5],[440.00,1],[392.00,0.5],[369.99,0.5],
  [329.63,0.5],[293.66,0.5],[329.63,0.5],[392.00,0.5],[493.88,1],[659.25,1],
];

// ─── Track definitions ─────────────────────────────────────────────────────────

const TRACKS: Record<TrackName, TrackDef> = {
  map: {
    bpm: 75,
    layers: [
      { notes: MAP_BASS,   wave: "triangle", vol: 0.10, attack: 0.03, release: 0.12 },
      { notes: MAP_MELODY, wave: "sine",     vol: 0.07, attack: 0.015, release: 0.07 },
      { notes: MAP_PAD,    wave: "sawtooth", vol: 0.04, attack: 0.25, release: 0.35, filterFreq: 600, filterQ: 0.8 },
    ],
  },
  battle: {
    bpm: 144,
    layers: [
      { notes: BATTLE_BASS,   wave: "square", vol: 0.06, attack: 0.005, release: 0.025, filterFreq: 800, filterQ: 0.5 },
      { notes: BATTLE_MELODY, wave: "square", vol: 0.05, attack: 0.005, release: 0.020, filterFreq: 1800, filterQ: 0.5 },
    ],
  },
  shop: {
    bpm: 85,
    layers: [
      { notes: SHOP_BASS,   wave: "triangle", vol: 0.09, attack: 0.03, release: 0.12 },
      { notes: SHOP_MELODY, wave: "sine",     vol: 0.08, attack: 0.015, release: 0.07 },
    ],
  },
  forge: {
    bpm: 80,
    layers: [
      { notes: FORGE_BASS,   wave: "triangle", vol: 0.10, attack: 0.04, release: 0.15 },
      { notes: FORGE_MELODY, wave: "sine",     vol: 0.07, attack: 0.02, release: 0.10 },
    ],
  },
};

// ─── Engine ────────────────────────────────────────────────────────────────────

class MusicEngine {
  private ctx: AudioContext | null = null;
  private _muted = false;
  private _volume = 0.22;
  private currentTrack: TrackName | null = null;
  private loopTimeout: ReturnType<typeof setTimeout> | null = null;
  // Each play() call gets its own gain node so old pre-scheduled notes
  // can be silenced independently without affecting the new track.
  private sessionGain: GainNode | null = null;

  private _getCtx(): AudioContext | null {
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

  private _newSessionGain(ctx: AudioContext): GainNode {
    // Fade out and disconnect the old session so its pre-scheduled notes go silent.
    if (this.sessionGain) {
      const old = this.sessionGain;
      const now = ctx.currentTime;
      old.gain.cancelScheduledValues(now);
      old.gain.setValueAtTime(old.gain.value, now);
      old.gain.linearRampToValueAtTime(0, now + 0.35);
      setTimeout(() => { try { old.disconnect(); } catch { /* already gone */ } }, 500);
    }
    const g = ctx.createGain();
    g.gain.value = 0;
    g.connect(ctx.destination);
    this.sessionGain = g;
    return g;
  }

  private _scheduleNote(
    ctx: AudioContext,
    sessionGain: GainNode,
    layer: Layer,
    freq: number,
    when: number,
    dur: number
  ) {
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = layer.wave;
    osc.frequency.value = freq;
    if (layer.detune !== undefined) osc.detune.value = layer.detune;

    let node: AudioNode = osc;
    if (layer.filterFreq !== undefined) {
      const f = ctx.createBiquadFilter();
      f.type = "lowpass";
      f.frequency.value = layer.filterFreq;
      if (layer.filterQ !== undefined) f.Q.value = layer.filterQ;
      osc.connect(f);
      node = f;
    }

    node.connect(gain);
    gain.connect(sessionGain);

    const atk = layer.attack;
    const rel = Math.min(layer.release, dur * 0.4);
    const sustain = Math.max(0, dur - atk - rel);

    gain.gain.setValueAtTime(0, when);
    gain.gain.linearRampToValueAtTime(layer.vol, when + atk);
    gain.gain.setValueAtTime(layer.vol, when + atk + sustain);
    gain.gain.exponentialRampToValueAtTime(0.0001, when + atk + sustain + rel);

    osc.start(when);
    osc.stop(when + dur + 0.01);
  }

  private _scheduleTrack(track: TrackDef, ctx: AudioContext, sessionGain: GainNode, startAt: number): number {
    const beatLen = 60 / track.bpm;
    let loopDur = 0;

    for (const layer of track.layers) {
      let t = startAt;
      const layerBeats = layer.notes.reduce((s, [, d]) => s + d, 0);
      loopDur = Math.max(loopDur, layerBeats * beatLen);

      for (const [freq, dur] of layer.notes) {
        const d = dur * beatLen;
        if (freq > 0) {
          this._scheduleNote(ctx, sessionGain, layer, freq, t, d);
        }
        t += d;
      }
    }

    return loopDur;
  }

  // `gain` is captured so the loop stops itself if a new session has started.
  private _loopFrom(track: TrackDef, ctx: AudioContext, gain: GainNode, startAt: number) {
    const dur = this._scheduleTrack(track, ctx, gain, startAt);
    const nextStart = startAt + dur;
    const msUntilNext = (nextStart - ctx.currentTime - 0.15) * 1000;

    this.loopTimeout = setTimeout(() => {
      this.loopTimeout = null;
      if (this.sessionGain === gain) this._loopFrom(track, ctx, gain, nextStart);
    }, Math.max(0, msUntilNext));
  }

  play(trackName: TrackName) {
    if (this.currentTrack === trackName) return;

    if (this.loopTimeout) { clearTimeout(this.loopTimeout); this.loopTimeout = null; }

    const ctx = this._getCtx();
    if (!ctx) return;

    this.currentTrack = trackName;
    const gain = this._newSessionGain(ctx);
    const now = ctx.currentTime;

    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(this._muted ? 0 : this._volume, now + 0.5);

    this._loopFrom(TRACKS[trackName], ctx, gain, now + 0.05);
  }

  stop() {
    if (this.loopTimeout) { clearTimeout(this.loopTimeout); this.loopTimeout = null; }
    this.currentTrack = null;

    const ctx = this._getCtx();
    if (ctx && this.sessionGain) {
      const old = this.sessionGain;
      const now = ctx.currentTime;
      old.gain.cancelScheduledValues(now);
      old.gain.setValueAtTime(old.gain.value, now);
      old.gain.linearRampToValueAtTime(0, now + 0.4);
      setTimeout(() => { try { old.disconnect(); } catch { /* ok */ } }, 600);
      this.sessionGain = null;
    }
  }

  setMuted(muted: boolean) {
    this._muted = muted;
    const ctx = this._getCtx();
    if (!ctx || !this.sessionGain) return;
    const now = ctx.currentTime;
    this.sessionGain.gain.cancelScheduledValues(now);
    this.sessionGain.gain.setValueAtTime(this.sessionGain.gain.value, now);
    this.sessionGain.gain.linearRampToValueAtTime(muted ? 0 : this._volume, now + 0.25);
  }
}

export const musicEngine = new MusicEngine();

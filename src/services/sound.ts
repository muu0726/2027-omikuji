/**
 * 外部/同梱オーディオアセット優先 + 純ノイズ共振 Web Audio 合成フォールバック。
 * 音声ファイルを差し替えるだけで実録音に交換可能。
 */
export const SOUND_ASSETS: {
  shake: string | null;
  drawer: string | null;
  result: string | null;
} = {
  shake: "/sounds/shake.m4a",
  drawer: "/sounds/drawer.m4a",
  result: "/sounds/result.m4a"
};

type AssetKey = keyof typeof SOUND_ASSETS;

export class SoundEngine {
  private ctx: AudioContext | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private decoded: Record<AssetKey, AudioBuffer | null> = {
    shake: null,
    drawer: null,
    result: null
  };
  private preloadStarted = false;
  private muted = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (!this.muted) {
      this.ensureContext();
      this.playStartSound();
    }
    return this.muted;
  }

  public ensureContext(): AudioContext | null {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;

    if (!this.ctx) {
      this.ctx = new AudioCtx();
      this.noiseBuffer = this.createNoiseBuffer(this.ctx, 1.2);
      this.preloadAssets();
    }
    if (this.ctx.state === "suspended") {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public unlockSync(): void {
    const ctx = this.ensureContext();
    if (!ctx) return;
    try {
      const silent = ctx.createBuffer(1, 1, 22050);
      const src = ctx.createBufferSource();
      src.buffer = silent;
      src.connect(ctx.destination);
      src.start(0);
    } catch {
      // Ignore unlock failures on restricted browsers
    }
  }

  private createNoiseBuffer(ctx: AudioContext, durationSec: number): AudioBuffer {
    const len = Math.floor(ctx.sampleRate * durationSec);
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let prev = 0;
    for (let i = 0; i < len; i++) {
      const w = Math.random() * 2 - 1;
      data[i] = w * 0.78 + prev * 0.22;
      prev = w;
    }
    return buffer;
  }

  private preloadAssets(): void {
    if (this.preloadStarted || !this.ctx) return;
    this.preloadStarted = true;
    const keys: AssetKey[] = ["shake", "drawer", "result"];
    for (const key of keys) {
      const url = SOUND_ASSETS[key];
      if (!url) continue;
      void this.loadAsset(key, url);
    }
  }

  private async loadAsset(key: AssetKey, url: string): Promise<void> {
    if (!this.ctx) return;
    try {
      const res = await fetch(url, { cache: "force-cache" });
      if (!res.ok) return;
      const ab = await res.arrayBuffer();
      this.decoded[key] = await this.ctx.decodeAudioData(ab);
    } catch {
      this.decoded[key] = null;
    }
  }

  private playBuffer(key: AssetKey, gainVal: number, rate: number): boolean {
    if (!this.ctx || !this.decoded[key]) return false;
    const src = this.ctx.createBufferSource();
    src.buffer = this.decoded[key];
    src.playbackRate.setValueAtTime(rate, this.ctx.currentTime);
    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(gainVal, this.ctx.currentTime);
    src.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(this.ctx.currentTime);
    return true;
  }

  private woodKnock(
    ctx: AudioContext,
    dest: AudioNode,
    when: number,
    freq: number,
    q: number,
    gainPeak: number,
    decayMs: number
  ): void {
    if (!this.noiseBuffer) return;
    const dur = Math.max(0.012, decayMs / 1000);
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(freq, when);
    bp.Q.setValueAtTime(q, when);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(Math.min(5800, freq * 2.4), when);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(gainPeak, when + 0.0018);
    env.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    src.connect(bp);
    bp.connect(lp);
    lp.connect(env);
    env.connect(dest);

    src.start(when, Math.random() * 0.6, dur + 0.02);
    src.stop(when + dur + 0.03);
  }

  private rustle(
    ctx: AudioContext,
    dest: AudioNode,
    when: number,
    centerFreq: number,
    q: number,
    gainPeak: number,
    durationSec: number
  ): void {
    if (!this.noiseBuffer) return;
    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(centerFreq, when);
    bp.frequency.linearRampToValueAtTime(
      centerFreq * (0.88 + Math.random() * 0.24),
      when + durationSec
    );
    bp.Q.setValueAtTime(q, when);

    const lp = ctx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.setValueAtTime(6000, when);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, when);
    env.gain.linearRampToValueAtTime(gainPeak, when + durationSec * 0.16);
    env.gain.exponentialRampToValueAtTime(0.0001, when + durationSec);

    src.connect(bp);
    bp.connect(lp);
    lp.connect(env);
    env.connect(dest);

    src.start(when, Math.random() * 0.5, durationSec + 0.02);
    src.stop(when + durationSec + 0.03);
  }

  public playStartSound(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.55, now);
    master.connect(ctx.destination);
    this.woodKnock(ctx, master, now, 1180, 9.5, 0.42, 42);
    this.woodKnock(ctx, master, now, 560, 5.5, 0.28, 55);
  }

  public playShakeSound(intensity = 1): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const norm = Math.max(0.65, Math.min(1.4, intensity));
    if (
      this.playBuffer(
        "shake",
        Math.min(1.0, 0.72 * norm),
        0.92 + Math.random() * 0.14 + (norm - 1) * 0.09
      )
    ) {
      return;
    }

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.85 * Math.min(1.15, norm), now);
    master.connect(ctx.destination);

    this.rustle(ctx, master, now + 0.002, 1950 + Math.random() * 520, 2.2, 0.2 * norm, 0.075);
    this.rustle(ctx, master, now + 0.012, 3650 + Math.random() * 900, 3.0, 0.14 * norm, 0.065);

    const hits = Math.round(4 + norm * 2);
    for (let i = 0; i < hits; i++) {
      const t = now + i * (0.011 + Math.random() * 0.012) + Math.random() * 0.006;
      if (i === 0 || i === 2) {
        this.woodKnock(ctx, master, t, 460 + Math.random() * 140, 6.8, 0.36, 48 + Math.random() * 18);
      }
      this.woodKnock(ctx, master, t, 1180 + Math.random() * 540, 10.5, 0.26, 24 + Math.random() * 16);
      if (Math.random() < 0.65) {
        this.woodKnock(ctx, master, t + 0.002, 2350 + Math.random() * 680, 6.0, 0.12, 14 + Math.random() * 8);
      }
    }

    const tail = now + 0.088 + Math.random() * 0.032;
    this.rustle(ctx, master, tail, 2250 + Math.random() * 600, 2.5, 0.11 * norm, 0.06);
    for (let i = 0; i < 3; i++) {
      const t = tail + i * (0.016 + Math.random() * 0.018);
      this.woodKnock(ctx, master, t, 520 + Math.random() * 150, 6.5, 0.18, 34 + Math.random() * 14);
      this.woodKnock(ctx, master, t + 0.003, 1320 + Math.random() * 580, 11.0, 0.15, 18 + Math.random() * 12);
    }
  }

  public playStickEmergeSound(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.75, now);
    master.connect(ctx.destination);
    this.rustle(ctx, master, now, 2200, 2.8, 0.22, 0.14);
    this.woodKnock(ctx, master, now + 0.11, 1340, 10.5, 0.34, 38);
    this.woodKnock(ctx, master, now + 0.112, 620, 6.2, 0.22, 46);
  }

  public playCabinetAppearSound(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.72, now);
    master.connect(ctx.destination);
    this.woodKnock(ctx, master, now, 320, 5.2, 0.38, 120);
    this.woodKnock(ctx, master, now + 0.035, 580, 6.5, 0.26, 85);
    this.rustle(ctx, master, now + 0.01, 1100, 1.8, 0.12, 0.2);
  }

  public playDrawerSlideSound(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    if (this.playBuffer("drawer", 0.85, 0.97 + Math.random() * 0.06)) return;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.78, now);
    master.connect(ctx.destination);

    const src = ctx.createBufferSource();
    src.buffer = this.noiseBuffer;
    const bp = ctx.createBiquadFilter();
    bp.type = "bandpass";
    bp.frequency.setValueAtTime(420, now);
    bp.frequency.linearRampToValueAtTime(860, now + 0.26);
    bp.frequency.linearRampToValueAtTime(520, now + 0.42);
    bp.Q.setValueAtTime(2.8, now);

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, now);
    env.gain.linearRampToValueAtTime(0.32, now + 0.05);
    env.gain.linearRampToValueAtTime(0.24, now + 0.34);
    env.gain.exponentialRampToValueAtTime(0.0001, now + 0.46);

    src.connect(bp);
    bp.connect(env);
    env.connect(master);
    src.start(now, Math.random() * 0.4, 0.52);
    src.stop(now + 0.54);

    this.woodKnock(ctx, master, now + 0.42, 690, 7.2, 0.32, 52);
    this.woodKnock(ctx, master, now + 0.425, 1280, 9.0, 0.16, 26);
  }

  public playScrollEmergeSound(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.72, now);
    master.connect(ctx.destination);
    this.rustle(ctx, master, now, 2100, 2.0, 0.18, 0.28);
    this.rustle(ctx, master, now + 0.07, 3800, 3.2, 0.11, 0.22);
    this.woodKnock(ctx, master, now + 0.03, 960, 8.0, 0.16, 30);
  }

  public playScrollUnrollSound(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.75, now);
    master.connect(ctx.destination);
    this.rustle(ctx, master, now, 1850, 1.7, 0.22, 0.44);
    this.rustle(ctx, master, now + 0.08, 3400, 2.4, 0.14, 0.36);
    window.setTimeout(() => this.playResultSound(), 140);
  }

  public playResultSound(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    if (this.playBuffer("result", 0.85, 1.0)) return;

    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.8, now);
    master.connect(ctx.destination);

    this.woodKnock(ctx, master, now, 1420, 11, 0.58, 72);
    this.woodKnock(ctx, master, now, 710, 7, 0.36, 86);
    this.woodKnock(ctx, master, now + 0.002, 2680, 6.5, 0.24, 32);

    const bellStart = now + 0.085;
    [0, 0.032, 0.068].forEach((offset, idx) => {
      this.rustle(ctx, master, bellStart + offset, 4400 + idx * 850, 4.2, idx === 0 ? 0.16 : 0.09, 0.16);
    });

    [
      { freq: 1975.5, vol: 0.075, dur: 1.9 },
      { freq: 2637.0, vol: 0.085, dur: 1.75 },
      { freq: 3520.0, vol: 0.068, dur: 1.5 },
      { freq: 4698.6, vol: 0.048, dur: 1.25 },
      { freq: 5919.9, vol: 0.03, dur: 1.0 }
    ].forEach((p, idx) => {
      const t = bellStart + idx * 0.009;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.setValueAtTime(p.freq, t);
      osc.frequency.exponentialRampToValueAtTime(p.freq * 0.996, t + p.dur);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(p.vol, t + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + p.dur);
      osc.connect(gain);
      gain.connect(master);
      osc.start(t);
      osc.stop(t + p.dur + 0.04);
    });
  }
}

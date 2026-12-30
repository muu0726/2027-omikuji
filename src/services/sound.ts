/**
 * 外部/同梱オーディオアセット優先 + 純ノイズ共振 Web Audio 合成フォールバック。
 * 音声ファイルを差し替えるだけで実録音に交換可能。
 */
export const SOUND_ASSETS: {
  shake: string | null;
  drawer: string | null;
  result: string | null;
} = {
  shake: "/sounds/shake.m4a?v=2",
  drawer: "/sounds/drawer.m4a",
  result: "/sounds/result.m4a"
};

type AssetKey = keyof typeof SOUND_ASSETS;

const SHAKE_SUSTAIN_MS = 1400;
const SHAKE_FADE_OUT_SEC = 0.22;
const SHAKE_STOP_FADE_SEC = 0.045;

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

  // 持続・延長再生用の振る音ステート
  private shakeLoopGain: GainNode | null = null;
  private shakeLoopSource: AudioBufferSourceNode | null = null;
  private shakeFallbackInterval: number | null = null;
  private shakeStopTimer: number | null = null;
  private shakeActive = false;

  public isMuted(): boolean {
    return this.muted;
  }

  public isShakePlaying(): boolean {
    return this.shakeActive;
  }

  public setMuted(next: boolean): void {
    this.muted = next;
    if (next) {
      this.stopShakeSound(0.02);
    }
  }

  public toggleMute(): boolean {
    this.muted = !this.muted;
    if (this.muted) {
      this.stopShakeSound(0.02);
    } else {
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

  private triggerBambooShiftBurst(
    ctx: AudioContext,
    dest: AudioNode,
    now: number,
    norm: number
  ): void {
    if (!this.noiseBuffer) return;

    // 細い竹棒同士が擦れ合う乾いた摩擦音
    this.rustle(ctx, dest, now + 0.002, 2900 + Math.random() * 1100, 2.2, 0.14 * norm, 0.095);
    this.rustle(ctx, dest, now + 0.018, 4300 + Math.random() * 1200, 2.9, 0.1 * norm, 0.085);

    // 何十本もの細い竹棒がぶつかる細密マイクロクリック（8〜12回 / ~100ms）
    const hits = 8 + Math.floor(Math.random() * 5);
    for (let i = 0; i < hits; i++) {
      const t = now + i * (0.0065 + Math.random() * 0.0055) + Math.random() * 0.004;
      const clickGain = (0.14 + Math.random() * 0.14) * norm;
      this.woodKnock(ctx, dest, t, 1950 + Math.random() * 1950, 12 + Math.random() * 6, clickGain, 12 + Math.random() * 10);
      if (Math.random() < 0.72) {
        this.woodKnock(
          ctx,
          dest,
          t + 0.001,
          3800 + Math.random() * 1800,
          8 + Math.random() * 4,
          clickGain * 0.48,
          8 + Math.random() * 6
        );
      }
    }

    // 六角木筒の控えめな中空木質共鳴（1〜2回）
    const wallHits = 1 + (Math.random() < 0.55 ? 1 : 0);
    for (let w = 0; w < wallHits; w++) {
      const wt = now + w * (0.032 + Math.random() * 0.025) + Math.random() * 0.012;
      this.woodKnock(ctx, dest, wt, 750 + Math.random() * 300, 6.2 + Math.random() * 2.2, 0.16 * norm, 32 + Math.random() * 14);
    }
  }

  private teardownShakeNodes(): void {
    if (this.shakeStopTimer !== null) {
      window.clearTimeout(this.shakeStopTimer);
      this.shakeStopTimer = null;
    }
    if (this.shakeFallbackInterval !== null) {
      window.clearInterval(this.shakeFallbackInterval);
      this.shakeFallbackInterval = null;
    }
    const src = this.shakeLoopSource;
    const gain = this.shakeLoopGain;
    this.shakeLoopSource = null;
    this.shakeLoopGain = null;
    this.shakeActive = false;

    if (src) {
      try {
        src.stop();
      } catch {
        // Already stopped
      }
      try {
        src.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
    if (gain) {
      try {
        gain.disconnect();
      } catch {
        // Ignore disconnect errors
      }
    }
  }

  private holdAudioParam(param: AudioParam, now: number, fallbackValue: number): void {
    const maybeHold = param as AudioParam & { cancelAndHoldAtTime?: (cancelTime: number) => AudioParam };
    if (typeof maybeHold.cancelAndHoldAtTime === "function") {
      maybeHold.cancelAndHoldAtTime(now);
    } else {
      param.cancelScheduledValues(now);
      param.setValueAtTime(fallbackValue, now);
    }
  }

  public stopShakeSound(fadeSec = SHAKE_STOP_FADE_SEC): void {
    if (this.shakeStopTimer !== null) {
      window.clearTimeout(this.shakeStopTimer);
      this.shakeStopTimer = null;
    }
    if (this.shakeFallbackInterval !== null) {
      window.clearInterval(this.shakeFallbackInterval);
      this.shakeFallbackInterval = null;
    }

    const src = this.shakeLoopSource;
    const gain = this.shakeLoopGain;
    const wasActive = this.shakeActive || Boolean(src) || Boolean(gain);
    this.shakeLoopSource = null;
    this.shakeLoopGain = null;
    this.shakeActive = false;

    if (!wasActive) return;

    const ctx = this.ctx;
    if (gain && ctx) {
      const now = ctx.currentTime;
      const safeFade = Math.max(0.015, fadeSec);
      try {
        this.holdAudioParam(gain.gain, now, Math.max(0.0001, gain.gain.value));
        gain.gain.linearRampToValueAtTime(0.0001, now + safeFade);
      } catch {
        // Ignore audio param errors
      }
      window.setTimeout(() => {
        if (src) {
          try {
            src.stop();
          } catch {
            // Already stopped
          }
          try {
            src.disconnect();
          } catch {
            // Ignore
          }
        }
        try {
          gain.disconnect();
        } catch {
          // Ignore
        }
      }, Math.ceil((safeFade + 0.02) * 1000));
    } else {
      if (src) {
        try {
          src.stop();
        } catch {
          // Ignore
        }
        try {
          src.disconnect();
        } catch {
          // Ignore
        }
      }
      if (gain) {
        try {
          gain.disconnect();
        } catch {
          // Ignore
        }
      }
    }
  }

  public playShakeSound(intensity = 1, durationMs = SHAKE_SUSTAIN_MS): void {
    if (this.muted) {
      this.stopShakeSound(0.02);
      return;
    }
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;

    const norm = Math.max(0.65, Math.min(1.4, intensity));
    const safeDurMs = Math.max(350, durationMs);
    const now = ctx.currentTime;
    const targetGain = Math.min(0.95, 0.68 * norm);
    const rate = 0.96 + (norm - 0.85) * 0.14 + (Math.random() - 0.5) * 0.05;

    if (!this.shakeActive || !this.shakeLoopGain) {
      const masterGain = ctx.createGain();
      masterGain.gain.setValueAtTime(0.0001, now);
      masterGain.gain.linearRampToValueAtTime(targetGain, now + 0.035);
      masterGain.connect(ctx.destination);
      this.shakeLoopGain = masterGain;

      const buffer = this.decoded.shake;
      if (buffer) {
        const src = ctx.createBufferSource();
        src.buffer = buffer;
        src.loop = true;
        src.playbackRate.setValueAtTime(rate, now);
        src.connect(masterGain);
        const offset = Math.random() * Math.max(0, buffer.duration - 0.1);
        src.start(now, offset);
        this.shakeLoopSource = src;
      } else {
        // Web Audio API フォールバック: 細竹の衝突＋擦れ音を定期スケジュール
        this.triggerBambooShiftBurst(ctx, masterGain, now, norm);
        this.shakeFallbackInterval = window.setInterval(() => {
          if (!this.shakeActive || !this.shakeLoopGain || !this.ctx || this.muted) return;
          this.triggerBambooShiftBurst(this.ctx, this.shakeLoopGain, this.ctx.currentTime, 0.82 + Math.random() * 0.24);
        }, 130);
      }

      // 初動のアタック感を補強（ループの二重起動はしない）
      this.triggerBambooShiftBurst(ctx, masterGain, now, norm * 0.55);
      this.shakeActive = true;
    } else {
      // 連続して振った場合は持続時間を延長し、滑らかに強弱だけ更新
      if (this.shakeStopTimer !== null) {
        window.clearTimeout(this.shakeStopTimer);
        this.shakeStopTimer = null;
      }
      const g = this.shakeLoopGain.gain;
      this.holdAudioParam(g, now, Math.max(0.05, g.value));
      g.linearRampToValueAtTime(targetGain, now + 0.06);

      if (this.shakeLoopSource) {
        this.holdAudioParam(this.shakeLoopSource.playbackRate, now, this.shakeLoopSource.playbackRate.value);
        this.shakeLoopSource.playbackRate.linearRampToValueAtTime(rate, now + 0.08);
      }

      this.triggerBambooShiftBurst(ctx, this.shakeLoopGain, now, norm * 0.5);
    }

    // 持続時間後に自然フェードアウトして停止
    const fadeStartSec = Math.max(0.08, (safeDurMs - SHAKE_FADE_OUT_SEC * 1000) / 1000);
    const endSec = safeDurMs / 1000;
    const gainParam = this.shakeLoopGain.gain;
    gainParam.setValueAtTime(targetGain, now + fadeStartSec);
    gainParam.linearRampToValueAtTime(0.0001, now + endSec);

    this.shakeStopTimer = window.setTimeout(() => {
      this.teardownShakeNodes();
    }, safeDurMs + 30);
  }

  public playStickEmergeSound(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.noiseBuffer) return;
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.75, now);
    master.connect(ctx.destination);
    // 1本の細い竹棒が束の間からスッと滑り出る音
    this.rustle(ctx, master, now, 2850, 2.9, 0.2, 0.16);
    this.rustle(ctx, master, now + 0.025, 4400, 3.6, 0.11, 0.12);
    this.woodKnock(ctx, master, now + 0.105, 2350, 13.0, 0.28, 22);
    this.woodKnock(ctx, master, now + 0.108, 1380, 10.5, 0.24, 34);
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

import type { FortuneTheme } from "../types";

interface AmbientParticle {
  kind: "orb" | "sakura" | "gold";
  x: number;
  y: number;
  size: number;
  vx: number;
  vy: number;
  rot: number;
  vrot: number;
  phase: number;
  alpha: number;
}

interface BurstParticle {
  kind: "spark" | "sakura" | "confetti";
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  rot: number;
  vrot: number;
  color: string;
}

export class ParticleCanvas {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private viewW = window.innerWidth;
  private viewH = window.innerHeight;
  private ambient: AmbientParticle[] = [];
  private burst: BurstParticle[] = [];
  private lastFrame = performance.now();
  private reducedMotion = false;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const context = canvas.getContext("2d");
    if (!context) {
      throw new Error("Canvas 2D context is unavailable");
    }
    this.ctx = context;
    this.reducedMotion = Boolean(
      typeof window.matchMedia === "function" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches
    );
    this.init();
    window.addEventListener("resize", () => this.resize());
    window.requestAnimationFrame((now) => this.tick(now));
  }

  private resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.viewW = window.innerWidth;
    this.viewH = window.innerHeight;
    this.canvas.width = Math.floor(this.viewW * dpr);
    this.canvas.height = Math.floor(this.viewH * dpr);
    this.canvas.style.width = `${this.viewW}px`;
    this.canvas.style.height = `${this.viewH}px`;
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  private createAmbient(randomY: boolean): AmbientParticle {
    const r = Math.random();
    const kind: AmbientParticle["kind"] = r < 0.42 ? "sakura" : r < 0.72 ? "gold" : "orb";
    return {
      kind,
      x: Math.random() * this.viewW,
      y: randomY ? Math.random() * this.viewH : -20 - Math.random() * 40,
      size:
        kind === "sakura"
          ? 6 + Math.random() * 6
          : kind === "gold"
            ? 3 + Math.random() * 4.5
            : 1.5 + Math.random() * 2.5,
      vx: (kind === "orb" ? (Math.random() - 0.5) * 14 : -14 + Math.random() * 28) * (this.reducedMotion ? 0.3 : 1),
      vy: (kind === "orb" ? -10 - Math.random() * 18 : 22 + Math.random() * 34) * (this.reducedMotion ? 0.3 : 1),
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 2.6 * (this.reducedMotion ? 0.25 : 1),
      phase: Math.random() * Math.PI * 2,
      alpha: kind === "orb" ? 0.35 + Math.random() * 0.5 : 0.65 + Math.random() * 0.3
    };
  }

  private init(): void {
    this.resize();
    const count = this.reducedMotion
      ? 6
      : Math.min(44, Math.max(24, Math.floor((this.viewW * this.viewH) / 11500)));
    this.ambient = Array.from({ length: count }, () => this.createAmbient(true));
  }

  public spawnShakeSparks(): void {
    if (this.reducedMotion) return;
    const cx = this.viewW * 0.5;
    const cy = this.viewH * 0.45;
    for (let i = 0; i < 12; i++) {
      const angle = Math.random() * Math.PI * 2;
      const speed = 70 + Math.random() * 140;
      this.burst.push({
        kind: "spark",
        x: cx + (Math.random() - 0.5) * 64,
        y: cy + (Math.random() - 0.5) * 84,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 40,
        size: 2.2 + Math.random() * 3.2,
        life: 0,
        maxLife: 0.45 + Math.random() * 0.3,
        rot: 0,
        vrot: 0,
        color: i % 2 === 0 ? "#fff2b2" : "#e5b94c"
      });
    }
  }

  public spawnResultBurst(theme: FortuneTheme = "gold"): void {
    if (this.reducedMotion) return;
    const cx = this.viewW * 0.5;
    const cy = this.viewH * 0.38;
    let colors = ["#fff2b2", "#e5b94c", "#ffd6df", "#ffffff", "#e24734", "#f8b4c4"];
    if (theme === "sumi") {
      colors = ["#e8edf2", "#c8d0dc", "#ffffff", "#6f7f96", "#c4453a"];
    } else if (theme === "indigo") {
      colors = ["#dbe5f4", "#a9bddb", "#ffffff", "#e5b94c"];
    } else if (theme === "sage") {
      colors = ["#e2efe0", "#c2dcc0", "#fff2b2", "#ffd6df"];
    }

    for (let i = 0; i < 90; i++) {
      const angle = -Math.PI * 0.5 + (Math.random() - 0.5) * Math.PI * 1.45;
      const speed = 150 + Math.random() * 350;
      const isPetal = theme !== "sumi" && Math.random() < 0.34;
      this.burst.push({
        kind: isPetal ? "sakura" : "confetti",
        x: cx + (Math.random() - 0.5) * 32,
        y: cy + (Math.random() - 0.5) * 20,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed - 70,
        size: isPetal ? 7 + Math.random() * 6 : 5 + Math.random() * 6,
        life: 0,
        maxLife: 2.0 + Math.random() * 1.4,
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * 8,
        color: isPetal
          ? Math.random() < 0.5
            ? "#ffd4df"
            : "#f9a8ba"
          : colors[i % colors.length]
      });
    }
  }

  private drawSakura(size: number, fillStyle: string): void {
    const c = this.ctx;
    c.fillStyle = fillStyle;
    c.beginPath();
    c.moveTo(0, size * 0.65);
    c.bezierCurveTo(-size * 0.9, size * 0.25, -size * 0.85, -size * 0.75, -size * 0.2, -size * 0.55);
    c.lineTo(0, -size * 0.28);
    c.lineTo(size * 0.2, -size * 0.55);
    c.bezierCurveTo(size * 0.85, -size * 0.75, size * 0.9, size * 0.25, 0, size * 0.65);
    c.closePath();
    c.fill();
  }

  private tick(now: number): void {
    const dt = Math.min(0.05, (now - this.lastFrame) / 1000);
    this.lastFrame = now;
    const c = this.ctx;
    c.clearRect(0, 0, this.viewW, this.viewH);

    for (let i = 0; i < this.ambient.length; i++) {
      const p = this.ambient[i];
      p.phase += dt * 1.6;
      p.x += (p.vx + Math.sin(p.phase) * (p.kind === "orb" ? 6 : 18)) * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      if (p.kind === "orb") {
        if (p.y < -15) {
          p.y = this.viewH + 15;
          p.x = Math.random() * this.viewW;
        }
      } else {
        if (p.y > this.viewH + 24) {
          this.ambient[i] = this.createAmbient(false);
          continue;
        }
        if (p.x < -24) p.x = this.viewW + 20;
        if (p.x > this.viewW + 24) p.x = -20;
      }

      c.save();
      c.translate(p.x, p.y);
      if (p.kind === "orb") {
        const twinkle = 0.55 + 0.45 * Math.sin(p.phase * 1.8);
        c.globalAlpha = p.alpha * twinkle;
        const g = c.createRadialGradient(0, 0, 0, 0, 0, p.size * 2.8);
        g.addColorStop(0, "#fff8d6");
        g.addColorStop(0.45, "rgba(229,185,76,0.55)");
        g.addColorStop(1, "rgba(229,185,76,0)");
        c.fillStyle = g;
        c.beginPath();
        c.arc(0, 0, p.size * 2.8, 0, Math.PI * 2);
        c.fill();
      } else if (p.kind === "sakura") {
        c.globalAlpha = p.alpha;
        c.rotate(p.rot);
        c.scale(1, 0.72 + 0.28 * Math.sin(p.phase * 1.3));
        this.drawSakura(p.size, "rgba(255, 214, 224, 0.9)");
      } else {
        c.globalAlpha = p.alpha * (0.65 + 0.35 * Math.sin(p.phase * 2.4));
        c.rotate(p.rot);
        c.scale(0.6 + 0.4 * Math.abs(Math.cos(p.phase)), 1);
        c.fillStyle = "#f2c85b";
        c.fillRect(-p.size * 0.5, -p.size * 0.38, p.size, p.size * 0.76);
      }
      c.restore();
    }

    for (let i = this.burst.length - 1; i >= 0; i--) {
      const p = this.burst[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.burst.splice(i, 1);
        continue;
      }
      const t = p.life / p.maxLife;
      p.vy += (p.kind === "spark" ? 260 : 300) * dt;
      p.vx *= 0.985;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.rot += p.vrot * dt;

      c.save();
      c.globalAlpha = Math.max(0, 1 - t * t);
      c.translate(p.x, p.y);
      c.rotate(p.rot);
      if (p.kind === "spark") {
        c.fillStyle = p.color;
        c.beginPath();
        c.arc(0, 0, p.size * (1 - t * 0.5), 0, Math.PI * 2);
        c.fill();
      } else if (p.kind === "sakura") {
        c.scale(1, 0.65 + 0.35 * Math.cos(p.life * 7));
        this.drawSakura(p.size, p.color);
      } else {
        c.scale(0.45 + 0.55 * Math.abs(Math.cos(p.life * 8)), 1);
        c.fillStyle = p.color;
        c.fillRect(-p.size * 0.5, -p.size * 0.35, p.size, p.size * 0.7);
      }
      c.restore();
    }

    window.requestAnimationFrame((t) => this.tick(t));
  }
}

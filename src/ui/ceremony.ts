import type { StoredFortune, ScreenName } from "../types";
import { TOTAL_LOT_COUNT } from "../types";
import type { SoundEngine } from "../services/sound";
import type { ParticleCanvas } from "./particles";

export interface CeremonyDeps {
  sound: SoundEngine;
  particles: ParticleCanvas;
  showScreen: (screen: ScreenName) => void;
  onComplete: (fortune: StoredFortune) => void;
  vibrate: (pattern: number[]) => void;
}

export class CeremonyController {
  private stage = 0;
  private timer: number | null = null;
  private fortune: StoredFortune | null = null;
  private lastTapAt = 0;
  private drawerCells = new Map<number, HTMLElement>();

  private screenShake = document.getElementById("screen-shake")!;
  private screenCeremony = document.getElementById("screen-ceremony")!;
  private ceremonyStageEl = document.getElementById("ceremony-stage")!;
  private cylinderStage = document.getElementById("cylinder-stage")!;
  private cylinderWrap = document.getElementById("cylinder-wrap")!;
  private stickCallout = document.getElementById("stick-callout")!;
  private shakeInstruction = document.getElementById("shake-instruction")!;
  private shakeSubhint = document.getElementById("shake-subhint")!;
  private shakeSkipHint = document.getElementById("shake-skip-hint")!;
  private caption = document.getElementById("ceremony-caption")!;
  private cabinetGrid = document.getElementById("cabinet-grid")!;
  private scrollEl = document.getElementById("ceremony-scroll")!;
  private scrollNoEl = document.getElementById("scroll-inner-no")!;
  private scrollRankEl = document.getElementById("scroll-inner-rank")!;
  private scrollYakuyokeEl = document.getElementById("scroll-inner-yakuyoke")!;
  private scrollSummaryEl = document.getElementById("scroll-inner-summary")!;
  private scrollItems = {
    ganbou: document.getElementById("scroll-item-ganbou")!,
    machibito: document.getElementById("scroll-item-machibito")!,
    usemono: document.getElementById("scroll-item-usemono")!,
    ryokou: document.getElementById("scroll-item-ryokou")!,
    shoubai: document.getElementById("scroll-item-shoubai")!,
    gakumon: document.getElementById("scroll-item-gakumon")!,
    renai: document.getElementById("scroll-item-renai")!,
    yamai: document.getElementById("scroll-item-yamai")!
  };
  private ceremonySkipHint = document.getElementById("ceremony-skip-hint")!;
  private flashOverlay = document.getElementById("flash-overlay")!;
  private dots = Array.from(document.querySelectorAll<HTMLElement>("#ceremony-dots .ceremony-dot"));

  constructor(private deps: CeremonyDeps) {
    this.screenShake.addEventListener("click", (e) => {
      if (this.stage === 1) {
        e.stopPropagation();
        this.advance(false);
      }
    });
    this.screenCeremony.addEventListener("click", () => {
      if (this.stage >= 2 && this.stage <= 5) {
        this.advance(false);
      }
    });
  }

  public isActive(): boolean {
    return this.stage > 0;
  }

  private buildCabinet(): void {
    if (this.drawerCells.size > 0) return;
    const frag = document.createDocumentFragment();
    for (let n = 1; n <= TOTAL_LOT_COUNT; n++) {
      const cell = document.createElement("div");
      cell.className = "drawer-cell";
      cell.dataset.no = String(n);

      const peek = document.createElement("div");
      peek.className = "drawer-peek-scroll";
      cell.appendChild(peek);

      const face = document.createElement("div");
      face.className = "drawer-face";

      const num = document.createElement("span");
      num.className = "drawer-num";
      num.textContent = String(n);
      face.appendChild(num);

      const knob = document.createElement("span");
      knob.className = "drawer-knob";
      face.appendChild(knob);

      cell.appendChild(face);
      this.drawerCells.set(n, cell);
      frag.appendChild(cell);
    }
    this.cabinetGrid.appendChild(frag);
  }

  public clear(): void {
    this.deps.sound.stopShakeSound(0.02);
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    this.stage = 0;
    this.fortune = null;
    this.screenCeremony.classList.remove("stage-2", "stage-3", "stage-4", "stage-5");
    this.stickCallout.classList.remove("is-visible");
    this.scrollEl.setAttribute("aria-hidden", "true");
    this.shakeSkipHint.hidden = true;
    this.ceremonySkipHint.textContent = "画面タップで次へ ▸";
    this.flashOverlay.classList.remove("is-flashing");
    this.drawerCells.forEach((cell) => cell.classList.remove("is-target", "is-open"));
  }

  private updateDots(activeStage: number): void {
    this.dots.forEach((dot, idx) => {
      dot.classList.toggle("is-active", idx + 1 === activeStage);
      dot.classList.toggle("is-done", idx + 1 < activeStage);
    });
  }

  private setScrollOrigin(targetNo: number): void {
    const cell = this.drawerCells.get(targetNo);
    if (!cell) {
      this.scrollEl.style.setProperty("--origin-x", "0px");
      this.scrollEl.style.setProperty("--origin-y", "0px");
      return;
    }
    const stageRect = this.ceremonyStageEl.getBoundingClientRect();
    const cellRect = cell.getBoundingClientRect();
    const ox = cellRect.left + cellRect.width / 2 - (stageRect.left + stageRect.width / 2);
    const oy = cellRect.top + cellRect.height / 2 - (stageRect.top + stageRect.height / 2);
    this.scrollEl.style.setProperty("--origin-x", `${Math.round(ox)}px`);
    this.scrollEl.style.setProperty("--origin-y", `${Math.round(oy)}px`);
  }

  private scheduleNext(delayMs: number): void {
    if (this.timer !== null) window.clearTimeout(this.timer);
    this.timer = window.setTimeout(() => this.advance(true), delayMs);
  }

  public start(fortune: StoredFortune): void {
    this.clear();
    this.buildCabinet();
    this.fortune = fortune;
    this.stage = 1;

    this.stickCallout.textContent = `第${fortune.no}番`;
    this.scrollEl.dataset.theme = fortune.theme || "gold";
    this.scrollNoEl.textContent = `第${fortune.no}番`;
    this.scrollRankEl.textContent = fortune.rank;
    this.scrollRankEl.classList.toggle("is-daikichi", fortune.rank === "大吉");
    this.scrollYakuyokeEl.hidden = fortune.rank !== "凶" && fortune.rank !== "大凶";
    this.scrollSummaryEl.textContent = fortune.summary;
    this.scrollItems.ganbou.textContent = fortune.items.ganbou;
    this.scrollItems.machibito.textContent = fortune.items.machibito;
    this.scrollItems.usemono.textContent = fortune.items.usemono;
    this.scrollItems.ryokou.textContent = fortune.items.ryokou;
    this.scrollItems.shoubai.textContent = fortune.items.shoubai;
    this.scrollItems.gakumon.textContent = fortune.items.gakumon;
    this.scrollItems.renai.textContent = fortune.items.renai;
    this.scrollItems.yamai.textContent = fortune.items.yamai;
    this.shakeInstruction.textContent = `第${fortune.no}番が出ました！`;
    this.shakeSubhint.textContent = "番号の引き出しを探しに行きます";
    this.shakeSkipHint.hidden = false;

    this.deps.sound.stopShakeSound(0.03);
    this.deps.vibrate([40, 40, 90]);
    this.cylinderWrap.classList.remove("is-shaking-a", "is-shaking-b");
    void this.cylinderWrap.offsetWidth;
    this.cylinderWrap.classList.add("is-final-shake");
    this.cylinderStage.classList.add("is-climax");

    window.setTimeout(() => {
      if (this.stage !== 1) return;
      this.cylinderWrap.classList.add("is-ejecting");
      this.stickCallout.classList.add("is-visible");
      this.deps.sound.playStickEmergeSound();
    }, 260);

    this.lastTapAt = performance.now();
    this.scheduleNext(1850);
  }

  private enterStage(nextStage: number): void {
    if (!this.fortune) return;
    this.stage = nextStage;
    const targetNo = this.fortune.no;
    const targetCell = this.drawerCells.get(targetNo);
    this.updateDots(Math.min(5, nextStage));

    if (nextStage === 2) {
      this.shakeSkipHint.hidden = true;
      this.stickCallout.classList.remove("is-visible");
      this.drawerCells.forEach((cell) => cell.classList.remove("is-target", "is-open"));
      targetCell?.classList.add("is-target");

      this.screenCeremony.classList.remove("stage-3", "stage-4", "stage-5");
      this.screenCeremony.classList.add("stage-2");
      this.caption.textContent = `五十番の棚より 第${targetNo}番 を探す`;
      this.ceremonySkipHint.textContent = "画面タップで次へ ▸";
      this.scrollEl.setAttribute("aria-hidden", "true");
      this.deps.showScreen("ceremony");
      this.deps.sound.playCabinetAppearSound();
      this.scheduleNext(1600);
    } else if (nextStage === 3) {
      targetCell?.classList.add("is-target", "is-open");
      this.screenCeremony.classList.add("stage-3");
      this.caption.textContent = `第${targetNo}番 の引き出しを開く`;
      this.deps.sound.playDrawerSlideSound();
      this.deps.vibrate([28, 22, 18]);
      this.scheduleNext(1450);
    } else if (nextStage === 4) {
      this.setScrollOrigin(targetNo);
      this.screenCeremony.classList.add("stage-4");
      this.caption.textContent = "巻物を取り出しています";
      this.deps.sound.playScrollEmergeSound();
      this.scheduleNext(1400);
    } else if (nextStage === 5) {
      this.screenCeremony.classList.add("stage-5");
      this.scrollEl.setAttribute("aria-hidden", "false");
      this.caption.textContent = "御神籤が開きました";
      this.ceremonySkipHint.textContent = "画面タップで結果カード・抱負奉納へ ▸";
      this.deps.sound.playScrollUnrollSound();
      this.deps.particles.spawnResultBurst(this.fortune.theme);
      this.deps.vibrate([35, 35, 90]);
      this.scheduleNext(4800);
    } else if (nextStage > 5) {
      const doneFortune = this.fortune;
      this.flashOverlay.classList.add("is-flashing");
      window.setTimeout(() => {
        this.deps.onComplete(doneFortune);
        this.flashOverlay.classList.remove("is-flashing");
        this.clear();
        if (doneFortune.theme === "gold") {
          this.deps.particles.spawnResultBurst("gold");
        }
      }, 160);
    }
  }

  private advance(fromTimer: boolean): void {
    if (this.stage <= 0 || !this.fortune) return;
    const now = performance.now();
    if (!fromTimer && now - this.lastTapAt < 180) return;
    this.lastTapAt = now;
    if (this.timer !== null) {
      window.clearTimeout(this.timer);
      this.timer = null;
    }
    this.enterStage(this.stage + 1);
  }
}

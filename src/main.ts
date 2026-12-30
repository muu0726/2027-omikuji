import "./styles/tokens.css";
import "./styles/base.css";
import "./styles/opening-shake.css";
import "./styles/ceremony.css";
import "./styles/result-board-admin.css";

import { SHAKE_TARGET, type ScreenName, type StoredFortune } from "./types";
import {
  getCachedDeviceResult,
  isDeviceVerifiedThisSession,
  checkDeviceDrawnMinimal,
  revalidateCachedDeviceOnStartup,
  drawFromFirestoreAtomic,
  submitResolution,
  formatDateTime
} from "./services/firebase";
import { SoundEngine } from "./services/sound";
import { createMotionController } from "./services/motion";
import { ParticleCanvas } from "./ui/particles";
import { CeremonyController } from "./ui/ceremony";
import { BoardController } from "./ui/board";
import { AdminController } from "./ui/admin";
import { setupErrorBoundary } from "./ui/errorBoundary";

// ダブルタップズーム・ピンチジェスチャー抑止
document.addEventListener("gesturestart", (e) => e.preventDefault(), { passive: false });
document.addEventListener("gesturechange", (e) => e.preventDefault(), { passive: false });
document.addEventListener("gestureend", (e) => e.preventDefault(), { passive: false });

document.addEventListener("visibilitychange", () => {
  if (document.hidden) sound.stopShakeSound(0.02);
});

function vibrateDevice(pattern: number[]): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch {
    // Ignore on unsupported browsers
  }
}

// 画面参照
const screenMap: Record<ScreenName, HTMLElement> = {
  opening: document.getElementById("screen-opening")!,
  shake: document.getElementById("screen-shake")!,
  ceremony: document.getElementById("screen-ceremony")!,
  result: document.getElementById("screen-result")!,
  board: document.getElementById("screen-board")!,
  admin: document.getElementById("screen-admin")!
};

let currentScreen: ScreenName = "opening";
function showScreen(target: ScreenName): void {
  const prev = screenMap[currentScreen];
  const next = screenMap[target];
  if (!next || prev === next) return;

  if (currentScreen === "shake" && target !== "shake") {
    sound.stopShakeSound();
  }

  prev.classList.remove("is-active");
  prev.classList.add("is-leaving");
  window.setTimeout(() => prev.classList.remove("is-leaving"), 620);

  next.classList.add("is-active");
  currentScreen = target;
  if (target === "result") {
    screenMap.result.scrollTop = 0;
  }
  window.setTimeout(() => {
    if (currentScreen !== target) return;
    const focusTarget = next.querySelector<HTMLElement>("[data-focus-target], h1, h2, .wa-btn");
    focusTarget?.focus({ preventScroll: true });
  }, 60);
}

// DOM 参照
const openingFooter = document.getElementById("opening-footer")!;
const openingNote = document.getElementById("opening-note")!;
const btnStart = document.getElementById("btn-start") as HTMLButtonElement;
const btnOpenBoardHome = document.getElementById("btn-open-board-home") as HTMLButtonElement;

const soundToggle = document.getElementById("sound-toggle") as HTMLButtonElement;
const iconSoundOn = document.getElementById("icon-sound-on")!;
const iconSoundOff = document.getElementById("icon-sound-off")!;

const shakeInstruction = document.getElementById("shake-instruction")!;
const shakeSubhint = document.getElementById("shake-subhint")!;
const btnEnableSensor = document.getElementById("btn-enable-sensor") as HTMLButtonElement;
const cylinderStage = document.getElementById("cylinder-stage")!;
const cylinderWrap = document.getElementById("cylinder-wrap")!;
const cylinderShadow = document.getElementById("cylinder-shadow")!;
const stickNum = document.getElementById("stick-num")!;
const progressLabel = document.getElementById("progress-label")!;
const progressTrack = document.getElementById("progress-track")!;
const progressFill = document.getElementById("progress-fill")!;
const progressDots = Array.from(document.querySelectorAll<HTMLElement>(".progress-dot"));
const btnTapShake = document.getElementById("btn-tap-shake") as HTMLButtonElement;

const shakeErrorPanel = document.getElementById("shake-error-panel")!;
const shakeErrorTitle = document.getElementById("shake-error-title")!;
const shakeErrorMsg = document.getElementById("shake-error-msg")!;
const btnRetryDraw = document.getElementById("btn-retry-draw") as HTMLButtonElement;
const btnErrorHome = document.getElementById("btn-error-home") as HTMLButtonElement;

const revisitNotice = document.getElementById("revisit-notice")!;
const resultCardGlow = document.getElementById("result-card-glow")!;
const resultCard = document.getElementById("result-card")!;
const resultNumber = document.getElementById("result-number")!;
const resultRank = document.getElementById("result-rank")!;
const yakuyokeStamp = document.getElementById("yakuyoke-stamp")!;
const resultSummary = document.getElementById("result-summary")!;
const itemGanbou = document.getElementById("item-ganbou")!;
const itemMachibito = document.getElementById("item-machibito")!;
const itemUsemono = document.getElementById("item-usemono")!;
const itemRyokou = document.getElementById("item-ryokou")!;
const itemShoubai = document.getElementById("item-shoubai")!;
const itemGakumon = document.getElementById("item-gakumon")!;
const itemRenai = document.getElementById("item-renai")!;
const itemYamai = document.getElementById("item-yamai")!;
const resultDrawnAt = document.getElementById("result-drawn-at")!;

const resolutionForm = document.getElementById("resolution-form") as HTMLFormElement;
const resNicknameInput = document.getElementById("res-nickname") as HTMLInputElement;
const resTextInput = document.getElementById("res-text") as HTMLTextAreaElement;
const resCharCount = document.getElementById("res-char-count")!;
const btnSubmitResolution = document.getElementById("btn-submit-resolution") as HTMLButtonElement;
const resStatus = document.getElementById("res-status")!;
const btnOpenBoardResult = document.getElementById("btn-open-board-result") as HTMLButtonElement;
const btnBackHome = document.getElementById("btn-back-home") as HTMLButtonElement;

// コアモジュール初期化
const sound = new SoundEngine();
const particles = new ParticleCanvas(document.getElementById("fx-canvas") as HTMLCanvasElement);

let shakeCount = 0;
let isDrawing = false;
let shakeAlt = false;
let sensorDenied = false;
let lastRenderedFortune: StoredFortune | null = null;

function updateOpeningNotice(): void {
  openingNote.classList.remove("is-warning");
  if (getCachedDeviceResult()) {
    openingNote.textContent = "※この端末ではすでにおみくじを引いています";
    btnStart.textContent = "結果を見る";
  } else {
    openingNote.textContent = "※音と振動をオンにしてお楽しみください";
    btnStart.textContent = "おみくじを引く";
  }
}

function renderFortune(result: StoredFortune, isRevisit: boolean): void {
  lastRenderedFortune = result;
  const numText = `第${result.no}番`;
  resultCardGlow.dataset.theme = result.theme;
  resultCard.dataset.theme = result.theme;

  stickNum.textContent = numText;
  resultNumber.textContent = numText;

  resultRank.textContent = result.rank;
  resultRank.className = `fortune-rank${result.rank === "大吉" ? " is-daikichi" : ""}`;
  yakuyokeStamp.hidden = !(result.rank === "凶" || result.rank === "大凶");

  resultSummary.textContent = result.summary;
  itemGanbou.textContent = result.items.ganbou;
  itemMachibito.textContent = result.items.machibito;
  itemUsemono.textContent = result.items.usemono;
  itemRyokou.textContent = result.items.ryokou;
  itemShoubai.textContent = result.items.shoubai;
  itemGakumon.textContent = result.items.gakumon;
  itemRenai.textContent = result.items.renai;
  itemYamai.textContent = result.items.yamai;

  resStatus.textContent = "";
  resStatus.classList.remove("is-error");

  revisitNotice.hidden = !isRevisit;
  const formatted = formatDateTime(result.drawnAt);
  if (isRevisit && formatted) {
    resultDrawnAt.textContent = `引換日時：${formatted}`;
    resultDrawnAt.hidden = false;
  } else {
    resultDrawnAt.hidden = true;
  }
}

const errorBoundary = setupErrorBoundary({
  bannerEl: document.getElementById("error-banner")!,
  bannerTextEl: document.getElementById("error-banner-text")!,
  dismissBtn: document.getElementById("btn-error-dismiss") as HTMLButtonElement,
  fallbackActionBtn: document.getElementById("btn-error-view-cached") as HTMLButtonElement,
  hasCachedResult: () => Boolean(getCachedDeviceResult()),
  onOpenCachedResult: () => {
    const cached = getCachedDeviceResult();
    if (cached) {
      renderFortune(cached, true);
      showScreen("result");
    }
  }
});

const ceremony = new CeremonyController({
  sound,
  particles,
  showScreen,
  vibrate: vibrateDevice,
  onComplete: (fortune) => {
    renderFortune(fortune, false);
    showScreen("result");
  }
});

const motion = createMotionController(
  (intensity) => triggerShake("motion", intensity),
  () => currentScreen === "shake" && !isDrawing && !ceremony.isActive()
);

const board = new BoardController(showScreen, () => {
  updateOpeningNotice();
  showScreen("opening");
});

const admin = new AdminController(
  showScreen,
  () => ceremony.clear(),
  () => updateOpeningNotice(),
  () => {
    updateOpeningNotice();
    showScreen("opening");
  }
);

function hideShakeError(): void {
  shakeErrorPanel.hidden = true;
}

function showShakeError(title: string, message: string, canRetry: boolean): void {
  shakeErrorTitle.textContent = title;
  shakeErrorMsg.textContent = message;
  btnRetryDraw.hidden = !canRetry;
  shakeErrorPanel.hidden = false;
}

function updateProgressUI(): void {
  const remaining = Math.max(0, SHAKE_TARGET - shakeCount);
  progressFill.style.width = `${Math.min(100, (shakeCount / SHAKE_TARGET) * 100)}%`;
  progressTrack.setAttribute("aria-valuenow", String(shakeCount));
  progressLabel.textContent = remaining > 0 ? `あと ${remaining} 回` : "出た！";
  progressDots.forEach((dot, idx) => dot.classList.toggle("is-filled", idx < shakeCount));
}

function resetShakeState(): void {
  sound.stopShakeSound();
  ceremony.clear();
  hideShakeError();
  motion.resetFilter();
  shakeCount = 0;
  isDrawing = false;
  cylinderStage.classList.remove("is-climax");
  cylinderWrap.classList.remove("is-shaking-a", "is-shaking-b", "is-final-shake", "is-ejecting");
  cylinderShadow.classList.remove("is-bounce");
  btnTapShake.disabled = false;

  if (sensorDenied) {
    shakeInstruction.textContent = "ボタンをタップして振ろう！";
    shakeSubhint.textContent = "筒をタップしても振れます（5回）";
    btnEnableSensor.hidden = !motion.canRequestPermission();
  } else {
    shakeInstruction.textContent = "スマホを振って引こう！";
    shakeSubhint.textContent = "5回振るとおみくじが出ます";
    btnEnableSensor.hidden = true;
  }
  updateProgressUI();
}

function triggerShake(source: "tap" | "motion", customIntensity?: number): void {
  if (currentScreen !== "shake" || isDrawing || ceremony.isActive()) return;
  if (source === "tap" && !motion.markShakeAccepted()) return;

  hideShakeError();
  const intensity =
    customIntensity !== undefined
      ? Math.max(0.7, Math.min(1.38, customIntensity))
      : 0.9 + shakeCount * 0.06;

  shakeCount = Math.min(SHAKE_TARGET, shakeCount + 1);
  updateProgressUI();
  particles.spawnShakeSparks();

  if (shakeCount < SHAKE_TARGET) {
    sound.playShakeSound(intensity);
    vibrateDevice([25, 30, 20]);
    cylinderWrap.classList.remove("is-shaking-a", "is-shaking-b");
    cylinderShadow.classList.remove("is-bounce");
    void cylinderWrap.offsetWidth;
    shakeAlt = !shakeAlt;
    cylinderWrap.classList.add(shakeAlt ? "is-shaking-a" : "is-shaking-b");
    cylinderShadow.classList.add("is-bounce");
  } else {
    sound.playShakeSound(Math.max(intensity, 1.15));
    cylinderWrap.classList.remove("is-shaking-a", "is-shaking-b");
    cylinderShadow.classList.remove("is-bounce");
    void cylinderWrap.offsetWidth;
    shakeAlt = !shakeAlt;
    cylinderWrap.classList.add(shakeAlt ? "is-shaking-a" : "is-shaking-b");
    cylinderShadow.classList.add("is-bounce");
    void executeDraw();
  }
}

async function executeDraw(): Promise<void> {
  isDrawing = true;
  btnTapShake.disabled = true;
  hideShakeError();
  shakeInstruction.textContent = "御神籤を授かっています…";
  shakeSubhint.textContent = "少々お待ちください";

  const outcome = await drawFromFirestoreAtomic();
  if (!outcome.ok) {
    sound.stopShakeSound();
    isDrawing = false;
    btnTapShake.disabled = false;
    shakeCount = SHAKE_TARGET - 1;
    updateProgressUI();

    if (outcome.errorKind === "empty") {
      shakeInstruction.textContent = "すべて出終わりました";
      shakeSubhint.textContent = "次回の補充をお待ちください";
      showShakeError("御神籤在庫切れ", outcome.message, false);
    } else if (outcome.errorKind === "quota") {
      shakeInstruction.textContent = "本日は混雑しています";
      shakeSubhint.textContent = "少し時間を置いてから再度お試しください";
      showShakeError("アクセス上限に達しました", outcome.message, true);
    } else if (outcome.errorKind === "offline") {
      shakeInstruction.textContent = "オフラインです";
      shakeSubhint.textContent = "通信環境をご確認ください";
      showShakeError("通信できません", outcome.message, true);
    } else {
      shakeInstruction.textContent = "参拝が集中しています";
      shakeSubhint.textContent = "少し待ってから再試行できます";
      showShakeError("ただいま参拝が集中しています", outcome.message, true);
    }
    return;
  }

  // 再訪（既に引換済み）は5段階演出を省略し、保存済み結果カードを即表示
  if (outcome.alreadyDrawn) {
    sound.stopShakeSound();
    isDrawing = false;
    renderFortune(outcome.result, true);
    sound.playResultSound();
    showScreen("result");
    return;
  }

  // 初回は5段階シーケンス（棒→50枠棚→引き出し→巻物→展開→結果カード）を再生
  sound.stopShakeSound();
  renderFortune(outcome.result, false);
  ceremony.start(outcome.result);
}

// オープニング演出ひと段落後にボタン表示
window.setTimeout(() => {
  openingFooter.classList.add("is-ready");
}, 2100);

// オープニング「おみくじを引く」ボタン
btnStart.addEventListener("click", async () => {
  sound.unlockSync();
  sound.playStartSound();

  // 同一セッションで確認済みかつキャッシュがある場合は Firestore 0リード・即表示
  const cached = getCachedDeviceResult();
  if (cached && isDeviceVerifiedThisSession()) {
    renderFortune(cached, true);
    showScreen("result");
    return;
  }

  // iOS Safari 対策: あらゆる await の前に同期的に許可リクエストを発火
  const permissionPromise = motion.canRequestPermission()
    ? motion.startPermissionRequestSync()
    : null;

  btnStart.disabled = true;
  try {
    const existing = await checkDeviceDrawnMinimal(Boolean(cached));
    if (existing) {
      renderFortune(existing, true);
      showScreen("result");
      return;
    }
  } catch (err) {
    console.warn("Device check skipped:", err);
    if (!navigator.onLine) {
      errorBoundary.show("オフラインのため抽選を開始できません。通信環境をご確認ください。", true);
      return;
    }
  } finally {
    btnStart.disabled = false;
  }

  if (permissionPromise) {
    try {
      const state = await permissionPromise;
      if (state === "granted") {
        sensorDenied = false;
        motion.attach();
      } else {
        sensorDenied = true;
      }
    } catch {
      sensorDenied = true;
    }
  } else if (motion.isSupported()) {
    sensorDenied = false;
    motion.attach();
  } else {
    sensorDenied = true;
  }

  resetShakeState();
  showScreen("shake");
});

btnEnableSensor.addEventListener("click", async () => {
  sound.unlockSync();
  const promise = motion.startPermissionRequestSync();
  if (!promise) return;
  try {
    const state = await promise;
    if (state === "granted") {
      sensorDenied = false;
      motion.attach();
      resetShakeState();
      return;
    }
  } catch {
    // Denied
  }
  sensorDenied = true;
  shakeInstruction.textContent = "ボタンをタップして振ろう！";
  shakeSubhint.textContent = "設定で動作許可がオフの場合はタップでお楽しみください";
});

btnTapShake.addEventListener("click", () => {
  sound.ensureContext();
  triggerShake("tap");
});

cylinderWrap.addEventListener("click", () => {
  sound.ensureContext();
  triggerShake("tap");
});

cylinderWrap.addEventListener("keydown", (e) => {
  if (e.key === "Enter" || e.key === " ") {
    e.preventDefault();
    sound.ensureContext();
    triggerShake("tap");
  }
});

btnRetryDraw.addEventListener("click", () => {
  sound.ensureContext();
  void executeDraw();
});

btnErrorHome.addEventListener("click", () => {
  hideShakeError();
  updateOpeningNotice();
  showScreen("opening");
});

// 今年の抱負投稿
resTextInput.addEventListener("input", () => {
  resCharCount.textContent = `${resTextInput.value.length} / 120`;
});

resolutionForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  resStatus.classList.remove("is-error");

  const active = lastRenderedFortune ?? getCachedDeviceResult();
  if (!active) {
    resStatus.textContent = "先におみくじを引いてください";
    resStatus.classList.add("is-error");
    return;
  }

  const nickname = resNicknameInput.value.trim().slice(0, 20) || "名無しの参拝者";
  const text = resTextInput.value.trim();
  if (!text) {
    resStatus.textContent = "今年の抱負を入力してください";
    resStatus.classList.add("is-error");
    return;
  }
  if (text.length > 120) {
    resStatus.textContent = "120文字以内で入力してください";
    resStatus.classList.add("is-error");
    return;
  }

  btnSubmitResolution.disabled = true;
  resStatus.textContent = "絵馬に奉納しています…";
  try {
    await submitResolution(nickname, text, active);
    resTextInput.value = "";
    resCharCount.textContent = "0 / 120";
    resStatus.textContent = "絵馬に奉納しました！「みんなの抱負ボード」で見られます。";
  } catch (err) {
    console.error("Resolution submit failed:", err);
    resStatus.textContent = navigator.onLine
      ? "奉納に失敗しました。少し待ってから再度お試しください。"
      : "オフラインのため奉納できません。通信回復後にお試しください。";
    resStatus.classList.add("is-error");
  } finally {
    btnSubmitResolution.disabled = false;
  }
});

// 画面遷移ショートカット
btnOpenBoardHome.addEventListener("click", () => void board.open());
btnOpenBoardResult.addEventListener("click", () => void board.open());
btnBackHome.addEventListener("click", () => {
  sound.ensureContext();
  sound.playStartSound();
  updateOpeningNotice();
  showScreen("opening");
});

soundToggle.addEventListener("click", () => {
  const muted = sound.toggleMute();
  soundToggle.classList.toggle("is-muted", muted);
  soundToggle.setAttribute("aria-pressed", String(!muted));
  iconSoundOn.style.display = muted ? "none" : "block";
  iconSoundOff.style.display = muted ? "block" : "none";
});

window.addEventListener("hashchange", () => {
  if (admin.isAdminRoute()) {
    admin.open();
  } else if (currentScreen === "admin") {
    updateOpeningNotice();
    showScreen("opening");
  }
});

// 初期表示（新規端末は Firestore 0リード / キャッシュ保持端末のみ起動時に1回突合）
updateOpeningNotice();
if (admin.isAdminRoute()) {
  openingFooter.classList.add("is-ready");
  admin.open();
} else {
  void revalidateCachedDeviceOnStartup().then((changed) => {
    if (changed) updateOpeningNotice();
  });
}

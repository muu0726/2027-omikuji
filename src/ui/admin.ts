import { ALL_RANKS, TOTAL_LOT_COUNT, type ResolutionItem, type ScreenName } from "../types";
import {
  isAdminSignedIn,
  signInAdminWithPin,
  signOutAdmin,
  fetchAdminSnapshot,
  adminResetCurrentDevice,
  adminResetAllLot,
  adminDeleteResolution,
  adminResetAllResolutions
} from "../services/firebase";

export class AdminController {
  private unlocked = false;
  private refreshSeq = 0;
  private failedPinCount = 0;
  private lockoutUntil = 0;

  private authForm = document.getElementById("admin-auth-form") as HTMLFormElement;
  private passwordInput = document.getElementById("admin-password") as HTMLInputElement;
  private errorEl = document.getElementById("admin-error")!;
  private panelEl = document.getElementById("admin-panel")!;
  private remainingEl = document.getElementById("admin-remaining")!;
  private progressFill = document.getElementById("admin-progress-fill")!;
  private rankChips = document.getElementById("admin-rank-chips")!;
  private deviceStatusEl = document.getElementById("admin-device-status")!;
  private resHeading = document.getElementById("admin-res-heading")!;
  private resList = document.getElementById("admin-res-list")!;
  private feedbackEl = document.getElementById("admin-feedback")!;
  private btnResetDevice = document.getElementById("btn-reset-device") as HTMLButtonElement;
  private btnResetLot = document.getElementById("btn-reset-lot") as HTMLButtonElement;
  private btnResetRes = document.getElementById("btn-reset-resolutions") as HTMLButtonElement;
  private btnBack = document.getElementById("btn-admin-back") as HTMLButtonElement;

  constructor(
    private showScreen: (name: ScreenName) => void,
    private onBeforeOpen: () => void,
    private onStateChanged: () => void,
    private onExit: () => void
  ) {
    this.authForm.addEventListener("submit", (e) => {
      void this.handleLogin(e);
    });
    this.btnResetDevice.addEventListener("click", () => {
      void this.handleResetDevice();
    });
    this.btnResetLot.addEventListener("click", () => {
      void this.handleResetLot();
    });
    this.btnResetRes.addEventListener("click", () => {
      void this.handleResetResolutions();
    });
    this.btnBack.addEventListener("click", () => {
      void this.closeToHome();
    });
  }

  public isAdminRoute(): boolean {
    const hashMatch = window.location.hash.toLowerCase() === "#admin";
    const queryMatch = new URLSearchParams(window.location.search).get("admin") === "1";
    return hashMatch || queryMatch;
  }

  public open(): void {
    this.onBeforeOpen();
    this.errorEl.textContent = "";
    this.feedbackEl.textContent = "";
    if (this.unlocked && isAdminSignedIn()) {
      this.authForm.hidden = true;
      this.panelEl.hidden = false;
      void this.refresh();
    } else {
      this.authForm.hidden = false;
      this.panelEl.hidden = true;
      this.passwordInput.value = "";
    }
    this.showScreen("admin");
  }

  private async closeToHome(): Promise<void> {
    this.unlocked = false;
    this.refreshSeq += 1;
    this.passwordInput.value = "";
    this.errorEl.textContent = "";
    this.feedbackEl.textContent = "";
    try {
      await signOutAdmin();
    } catch {
      // Ignore signout errors
    }
    const url = new URL(window.location.href);
    url.hash = "";
    if (url.searchParams.get("admin") === "1") {
      url.searchParams.delete("admin");
    }
    window.history.replaceState(null, "", url.pathname + url.search);
    this.onExit();
  }

  private async handleLogin(e: Event): Promise<void> {
    e.preventDefault();
    const now = Date.now();
    if (now < this.lockoutUntil) {
      const waitSec = Math.ceil((this.lockoutUntil - now) / 1000);
      this.errorEl.textContent = `試行回数が多すぎます。${waitSec}秒後にもう一度お試しください`;
      return;
    }

    const entered = this.passwordInput.value.trim();
    this.errorEl.textContent = "認証中…";
    try {
      const ok = await signInAdminWithPin(entered);
      if (!ok) {
        this.unlocked = false;
        this.failedPinCount += 1;
        this.passwordInput.value = "";
        if (this.failedPinCount >= 5) {
          this.lockoutUntil = Date.now() + 15000;
          this.failedPinCount = 0;
          this.errorEl.textContent = "パスワードを連続で誤りました。15秒後にもう一度お試しください";
        } else {
          this.errorEl.textContent = "パスワードが正しくありません";
        }
        this.passwordInput.focus();
        return;
      }
      this.failedPinCount = 0;
      this.lockoutUntil = 0;
      this.unlocked = true;
      this.errorEl.textContent = "";
      this.authForm.hidden = true;
      this.panelEl.hidden = false;
      await this.refresh();
    } catch (err) {
      console.error("Admin auth error:", err);
      this.unlocked = false;
      this.errorEl.textContent = "管理者ログインに失敗しました";
    }
  }

  private renderResolutions(items: ResolutionItem[]): void {
    this.resHeading.textContent = `抱負投稿一覧（${items.length}件）`;
    this.resList.replaceChildren();
    if (items.length === 0) {
      const empty = document.createElement("p");
      empty.className = "admin-stat-sub";
      empty.textContent = "投稿はありません";
      this.resList.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of items) {
      const row = document.createElement("div");
      row.className = "admin-res-row";

      const content = document.createElement("div");
      content.className = "admin-res-body";

      const meta = document.createElement("p");
      meta.className = "admin-res-meta";
      meta.textContent = `${item.rank}・第${item.no}番 / ${item.nickname || "名無しの参拝者"}`;
      content.appendChild(meta);

      const text = document.createElement("p");
      text.className = "admin-res-text";
      text.textContent = item.text;
      content.appendChild(text);

      const delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "admin-del-btn";
      delBtn.textContent = "削除";
      delBtn.addEventListener("click", async () => {
        if (!window.confirm("この抱負投稿を削除しますか？")) return;
        delBtn.disabled = true;
        this.btnBack.disabled = true;
        try {
          await adminDeleteResolution(item.id);
          if (!this.unlocked) return;
          this.feedbackEl.textContent = "抱負を1件削除しました。";
          await this.refresh();
        } catch (err) {
          if (!this.unlocked) return;
          console.error("Delete resolution failed:", err);
          this.feedbackEl.textContent = "削除に失敗しました。";
          delBtn.disabled = false;
        } finally {
          this.btnBack.disabled = false;
        }
      });

      row.appendChild(content);
      row.appendChild(delBtn);
      frag.appendChild(row);
    }
    this.resList.appendChild(frag);
  }

  public async refresh(): Promise<void> {
    const seq = ++this.refreshSeq;
    this.remainingEl.textContent = "読み込み中…";
    try {
      const snap = await fetchAdminSnapshot();
      if (!this.unlocked || seq !== this.refreshSeq) return;
      if (!snap.poolInitialized) {
        this.remainingEl.textContent = "未初期化（0 / 50 本）";
        this.progressFill.style.width = "0%";
      } else {
        this.remainingEl.textContent = `残り ${snap.remaining} / ${TOTAL_LOT_COUNT} 本`;
        this.progressFill.style.width = `${(snap.remaining / TOTAL_LOT_COUNT) * 100}%`;
      }

      this.rankChips.replaceChildren();
      for (const rank of ALL_RANKS) {
        const chip = document.createElement("span");
        chip.className = "admin-chip";
        chip.textContent = `${rank}: ${snap.rankCounts[rank]}`;
        this.rankChips.appendChild(chip);
      }

      this.deviceStatusEl.textContent = snap.deviceStatusText;
      this.renderResolutions(snap.resolutions);
    } catch (err) {
      if (!this.unlocked || seq !== this.refreshSeq) return;
      console.error("Admin refresh failed:", err);
      this.remainingEl.textContent = "読込エラー";
      this.feedbackEl.textContent = "データ取得に失敗しました。";
    }
  }

  private async handleResetDevice(): Promise<void> {
    if (!window.confirm("この端末の引換履歴をリセットしますか？（残り本数は維持されます）")) return;
    this.btnResetDevice.disabled = true;
    this.btnBack.disabled = true;
    this.feedbackEl.textContent = "リセット中…";
    try {
      await adminResetCurrentDevice();
      this.onStateChanged();
      if (!this.unlocked) return;
      this.feedbackEl.textContent = "この端末の履歴をリセットしました（残り本数は維持）。";
      await this.refresh();
    } catch (err) {
      if (!this.unlocked) return;
      console.error("Device reset failed:", err);
      this.feedbackEl.textContent = "端末履歴のリセットに失敗しました。";
    } finally {
      this.btnResetDevice.disabled = false;
      this.btnBack.disabled = false;
    }
  }

  private async handleResetLot(): Promise<void> {
    if (!window.confirm("50本ロットと全端末の引換履歴を初期化します。よろしいですか？")) return;
    this.btnResetLot.disabled = true;
    this.btnBack.disabled = true;
    this.feedbackEl.textContent = "50本ロットを初期化中…";
    try {
      await adminResetAllLot();
      this.onStateChanged();
      if (!this.unlocked) return;
      this.feedbackEl.textContent = "50本ロットと全端末履歴を初期化しました。";
      await this.refresh();
    } catch (err) {
      if (!this.unlocked) return;
      console.error("Lot reset failed:", err);
      this.feedbackEl.textContent = "ロット初期化に失敗しました。";
    } finally {
      this.btnResetLot.disabled = false;
      this.btnBack.disabled = false;
    }
  }

  private async handleResetResolutions(): Promise<void> {
    if (!window.confirm("すべての抱負投稿を削除します。この操作は取り消せません。よろしいですか？")) return;
    this.btnResetRes.disabled = true;
    this.btnBack.disabled = true;
    this.feedbackEl.textContent = "抱負を全削除中…";
    try {
      const count = await adminResetAllResolutions();
      if (!this.unlocked) return;
      this.feedbackEl.textContent = `抱負 ${count} 件をすべて削除しました。`;
      await this.refresh();
    } catch (err) {
      if (!this.unlocked) return;
      console.error("Resolutions reset failed:", err);
      this.feedbackEl.textContent = "抱負の全削除に失敗しました。";
    } finally {
      this.btnResetRes.disabled = false;
      this.btnBack.disabled = false;
    }
  }
}

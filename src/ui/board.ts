import type { ResolutionItem, ScreenName } from "../types";
import { fetchResolutions, formatDateTime } from "../services/firebase";

export class BoardController {
  private filterRank = "すべて";
  private items: ResolutionItem[] = [];

  private filterRow = document.getElementById("board-filter-row")!;
  private countEl = document.getElementById("board-count")!;
  private refreshBtn = document.getElementById("btn-board-refresh") as HTMLButtonElement;
  private listEl = document.getElementById("board-list")!;
  private backBtn = document.getElementById("btn-board-back") as HTMLButtonElement;

  constructor(private showScreen: (name: ScreenName) => void, private onBack: () => void) {
    this.filterRow.addEventListener("click", (e) => {
      const btn = (e.target as HTMLElement).closest<HTMLButtonElement>(".board-chip");
      if (!btn) return;
      this.filterRank = btn.dataset.filter || "すべて";
      this.filterRow.querySelectorAll(".board-chip").forEach((c) => {
        const active = c === btn;
        c.classList.toggle("is-active", active);
        c.setAttribute("aria-selected", String(active));
      });
      this.render();
    });

    this.refreshBtn.addEventListener("click", () => {
      void this.load(true);
    });

    this.backBtn.addEventListener("click", () => {
      this.onBack();
    });
  }

  public async open(): Promise<void> {
    this.showScreen("board");
    await this.load(false);
  }

  private async load(forceRefresh: boolean): Promise<void> {
    this.countEl.textContent = "読み込み中…";
    this.refreshBtn.disabled = true;
    try {
      this.items = await fetchResolutions(forceRefresh);
      this.render();
    } catch (err) {
      console.error("Board load failed:", err);
      this.countEl.textContent = "取得エラー";
      this.listEl.replaceChildren();
      const empty = document.createElement("div");
      empty.className = "board-empty";
      empty.textContent = navigator.onLine
        ? "抱負の読み込みに失敗しました。更新ボタンでお試しください。"
        : "オフラインのため抱負を読み込めません。";
      this.listEl.appendChild(empty);
    } finally {
      this.refreshBtn.disabled = false;
    }
  }

  private render(): void {
    this.listEl.replaceChildren();
    const filtered =
      this.filterRank === "すべて"
        ? this.items
        : this.items.filter((item) => item.rank === this.filterRank);

    this.countEl.textContent =
      this.filterRank === "すべて"
        ? `最新 ${filtered.length} 件`
        : `${this.filterRank}: ${filtered.length} 件`;

    if (filtered.length === 0) {
      const empty = document.createElement("div");
      empty.className = "board-empty";
      empty.textContent =
        this.filterRank === "すべて"
          ? "まだ奉納された絵馬がありません。最初の抱負を書いてみませんか？"
          : `「${this.filterRank}」の絵馬はまだありません。`;
      this.listEl.appendChild(empty);
      return;
    }

    const frag = document.createDocumentFragment();
    for (const item of filtered) {
      const card = document.createElement("article");
      card.className = "ema-card";

      const hole = document.createElement("span");
      hole.className = "ema-hole";
      hole.setAttribute("aria-hidden", "true");
      card.appendChild(hole);

      const top = document.createElement("div");
      top.className = "ema-top";

      const leftGroup = document.createElement("span");
      leftGroup.className = "ema-top-left";

      const pill = document.createElement("span");
      pill.className = "ema-rank-pill";
      pill.dataset.rank = item.rank;
      pill.textContent = item.rank;
      leftGroup.appendChild(pill);

      const noSpan = document.createElement("span");
      noSpan.className = "ema-no";
      noSpan.textContent = `第${item.no}番`;
      leftGroup.appendChild(noSpan);

      top.appendChild(leftGroup);

      const dateSpan = document.createElement("span");
      dateSpan.className = "ema-date";
      dateSpan.textContent = formatDateTime(item.createdAt);
      top.appendChild(dateSpan);

      card.appendChild(top);

      // XSS対策: すべて textContent のみで描画
      const textP = document.createElement("p");
      textP.className = "ema-text";
      textP.textContent = item.text;
      card.appendChild(textP);

      const nickP = document.createElement("p");
      nickP.className = "ema-nick";
      nickP.textContent = `— ${item.nickname || "名無しの参拝者"}`;
      card.appendChild(nickP);

      frag.appendChild(card);
    }
    this.listEl.appendChild(frag);
  }
}

export interface ErrorBoundaryOptions {
  bannerEl: HTMLElement;
  bannerTextEl: HTMLElement;
  dismissBtn: HTMLButtonElement;
  fallbackActionBtn?: HTMLButtonElement;
  hasCachedResult: () => boolean;
  onOpenCachedResult: () => void;
}

/**
 * グローバル例外・オフライン状態を捕捉し、白画面を防いで和モダンな案内を表示する。
 */
export function setupErrorBoundary(opts: ErrorBoundaryOptions): {
  show(message: string, showCachedCta?: boolean): void;
  hide(): void;
} {
  let hideTimer: number | null = null;

  const hide = (): void => {
    if (hideTimer !== null) {
      window.clearTimeout(hideTimer);
      hideTimer = null;
    }
    opts.bannerEl.hidden = true;
  };

  const show = (message: string, showCachedCta = false): void => {
    opts.bannerTextEl.textContent = message;
    if (opts.fallbackActionBtn) {
      opts.fallbackActionBtn.hidden = !(showCachedCta && opts.hasCachedResult());
    }
    opts.bannerEl.hidden = false;
  };

  opts.dismissBtn.addEventListener("click", hide);
  opts.fallbackActionBtn?.addEventListener("click", () => {
    hide();
    opts.onOpenCachedResult();
  });

  window.addEventListener("offline", () => {
    show(
      "オフラインです。通信回復まで抽選・投稿はできません（保存済みの結果は閲覧できます）。",
      true
    );
  });

  window.addEventListener("online", () => {
    hide();
  });

  window.addEventListener("error", (event) => {
    console.error("Unhandled error:", event.error ?? event.message);
    show("予期しないエラーが発生しました。再読み込みしても続く場合は少しお待ちください。", true);
  });

  window.addEventListener("unhandledrejection", (event) => {
    console.error("Unhandled promise rejection:", event.reason);
    show("通信または処理中にエラーが発生しました。時間をおいて再度お試しください。", true);
  });

  if (!navigator.onLine) {
    show(
      "オフラインです。通信回復まで抽選・投稿はできません（保存済みの結果は閲覧できます）。",
      true
    );
  }

  return { show, hide };
}

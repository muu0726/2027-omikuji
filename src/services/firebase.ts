import { initializeApp } from "firebase/app";
import {
  getAuth,
  signInAnonymously,
  signInWithEmailAndPassword,
  signOut
} from "firebase/auth";
import {
  getFirestore,
  doc,
  collection,
  query,
  where,
  orderBy,
  limit,
  getDoc,
  getDocs,
  addDoc,
  deleteDoc,
  runTransaction,
  writeBatch,
  serverTimestamp,
  type Timestamp
} from "firebase/firestore";
import { OMIKUJI_LOT, getFortuneByNo } from "../data/fortunes";
import {
  YEAR_KEY,
  TOTAL_LOT_COUNT,
  ALL_RANKS,
  type DrawOutcome,
  type DrawErrorKind,
  type FortuneRank,
  type ResolutionItem,
  type StoredFortune
} from "../types";

const FIREBASE_CONFIG = {
  apiKey: "AIzaSyDLw18gUOfE0fD4uTYjOXPrykKfsm2Wcfk",
  authDomain: "omikuji-2027-muu.firebaseapp.com",
  projectId: "omikuji-2027-muu",
  storageBucket: "omikuji-2027-muu.firebasestorage.app",
  messagingSenderId: "603141861185",
  appId: "1:603141861185:web:4abb36c14f09b410187bc0"
};

// Admin 画面用PIN（環境変数で上書き可能。未設定時は既定値を使用）
const viteEnv = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
export const ADMIN_PIN = viteEnv?.VITE_ADMIN_PIN || "1234";
const ADMIN_AUTH_EMAIL = viteEnv?.VITE_ADMIN_EMAIL || "admin@omikuji2027.local";
const ADMIN_AUTH_SECRET = viteEnv?.VITE_ADMIN_SECRET || "Omikuji2027#1234";

const CACHE_KEY = "omikuji_2027_device_cache_v3";
const BOARD_LIMIT = 40;

const mainApp = initializeApp(FIREBASE_CONFIG);
const auth = getAuth(mainApp);
const db = getFirestore(mainApp);

const adminApp = initializeApp(FIREBASE_CONFIG, "admin");
const adminAuth = getAuth(adminApp);
const adminDb = getFirestore(adminApp);

let visitorUid: string | null = null;
let authPromise: Promise<string> | null = null;
let memoryDeviceResult: StoredFortune | null = readLocalCache();
let boardSessionCache: ResolutionItem[] | null = null;
let deviceVerifiedThisSession = false;

export function isDeviceVerifiedThisSession(): boolean {
  return deviceVerifiedThisSession;
}

function tsToIso(value: unknown, fallback = ""): string {
  if (!value) return fallback;
  if (typeof value === "string") return value;
  const maybeTs = value as Partial<Timestamp>;
  if (typeof maybeTs.toDate === "function") {
    return maybeTs.toDate().toISOString();
  }
  return fallback;
}

export function formatDateTime(isoOrTs: unknown): string {
  try {
    const iso = tsToIso(isoOrTs, "");
    if (!iso) return "";
    const d = new Date(iso);
    if (Number.isNaN(d.getTime())) return "";
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}/${pad(d.getMonth() + 1)}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  } catch {
    return "";
  }
}

function normalizeFortune(raw: Record<string, unknown> | null | undefined, drawnAt = ""): StoredFortune | null {
  if (!raw) return null;
  const no = Number(raw.no ?? raw.id);
  if (!Number.isInteger(no) || no < 1 || no > TOTAL_LOT_COUNT) return null;
  const base = getFortuneByNo(no);
  if (!base) return null;

  const rawItems = raw.items as Partial<typeof base.items> | undefined;
  const items = rawItems && typeof rawItems === "object"
    ? {
        ganbou: rawItems.ganbou || base.items.ganbou,
        machibito: rawItems.machibito || base.items.machibito,
        usemono: rawItems.usemono || base.items.usemono,
        ryokou: rawItems.ryokou || base.items.ryokou,
        shoubai: rawItems.shoubai || base.items.shoubai,
        gakumon: rawItems.gakumon || base.items.gakumon,
        renai: rawItems.renai || base.items.renai,
        yamai: rawItems.yamai || base.items.yamai
      }
    : { ...base.items };

  return {
    no,
    rank: (raw.rank as FortuneRank) || base.rank,
    theme: (raw.theme as typeof base.theme) || base.theme,
    summary: typeof raw.summary === "string" && raw.summary ? raw.summary : base.summary,
    items,
    drawnAt: tsToIso(raw.drawnAt, drawnAt)
  };
}

function readLocalCache(): StoredFortune | null {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    return normalizeFortune(JSON.parse(raw) as Record<string, unknown>);
  } catch {
    return null;
  }
}

export function setCachedDeviceResult(result: StoredFortune | null): void {
  memoryDeviceResult = result;
  try {
    if (result) {
      localStorage.setItem(CACHE_KEY, JSON.stringify(result));
    } else {
      localStorage.removeItem(CACHE_KEY);
    }
  } catch {
    // localStorage unavailable (private browsing quota etc.)
  }
}

export function getCachedDeviceResult(): StoredFortune | null {
  return memoryDeviceResult;
}

export function ensureVisitorAuth(): Promise<string> {
  if (!authPromise) {
    authPromise = (async () => {
      try {
        if (auth.currentUser) {
          visitorUid = auth.currentUser.uid;
        } else {
          const cred = await signInAnonymously(auth);
          visitorUid = cred.user.uid;
        }
        return visitorUid;
      } catch (err) {
        authPromise = null;
        throw err;
      }
    })();
  }
  return authPromise;
}

function classifyError(err: unknown): { kind: DrawErrorKind; message: string } {
  if (!navigator.onLine) {
    return {
      kind: "offline",
      message: "現在オフラインです。通信環境をご確認のうえ再試行してください。"
    };
  }
  const code = String((err as { code?: string })?.code ?? "").toLowerCase();
  if (code.includes("resource-exhausted")) {
    return {
      kind: "quota",
      message: "本日の参拝アクセスが上限に達しました。しばらく時間を置いてから再度お試しください。"
    };
  }
  if (
    code.includes("aborted") ||
    code.includes("deadline-exceeded") ||
    code.includes("unavailable") ||
    code.includes("failed-precondition")
  ) {
    return {
      kind: "busy",
      message: "ただいま参拝が集中しています。少し待ってからもう一度お試しください。"
    };
  }
  return {
    kind: "unknown",
    message: "通信がうまくいきませんでした。少し待ってからもう一度お試しください。"
  };
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function shuffle<T>(arr: T[]): T[] {
  const out = [...arr];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [out[i], out[j]] = [out[j], out[i]];
  }
  return out;
}

/**
 * 読み取り節約のため、同一セッションで確認済みの場合は Firestore を呼ばない。
 * 初回確認または強制検証時のみ devices/{uid} を1回参照し、Admin リセット後の古い localStorage を自動同期する。
 */
export async function checkDeviceDrawnMinimal(forceServerCheck = false): Promise<StoredFortune | null> {
  if (!navigator.onLine) {
    return memoryDeviceResult;
  }
  if (!forceServerCheck && deviceVerifiedThisSession) {
    return memoryDeviceResult;
  }
  const uid = await ensureVisitorAuth();
  const snap = await getDoc(doc(db, "devices", uid));
  deviceVerifiedThisSession = true;
  if (!snap.exists()) {
    setCachedDeviceResult(null);
    return null;
  }
  const data = snap.data();
  if (data.year !== YEAR_KEY || !data.result) {
    setCachedDeviceResult(null);
    return null;
  }
  const normalized = normalizeFortune(
    data.result as Record<string, unknown>,
    tsToIso(data.drawnAt, "")
  );
  setCachedDeviceResult(normalized);
  return normalized;
}

/**
 * localStorage キャッシュ保持端末のみ起動時に1回だけ Firestore と突合する。
 * 新規参拝者（未キャッシュ端末）は 0 リードを維持する。
 */
export async function revalidateCachedDeviceOnStartup(): Promise<boolean> {
  if (!memoryDeviceResult || !navigator.onLine || deviceVerifiedThisSession) {
    return false;
  }
  const prevNo = memoryDeviceResult.no;
  const prevDrawnAt = memoryDeviceResult.drawnAt;
  try {
    const latest = await checkDeviceDrawnMinimal(true);
    const nextNo = latest?.no ?? null;
    const nextDrawnAt = latest?.drawnAt ?? "";
    return nextNo !== prevNo || nextDrawnAt !== prevDrawnAt;
  } catch (err) {
    console.warn("Cached device revalidation skipped:", err);
    return false;
  }
}

/**
 * 重複なし原子的抽選（runTransaction + 指数バックオフ＋ジッター自動リトライ）
 */
export async function drawFromFirestoreAtomic(): Promise<DrawOutcome> {
  if (memoryDeviceResult) {
    return { ok: true, result: memoryDeviceResult, alreadyDrawn: true };
  }
  if (!navigator.onLine) {
    return {
      ok: false,
      errorKind: "offline",
      message: "現在オフラインです。通信回復後にもう一度お試しください。"
    };
  }

  try {
    const uid = await ensureVisitorAuth();
    const deviceRef = doc(db, "devices", uid);

    // 既存引換を1回確認
    const existingSnap = await getDoc(deviceRef);
    if (existingSnap.exists() && existingSnap.data().year === YEAR_KEY && existingSnap.data().result) {
      const data = existingSnap.data();
      const norm = normalizeFortune(
        data.result as Record<string, unknown>,
        tsToIso(data.drawnAt, "")
      );
      if (norm) {
        setCachedDeviceResult(norm);
        deviceVerifiedThisSession = true;
        return { ok: true, result: norm, alreadyDrawn: true };
      }
    }

    // 未消化の棒一覧を1回取得
    const undrawnSnap = await getDocs(
      query(collection(db, "pools", YEAR_KEY, "sticks"), where("drawn", "==", false))
    );
    if (undrawnSnap.empty) {
      return {
        ok: false,
        errorKind: "empty",
        message: "ただいま50本すべてのおみくじが出終わりました。"
      };
    }

    const candidates = shuffle(undrawnSnap.docs.map((d) => d.id));
    const maxAttempts = Math.min(5, candidates.length);
    const baseDelays = [220, 480, 1000, 1800];

    let lastErr: unknown = null;
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const stickId = candidates[attempt];
      const stickRef = doc(db, "pools", YEAR_KEY, "sticks", stickId);
      try {
        const outcome = await runTransaction(db, async (tx) => {
          const devDoc = await tx.get(deviceRef);
          if (devDoc.exists() && devDoc.data().year === YEAR_KEY && devDoc.data().result) {
            const d = devDoc.data();
            const existing = normalizeFortune(
              d.result as Record<string, unknown>,
              tsToIso(d.drawnAt, "")
            );
            return existing ? { retry: false as const, result: existing, alreadyDrawn: true } : { retry: true as const };
          }

          const sDoc = await tx.get(stickRef);
          if (!sDoc.exists() || sDoc.data().drawn === true) {
            return { retry: true as const };
          }

          const sData = sDoc.data();
          const base = getFortuneByNo(Number(sData.no));
          const rawItems = (sData.items as typeof base extends undefined ? never : NonNullable<typeof base>["items"]) ?? base?.items;
          if (!base || !rawItems) {
            return { retry: true as const };
          }

          const cleanResult = {
            no: sData.no as number,
            rank: (sData.rank as FortuneRank) || base.rank,
            theme: (sData.theme as typeof base.theme) || base.theme,
            summary: (sData.summary as string) || base.summary,
            items: {
              ganbou: rawItems.ganbou,
              machibito: rawItems.machibito,
              usemono: rawItems.usemono,
              ryokou: rawItems.ryokou,
              shoubai: rawItems.shoubai,
              gakumon: rawItems.gakumon,
              renai: rawItems.renai,
              yamai: rawItems.yamai
            }
          };

          tx.update(stickRef, {
            drawn: true,
            drawnAt: serverTimestamp(),
            drawnBy: uid
          });
          tx.set(deviceRef, {
            year: YEAR_KEY,
            no: cleanResult.no,
            result: cleanResult,
            drawnAt: serverTimestamp()
          });

          return {
            retry: false as const,
            result: { ...cleanResult, drawnAt: new Date().toISOString() } as StoredFortune,
            alreadyDrawn: false
          };
        });

        if (!outcome.retry && outcome.result) {
          setCachedDeviceResult(outcome.result);
          deviceVerifiedThisSession = true;
          return {
            ok: true,
            result: outcome.result,
            alreadyDrawn: outcome.alreadyDrawn
          };
        }
      } catch (err) {
        lastErr = err;
        const info = classifyError(err);
        if (info.kind === "quota" || info.kind === "offline") {
          return { ok: false, errorKind: info.kind, message: info.message };
        }
      }

      if (attempt < maxAttempts - 1) {
        const delay = baseDelays[Math.min(attempt, baseDelays.length - 1)];
        const jitter = Math.floor(Math.random() * 140);
        await sleep(delay + jitter);
      }
    }

    const classified = classifyError(lastErr ?? { code: "aborted" });
    return { ok: false, errorKind: classified.kind, message: classified.message };
  } catch (err) {
    const classified = classifyError(err);
    return { ok: false, errorKind: classified.kind, message: classified.message };
  }
}

export async function submitResolution(
  nickname: string,
  text: string,
  fortune: StoredFortune
): Promise<void> {
  const uid = await ensureVisitorAuth();
  await addDoc(collection(db, "resolutions"), {
    year: YEAR_KEY,
    nickname,
    text,
    rank: fortune.rank,
    no: fortune.no,
    deviceId: uid,
    createdAt: serverTimestamp()
  });
  // 次回ボードを開くときに最新を含めるようセッションキャッシュを無効化
  boardSessionCache = null;
}

/**
 * 抱負一覧取得（onSnapshot 不使用 / limit(40) / セッション内キャッシュ再利用）
 */
export async function fetchResolutions(forceRefresh = false): Promise<ResolutionItem[]> {
  if (!forceRefresh && boardSessionCache !== null) {
    return boardSessionCache;
  }
  await ensureVisitorAuth();
  const q = query(
    collection(db, "resolutions"),
    where("year", "==", YEAR_KEY),
    orderBy("createdAt", "desc"),
    limit(BOARD_LIMIT)
  );
  const snap = await getDocs(q);
  const items: ResolutionItem[] = snap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      year: String(data.year ?? YEAR_KEY),
      nickname: String(data.nickname ?? "名無しの参拝者"),
      text: String(data.text ?? ""),
      rank: (data.rank as FortuneRank) || "吉",
      no: Number(data.no ?? 1),
      deviceId: String(data.deviceId ?? ""),
      createdAt: tsToIso(data.createdAt, "")
    };
  });
  boardSessionCache = items;
  return items;
}

/* =========================================
   Admin API（セカンダリAuthインスタンス）
   ========================================= */
export function isAdminSignedIn(): boolean {
  return Boolean(adminAuth.currentUser);
}

export async function signInAdminWithPin(pin: string): Promise<boolean> {
  if (pin.trim() !== ADMIN_PIN) return false;
  await signInWithEmailAndPassword(adminAuth, ADMIN_AUTH_EMAIL, ADMIN_AUTH_SECRET);
  return true;
}

export async function signOutAdmin(): Promise<void> {
  if (adminAuth.currentUser) {
    await signOut(adminAuth);
  }
}

export interface AdminSnapshot {
  poolInitialized: boolean;
  remaining: number;
  rankCounts: Record<FortuneRank, number>;
  deviceStatusText: string;
  resolutions: ResolutionItem[];
}

export async function fetchAdminSnapshot(): Promise<AdminSnapshot> {
  const sticksSnap = await getDocs(collection(adminDb, "pools", YEAR_KEY, "sticks"));
  const rankCounts = ALL_RANKS.reduce(
    (acc, r) => ({ ...acc, [r]: 0 }),
    {} as Record<FortuneRank, number>
  );
  let remaining = 0;

  sticksSnap.forEach((d) => {
    const data = d.data();
    if (data.drawn === false) {
      remaining += 1;
      const r = data.rank as FortuneRank;
      if (r in rankCounts) rankCounts[r] += 1;
    }
  });

  const uid = await ensureVisitorAuth();
  const devSnap = await getDoc(doc(adminDb, "devices", uid));
  let deviceStatusText = "未引換";
  if (devSnap.exists() && devSnap.data().year === YEAR_KEY && devSnap.data().result) {
    const d = devSnap.data();
    const dt = formatDateTime(d.drawnAt);
    const rank = String((d.result as Record<string, unknown>).rank ?? "");
    deviceStatusText = `引換済み（第${d.no}番・${rank}${dt ? `・${dt}` : ""}）`;
  }

  const resSnap = await getDocs(
    query(
      collection(adminDb, "resolutions"),
      where("year", "==", YEAR_KEY),
      orderBy("createdAt", "desc"),
      limit(100)
    )
  );
  const resolutions: ResolutionItem[] = resSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      year: String(data.year ?? YEAR_KEY),
      nickname: String(data.nickname ?? "名無しの参拝者"),
      text: String(data.text ?? ""),
      rank: (data.rank as FortuneRank) || "吉",
      no: Number(data.no ?? 1),
      deviceId: String(data.deviceId ?? ""),
      createdAt: tsToIso(data.createdAt, "")
    };
  });

  return {
    poolInitialized: !sticksSnap.empty,
    remaining,
    rankCounts,
    deviceStatusText,
    resolutions
  };
}

export async function adminResetCurrentDevice(): Promise<void> {
  const uid = await ensureVisitorAuth();
  await deleteDoc(doc(adminDb, "devices", uid));
  setCachedDeviceResult(null);
  deviceVerifiedThisSession = true;
}

export async function adminResetAllLot(): Promise<void> {
  const batch = writeBatch(adminDb);
  for (const item of OMIKUJI_LOT) {
    const stickRef = doc(adminDb, "pools", YEAR_KEY, "sticks", String(item.no));
    batch.set(stickRef, {
      no: item.no,
      rank: item.rank,
      theme: item.theme,
      summary: item.summary,
      items: { ...item.items },
      drawn: false,
      drawnAt: null,
      drawnBy: ""
    });
  }
  await batch.commit();

  const devSnap = await getDocs(collection(adminDb, "devices"));
  const docs = devSnap.docs;
  for (let i = 0; i < docs.length; i += 400) {
    const delBatch = writeBatch(adminDb);
    docs.slice(i, i + 400).forEach((d) => delBatch.delete(d.ref));
    await delBatch.commit();
  }
  setCachedDeviceResult(null);
  deviceVerifiedThisSession = true;
}

export async function adminDeleteResolution(resId: string): Promise<void> {
  await deleteDoc(doc(adminDb, "resolutions", resId));
  boardSessionCache = null;
}

export async function adminResetAllResolutions(): Promise<number> {
  const resSnap = await getDocs(collection(adminDb, "resolutions"));
  const docs = resSnap.docs;
  for (let i = 0; i < docs.length; i += 400) {
    const delBatch = writeBatch(adminDb);
    docs.slice(i, i + 400).forEach((d) => delBatch.delete(d.ref));
    await delBatch.commit();
  }
  boardSessionCache = null;
  return docs.length;
}

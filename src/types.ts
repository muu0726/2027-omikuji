export type FortuneRank = "大吉" | "中吉" | "吉" | "小吉" | "末吉" | "凶" | "大凶";
export type FortuneTheme = "gold" | "vermilion" | "amber" | "sage" | "indigo" | "sumi";

export interface FortuneItems {
  ganbou: string;
  machibito: string;
  usemono: string;
  ryokou: string;
  shoubai: string;
  gakumon: string;
  renai: string;
  yamai: string;
}

export interface FortuneEntry {
  no: number;
  rank: FortuneRank;
  theme: FortuneTheme;
  summary: string;
  items: FortuneItems;
}

export interface StoredFortune extends FortuneEntry {
  drawnAt: string;
}

export interface ResolutionItem {
  id: string;
  year: string;
  nickname: string;
  text: string;
  rank: FortuneRank;
  no: number;
  deviceId: string;
  createdAt: string;
}

export type DrawErrorKind = "busy" | "quota" | "offline" | "empty" | "unknown";

export type DrawOutcome =
  | { ok: true; result: StoredFortune; alreadyDrawn: boolean }
  | { ok: false; errorKind: DrawErrorKind; message: string };

export type ScreenName = "opening" | "shake" | "ceremony" | "result" | "board" | "admin";

export const YEAR_KEY = "2027";
export const TOTAL_LOT_COUNT = 50;
export const SHAKE_TARGET = 5;
export const ALL_RANKS: readonly FortuneRank[] = [
  "大吉",
  "中吉",
  "吉",
  "小吉",
  "末吉",
  "凶",
  "大凶"
];

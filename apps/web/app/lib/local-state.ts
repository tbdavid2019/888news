// Reader state kept only in this browser; nothing about a reader leaves it. Storage failures degrade
// silently. Keep the keys and formats once readers have data under them.
import { useSyncExternalStore } from "react";
import { beijingDate } from "@888news/contracts/time";

export const KEYS = {
  starred: "888news-starred-items",
  read: "888news-read-items",
  theme: "888news-theme",
  font: "888news-font",
  changelogSeen: "888news-changelog-seen-version",
  feedbackDraft: "888news-feedback-draft-v1",
  followedPodcasts: "888news-followed-podcasts",
  starredPodcasts: "888news-starred-podcasts",
  byokConfig: "888news-byok-config-v1",
  deviceFingerprint: "888news-device-fp-v1",
} as const;

const LEGACY_KEY_PREFIX = "aihot-";

export const STARRED_LIMIT = 500;
export const READ_LIMIT = 5000;
export const IMPORT_MAX_CHARS = 2_000_000;
const ID_PATTERN = /^[a-zA-Z0-9_-]{1,80}$/;

export interface LocalStarredItem {
  id: string;
  title: string;
  summary: string | null;
  sourceName: string;
  savedAt: string;
  publishedAt: string | null;
  score: number | null;
  aiSelected: boolean;
}

function storage(kind: "local" | "session"): Storage | null {
  try {
    const s = kind === "local" ? window.localStorage : window.sessionStorage;
    return s;
  } catch {
    return null;
  }
}

export function readRaw(key: string, kind: "local" | "session" = "local"): string | null {
  try {
    const s = storage(kind);
    if (!s) return null;
    const current = s.getItem(key);
    if (current !== null) return current;
    if (kind === "local" && key.startsWith("888news-")) {
      const legacyKey = `${LEGACY_KEY_PREFIX}${key.slice("888news-".length)}`;
      const legacy = s.getItem(legacyKey);
      if (legacy !== null) {
        try {
          s.setItem(key, legacy);
          s.removeItem(legacyKey);
        } catch {
          // ignore quota/write failures during best-effort migration
        }
        return legacy;
      }
    }
    return null;
  } catch {
    return null;
  }
}

/** A stored JSON value; null when it is missing, unreadable or not JSON. */
export function readJson(key: string, kind: "local" | "session" = "local"): unknown {
  const raw = readRaw(key, kind);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function writeRaw(key: string, value: string | null, kind: "local" | "session" = "local"): boolean {
  try {
    const s = storage(kind);
    if (!s) return false;
    if (value === null) s.removeItem(key);
    else s.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

// --- change notification (same tab via events, other tabs via the storage event) ---
const listeners = new Map<string, Set<() => void>>();
let subscribers = 0;
function emit(key?: string) {
  for (const [subscribedKey, callbacks] of listeners) {
    if (key === undefined || key === subscribedKey) for (const callback of callbacks) callback();
  }
}
function onStorage(event: StorageEvent) {
  if (event.storageArea && event.storageArea !== storage("local")) return;
  if (event.key === null) cache.clear();
  else cache.delete(event.key);
  // Clear the snapshot once, before notifying all cards. Each key is parsed at most once.
  emit(event.key ?? undefined);
}
function subscribeKey(key: string) {
  return (listener: () => void) => {
    let callbacks = listeners.get(key);
    if (!callbacks) listeners.set(key, callbacks = new Set());
    callbacks.add(listener);
    if (subscribers++ === 0) window.addEventListener("storage", onStorage);
    return () => {
      callbacks.delete(listener);
      if (callbacks.size === 0) listeners.delete(key);
      if (--subscribers === 0) window.removeEventListener("storage", onStorage);
    };
  };
}
const subscribeStarred = subscribeKey(KEYS.starred);
const subscribeRead = subscribeKey(KEYS.read);
const subscribeTheme = subscribeKey(KEYS.theme);
const subscribeFont = subscribeKey(KEYS.font);
const subscribeChangelog = subscribeKey(KEYS.changelogSeen);
const subscribeFollowedPodcasts = subscribeKey(KEYS.followedPodcasts);
const subscribeStarredPodcasts = subscribeKey(KEYS.starredPodcasts);
const subscribeByokConfig = subscribeKey(KEYS.byokConfig);

// Snapshot cache so useSyncExternalStore gets stable references between changes.
const cache = new Map<string, unknown>();
function cached<T>(key: string, compute: () => T): T {
  if (!cache.has(key)) cache.set(key, compute());
  return cache.get(key) as T;
}
function invalidate(key: string) {
  cache.delete(key);
  emit(key);
}

// --- starred ---
function isStarredItem(v: unknown): v is LocalStarredItem {
  if (!v || typeof v !== "object") return false;
  const o = v as Record<string, unknown>;
  return typeof o.id === "string" && ID_PATTERN.test(o.id) && typeof o.title === "string";
}

/** Imported and already stored dates must be representable in the page's display timezone. */
function isDisplayableDate(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    beijingDate(value);
    return true;
  } catch {
    return false;
  }
}

function normalizeStarred(v: Record<string, unknown>): LocalStarredItem {
  return {
    id: String(v.id),
    title: String(v.title),
    summary: typeof v.summary === "string" ? v.summary : null,
    sourceName: typeof v.sourceName === "string" ? v.sourceName : "",
    savedAt: isDisplayableDate(v.savedAt) ? v.savedAt : new Date().toISOString(),
    publishedAt: isDisplayableDate(v.publishedAt) ? v.publishedAt : null,
    score: typeof v.score === "number" ? v.score : null,
    aiSelected: v.aiSelected === true,
  };
}

export function getStarred(): LocalStarredItem[] {
  return cached(KEYS.starred, () => {
    const raw = readRaw(KEYS.starred);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed.filter(isStarredItem).map((v) => normalizeStarred(v as unknown as Record<string, unknown>)).slice(0, STARRED_LIMIT);
    } catch {
      return [];
    }
  });
}

const starredSetCache = { items: null as LocalStarredItem[] | null, ids: new Set<string>() };
export function isStarred(id: string): boolean {
  const items = getStarred();
  if (starredSetCache.items !== items) {
    starredSetCache.items = items;
    starredSetCache.ids = new Set(items.map((item) => item.id));
  }
  return starredSetCache.ids.has(id);
}

export function toggleStar(item: Omit<LocalStarredItem, "savedAt">): boolean {
  const list = getStarred();
  const exists = list.some((s) => s.id === item.id);
  const next = exists ? list.filter((s) => s.id !== item.id) : [{ ...item, savedAt: new Date().toISOString() }, ...list].slice(0, STARRED_LIMIT);
  writeRaw(KEYS.starred, JSON.stringify(next));
  invalidate(KEYS.starred);
  return !exists;
}

export function removeStar(id: string) {
  writeRaw(KEYS.starred, JSON.stringify(getStarred().filter((s) => s.id !== id)));
  invalidate(KEYS.starred);
}

// --- read items (LRU, newest first) ---
export function getReadIds(): string[] {
  return cached(KEYS.read, () => {
    const raw = readRaw(KEYS.read);
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === "string" && ID_PATTERN.test(v)).slice(0, READ_LIMIT) : [];
    } catch {
      return [];
    }
  });
}

const readSetCache = { ids: null as string[] | null, set: new Set<string>() };
export function getReadSet(): Set<string> {
  const ids = getReadIds();
  if (readSetCache.ids !== ids) {
    readSetCache.ids = ids;
    readSetCache.set = new Set(ids);
  }
  return readSetCache.set;
}

export function markRead(id: string) {
  if (!ID_PATTERN.test(id)) return;
  const ids = getReadIds();
  if (ids[0] === id) return;
  const next = [id, ...ids.filter((v) => v !== id)].slice(0, READ_LIMIT);
  writeRaw(KEYS.read, JSON.stringify(next));
  invalidate(KEYS.read);
}

// --- theme ---
export type ThemePreference = "light" | "dark" | null;

export function getThemePreference(): ThemePreference {
  const v = readRaw(KEYS.theme);
  if (v === "light" || v === "dark") return v;
  // Tolerate a JSON-quoted value written by other code paths.
  if (v === '"light"' || v === '"dark"') return JSON.parse(v);
  return null;
}

export function setThemePreference(pref: ThemePreference) {
  writeRaw(KEYS.theme, pref);
  invalidate(KEYS.theme);
}

export function resolvedTheme(pref: ThemePreference = getThemePreference()): "light" | "dark" {
  if (pref) return pref;
  try {
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  } catch {
    return "light";
  }
}

// --- font ---
export type FontPreference = "jetgothic" | "default";

export function getFontPreference(): FontPreference {
  const v = readRaw(KEYS.font);
  if (v === "default" || v === '"default"') return "default";
  return "jetgothic";
}

export function setFontPreference(pref: FontPreference) {
  writeRaw(KEYS.font, pref === "jetgothic" ? null : "default");
  invalidate(KEYS.font);
}

/** Inline script run before paint so the first frame already has the reader's theme and font preference. */
export const THEME_BOOT_SCRIPT = `(function(){try{var t=localStorage.getItem('${KEYS.theme}')||localStorage.getItem('aihot-theme');if(t==='"light"'||t==='"dark"')t=JSON.parse(t);if(t!=='light'&&t!=='dark'){t=window.matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'}document.documentElement.setAttribute('data-theme',t)}catch(e){document.documentElement.setAttribute('data-theme','light')}try{var f=localStorage.getItem('${KEYS.font}');if(f==='"default"')f='default';document.documentElement.setAttribute('data-font',f==='default'?'default':'jetgothic')}catch(e){document.documentElement.setAttribute('data-font','jetgothic')}})();`;

// --- changelog red dot ---
export function getChangelogSeen(): string | null {
  const v = readRaw(KEYS.changelogSeen);
  return v && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? v : null;
}

export function setChangelogSeen(version: string) {
  writeRaw(KEYS.changelogSeen, version);
  invalidate(KEYS.changelogSeen);
}

// --- export / import (version 1) ---
export interface ExportBundle {
  version: 1;
  starred: LocalStarredItem[];
  read: string[];
  theme: "light" | "dark" | "auto" | null;
}

export function exportBundle(): ExportBundle {
  const pref = getThemePreference();
  return { version: 1, starred: getStarred(), read: getReadIds(), theme: pref ?? "auto" };
}

export interface ImportReport {
  starredAdded: number;
  starredSkipped: number;
  readAdded: number;
  readSkipped: number;
  themeApplied: boolean;
  /** The stars were saved but the read marks could not be (storage full or unavailable). */
  readFailed: boolean;
}

/** Merge: existing stars are not overwritten, read ids are unioned, theme only if unset. */
export function importBundle(text: string): ImportReport {
  if (text.length > IMPORT_MAX_CHARS) throw new Error("檔案過大（上限 2,000,000 字元）");
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    throw new Error("不是有效的 JSON 檔案");
  }
  const d = data as Partial<ExportBundle>;
  if (!d || typeof d !== "object" || d.version !== 1) throw new Error("檔案格式不對（需要 version: 1）");
  return mergeLocalData({
    starred: Array.isArray(d.starred) ? d.starred : [],
    read: Array.isArray(d.read) ? d.read : [],
    theme: d.theme ?? null,
  });
}

export function mergeLocalData(incoming: { starred: unknown[]; read: unknown[]; theme: unknown }): ImportReport {
  const current = getStarred();
  const have = new Set(current.map((s) => s.id));
  const additions: LocalStarredItem[] = [];
  let starredSkipped = 0;
  for (const s of incoming.starred) {
    if (!isStarredItem(s)) { starredSkipped++; continue; }
    if (have.has(s.id)) continue;
    have.add(s.id);
    additions.push(normalizeStarred(s as unknown as Record<string, unknown>));
  }
  const room = Math.max(0, STARRED_LIMIT - current.length);
  const accepted = additions.slice(0, room);
  starredSkipped += additions.length - accepted.length;
  const mergedStarred = [...current, ...accepted].sort((a, b) => Date.parse(b.savedAt) - Date.parse(a.savedAt));
  // An import is reported only after it was written; a failure here leaves the browser as it was.
  if (!writeRaw(KEYS.starred, JSON.stringify(mergedStarred))) throw new Error("瀏覽器儲存已滿或不可用，這次沒有匯入任何內容。");

  const readIds = getReadIds();
  const readHave = new Set(readIds);
  const readAdditions: string[] = [];
  let readSkipped = 0;
  for (const id of incoming.read) {
    if (typeof id !== "string" || !ID_PATTERN.test(id)) { readSkipped++; continue; }
    if (readHave.has(id)) continue;
    readHave.add(id);
    readAdditions.push(id);
  }
  const readRoom = Math.max(0, READ_LIMIT - readIds.length);
  readSkipped += Math.max(0, readAdditions.length - readRoom);
  const readFailed = !writeRaw(KEYS.read, JSON.stringify([...readIds, ...readAdditions.slice(0, readRoom)]));

  let themeApplied = false;
  if (!getThemePreference() && (incoming.theme === "light" || incoming.theme === "dark")) {
    themeApplied = writeRaw(KEYS.theme, incoming.theme);
  }
  cache.clear();
  emit();
  return { starredAdded: accepted.length, starredSkipped, readAdded: readFailed ? 0 : Math.min(readAdditions.length, readRoom), readSkipped, themeApplied, readFailed };
}

// --- React hooks ---
const EMPTY_STARRED: LocalStarredItem[] = [];
const EMPTY_SET = new Set<string>();

export function useStarred(): LocalStarredItem[] {
  return useSyncExternalStore(subscribeStarred, getStarred, () => EMPTY_STARRED);
}

export function useIsStarred(id: string): boolean {
  return useSyncExternalStore(subscribeStarred, () => isStarred(id), () => false);
}

export function useReadSet(): Set<string> {
  return useSyncExternalStore(subscribeRead, getReadSet, () => EMPTY_SET);
}

export function useThemePreference(): ThemePreference {
  return useSyncExternalStore(subscribeTheme, getThemePreference, () => null);
}

export function useFontPreference(): FontPreference {
  return useSyncExternalStore(subscribeFont, getFontPreference, () => "jetgothic");
}

export function useChangelogSeen(): string | null {
  return useSyncExternalStore(subscribeChangelog, getChangelogSeen, () => null);
}

// --- Podcast Subscriptions & Stars ---
const EMPTY_STRINGS: string[] = [];

export function getFollowedPodcasts(): string[] {
  return cached(KEYS.followedPodcasts, () => {
    const v = readRaw(KEYS.followedPodcasts);
    if (!v) return EMPTY_STRINGS;
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed : EMPTY_STRINGS;
    } catch {
      return EMPTY_STRINGS;
    }
  });
}

export function isPodcastFollowed(id: string): boolean {
  return getFollowedPodcasts().includes(id);
}

export function toggleFollowPodcast(id: string): boolean {
  const current = getFollowedPodcasts();
  const exists = current.includes(id);
  const next = exists ? current.filter((x) => x !== id) : [...current, id];
  writeRaw(KEYS.followedPodcasts, JSON.stringify(next));
  invalidate(KEYS.followedPodcasts);
  return !exists;
}

export function useFollowedPodcasts(): string[] {
  return useSyncExternalStore(
    subscribeFollowedPodcasts,
    getFollowedPodcasts,
    () => EMPTY_STRINGS
  );
}

export function useIsPodcastFollowed(id: string): boolean {
  return useSyncExternalStore(
    subscribeFollowedPodcasts,
    () => isPodcastFollowed(id),
    () => false
  );
}

export function getStarredPodcastEpisodes(): string[] {
  return cached(KEYS.starredPodcasts, () => {
    const v = readRaw(KEYS.starredPodcasts);
    if (!v) return EMPTY_STRINGS;
    try {
      const parsed = JSON.parse(v);
      return Array.isArray(parsed) ? parsed : EMPTY_STRINGS;
    } catch {
      return EMPTY_STRINGS;
    }
  });
}

export function isPodcastEpisodeStarred(id: string): boolean {
  return getStarredPodcastEpisodes().includes(id);
}

export function toggleStarPodcastEpisode(id: string): boolean {
  const current = getStarredPodcastEpisodes();
  const exists = current.includes(id);
  const next = exists ? current.filter((x) => x !== id) : [...current, id];
  writeRaw(KEYS.starredPodcasts, JSON.stringify(next));
  invalidate(KEYS.starredPodcasts);
  return !exists;
}

export function useStarredPodcastEpisodes(): string[] {
  return useSyncExternalStore(
    subscribeStarredPodcasts,
    getStarredPodcastEpisodes,
    () => EMPTY_STRINGS
  );
}

export function useIsPodcastEpisodeStarred(id: string): boolean {
  return useSyncExternalStore(
    subscribeStarredPodcasts,
    () => isPodcastEpisodeStarred(id),
    () => false
  );
}

// --- BYOK settings (stored in browser local storage only) ---
export type ByokProvider = "openai" | "gemini" | "groq" | "grok" | "openrouter" | "bedrock" | "deepseek" | "custom";

export interface ByokConfig {
  provider: ByokProvider;
  model: string;
  key: string;
  keys?: Partial<Record<ByokProvider, string>>;
  baseUrl?: string;
  rememberKey: boolean;
}

export const VALID_BYOK_PROVIDERS: readonly ByokProvider[] = [
  "openai",
  "gemini",
  "groq",
  "grok",
  "openrouter",
  "bedrock",
  "deepseek",
  "custom",
] as const;

export const DEFAULT_BYOK_CONFIG: ByokConfig = {
  provider: "openai",
  model: "",
  key: "",
  keys: {},
  baseUrl: "",
  rememberKey: true,
};

export function getByokConfig(): ByokConfig {
  return cached(KEYS.byokConfig, () => {
    const raw = readJson(KEYS.byokConfig);
    if (!raw || typeof raw !== "object") return DEFAULT_BYOK_CONFIG;
    const o = raw as Record<string, unknown>;
    const provider = typeof o.provider === "string" && (VALID_BYOK_PROVIDERS as readonly string[]).includes(o.provider)
      ? (o.provider as ByokProvider)
      : "openai";
    const rememberKey = o.rememberKey !== false;

    // Read per-provider keys mapping
    const rawKeys = o.keys && typeof o.keys === "object" ? (o.keys as Record<string, unknown>) : null;
    const keys: Partial<Record<ByokProvider, string>> = {};
    if (rawKeys && rememberKey) {
      for (const p of VALID_BYOK_PROVIDERS) {
        if (typeof rawKeys[p] === "string" && rawKeys[p]) {
          keys[p] = rawKeys[p] as string;
        }
      }
    }

    // Active key: prefer keys[provider], fall back to legacy o.key
    let key = "";
    if (rememberKey) {
      if (keys[provider]) {
        key = keys[provider]!;
      } else if (typeof o.key === "string" && o.key) {
        key = o.key;
        keys[provider] = key;
      }
    }

    return {
      provider,
      model: typeof o.model === "string" ? o.model.trim() : "",
      key,
      keys,
      baseUrl: typeof o.baseUrl === "string" ? o.baseUrl : (provider === "bedrock" ? "us-east-1" : ""),
      rememberKey,
    };
  });
}

export function saveByokConfig(cfg: ByokConfig): void {
  const keys: Partial<Record<ByokProvider, string>> = { ...(cfg.keys || {}) };
  if (cfg.rememberKey && cfg.key) {
    keys[cfg.provider] = cfg.key;
  } else if (!cfg.key) {
    delete keys[cfg.provider];
  }

  const toStore: ByokConfig = {
    provider: cfg.provider,
    model: cfg.model,
    key: cfg.rememberKey ? cfg.key : "",
    keys: cfg.rememberKey ? keys : {},
    baseUrl: cfg.baseUrl || "",
    rememberKey: cfg.rememberKey !== false,
  };

  const current = getByokConfig();
  if (
    current.provider === toStore.provider &&
    current.model === toStore.model &&
    current.key === toStore.key &&
    current.baseUrl === toStore.baseUrl &&
    current.rememberKey === toStore.rememberKey &&
    JSON.stringify(current.keys || {}) === JSON.stringify(toStore.keys || {})
  ) {
    return;
  }

  writeRaw(KEYS.byokConfig, JSON.stringify(toStore));
  invalidate(KEYS.byokConfig);
}

export function clearByokConfig(): void {
  try {
    storage("local")?.removeItem(KEYS.byokConfig);
  } catch {}
  invalidate(KEYS.byokConfig);
}

export function getDeviceFingerprint(): string {
  try {
    let fp = readRaw(KEYS.deviceFingerprint);
    if (!fp || fp.length < 10) {
      if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        fp = crypto.randomUUID();
      } else {
        fp = "dfp-" + Math.random().toString(36).slice(2) + Date.now().toString(36);
      }
      writeRaw(KEYS.deviceFingerprint, fp);
    }
    return fp;
  } catch {
    return "";
  }
}

export function useByokConfig(): ByokConfig {
  return useSyncExternalStore(
    subscribeByokConfig,
    getByokConfig,
    () => DEFAULT_BYOK_CONFIG
  );
}

export { subscribeByokConfig };



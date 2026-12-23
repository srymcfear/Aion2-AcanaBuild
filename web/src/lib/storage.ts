import type {
  ArcanaSlot,
  EquippedArcanaSlot,
  SkillPointAllocation,
} from "../types/skills";
import {
  ACTIVE_MAX_SLOTS,
  ARCANA_SKILL_OPTIONS_COUNT,
  ARCANA_SLOTS,
  createDefaultArcanaLoadout,
  createEmptyArcanaOptions,
  MAX_BASE_LEVEL,
  MAX_DAEVANION_BONUS,
  PASSIVE_TARGET_SLOTS,
  sanitizePoints,
  VALID_CLASS_SLUGS,
} from "./skillCalc";

const BUILDS_KEY = "acanabuild-builds-v1";
const LAST_CLASS_KEY = "acanabuild-last-class";
const THEME_KEY = "acanabuild-theme";
const LANG_KEY = "acanabuild-lang";
const COMPACT_KEY = "acanabuild-compact";

export interface StoredClassBuild {
  activeSlugs: string[];
  passiveSlugs: string[];
  allocations: Record<string, SkillPointAllocation>;
  arcanaLoadout: Record<ArcanaSlot, EquippedArcanaSlot>;
}

export function readStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage failures in restricted browsing modes
  }
}

export function loadTheme(): "dark" | "light" {
  return readStorage(THEME_KEY) === "light" ? "light" : "dark";
}

export function saveTheme(theme: "dark" | "light"): void {
  writeStorage(THEME_KEY, theme);
}

export function loadLang(): "vi" | "en" {
  return readStorage(LANG_KEY) === "en" ? "en" : "vi";
}

export function saveLang(lang: "vi" | "en"): void {
  writeStorage(LANG_KEY, lang);
}

export function loadCompactMode(): boolean {
  return readStorage(COMPACT_KEY) === "1";
}

export function saveCompactMode(compact: boolean): void {
  writeStorage(COMPACT_KEY, compact ? "1" : "0");
}

export function loadLastClass(): string | null {
  const saved = readStorage(LAST_CLASS_KEY);
  return saved && VALID_CLASS_SLUGS.has(saved) ? saved : null;
}

export function saveLastClass(classSlug: string): void {
  if (VALID_CLASS_SLUGS.has(classSlug)) {
    writeStorage(LAST_CLASS_KEY, classSlug);
  }
}

function readAllBuildsRaw(): Record<string, unknown> {
  const raw = readStorage(BUILDS_KEY);
  if (!raw) return {};
  try {
    const parsed: unknown = JSON.parse(raw);
    if (parsed && typeof parsed === "object" && !Array.isArray(parsed)) {
      return parsed as Record<string, unknown>;
    }
  } catch {
    return {};
  }
  return {};
}

function sanitizeStoredArcana(raw: unknown): Record<ArcanaSlot, EquippedArcanaSlot> {
  const loadout = createDefaultArcanaLoadout();
  if (!raw || typeof raw !== "object") return loadout;

  const map = raw as Record<string, unknown>;
  for (const slot of ARCANA_SLOTS) {
    const item = map[slot];
    if (!item || typeof item !== "object") continue;
    const obj = item as Record<string, unknown>;
    const cardId = typeof obj.cardId === "string" && obj.cardId ? obj.cardId : null;
    const options = createEmptyArcanaOptions();

    if (Array.isArray(obj.options)) {
      for (let i = 0; i < Math.min(ARCANA_SKILL_OPTIONS_COUNT, obj.options.length); i++) {
        const opt = obj.options[i];
        if (opt && typeof opt === "object") {
          const optObj = opt as Record<string, unknown>;
          const skillSlug =
            typeof optObj.skillSlug === "string" && optObj.skillSlug ? optObj.skillSlug : null;
          options[i] = {
            skillSlug,
            points: skillSlug ? sanitizePoints(Number(optObj.points), 4) : 0,
          };
        }
      }
    }

    loadout[slot] = { slot, cardId, options };
  }

  return loadout;
}

function sanitizeStoredAllocations(raw: unknown): Record<string, SkillPointAllocation> {
  const result: Record<string, SkillPointAllocation> = {};
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return result;

  for (const [slug, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== "object") continue;
    const v = val as Record<string, unknown>;
    result[slug] = {
      base: sanitizePoints(Number(v.base), MAX_BASE_LEVEL),
      daevanion: sanitizePoints(Number(v.daevanion), MAX_DAEVANION_BONUS),
      gear: sanitizePoints(Number(v.gear), 99),
      arcana: sanitizePoints(Number(v.arcana ?? 0), 99),
    };
  }
  return result;
}

export function loadClassBuild(
  classSlug: string,
  validActiveSet: Set<string>,
  validPassiveSet: Set<string>,
): StoredClassBuild | null {
  if (!VALID_CLASS_SLUGS.has(classSlug)) return null;
  const all = readAllBuildsRaw();
  const entry = all[classSlug];
  if (!entry || typeof entry !== "object") return null;

  const obj = entry as Record<string, unknown>;
  const activeSlugs = Array.isArray(obj.activeSlugs)
    ? Array.from(
        new Set(
          obj.activeSlugs.filter(
            (s): s is string => typeof s === "string" && validActiveSet.has(s),
          ),
        ),
      ).slice(0, ACTIVE_MAX_SLOTS)
    : [];

  const passiveSlugs = Array.isArray(obj.passiveSlugs)
    ? Array.from(
        new Set(
          obj.passiveSlugs.filter(
            (s): s is string => typeof s === "string" && validPassiveSet.has(s),
          ),
        ),
      ).slice(0, PASSIVE_TARGET_SLOTS)
    : [];

  return {
    activeSlugs,
    passiveSlugs,
    allocations: sanitizeStoredAllocations(obj.allocations),
    arcanaLoadout: sanitizeStoredArcana(obj.arcanaLoadout),
  };
}

export function saveClassBuild(classSlug: string, build: StoredClassBuild): void {
  if (!VALID_CLASS_SLUGS.has(classSlug)) return;
  const all = readAllBuildsRaw();
  all[classSlug] = build;
  writeStorage(BUILDS_KEY, JSON.stringify(all));
}

export function clearClassBuild(classSlug: string): void {
  if (!VALID_CLASS_SLUGS.has(classSlug)) return;
  const all = readAllBuildsRaw();
  if (classSlug in all) {
    delete all[classSlug];
    writeStorage(BUILDS_KEY, JSON.stringify(all));
  }
}

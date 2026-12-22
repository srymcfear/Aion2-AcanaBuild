import type { SkillPointAllocation } from "../types/skills";

export const DEFAULT_BASE_LEVEL = 10;
export const DEFAULT_DAEVANION_BONUS = 4;
export const DEFAULT_MAX_LEVEL = 40;

export const ACTIVE_MIN_SLOTS = 4;
export const ACTIVE_MAX_SLOTS = 5;
export const PASSIVE_TARGET_SLOTS = 4;

export interface LevelCalculationResult {
  base: number;
  daevanion: number;
  gear: number;
  arcana: number;
  rawTotal: number;
  effectiveLevel: number;
  maxLevel: number;
  isMaxed: boolean;
  overcap: number;
}

export function createDefaultAllocation(): SkillPointAllocation {
  return {
    base: DEFAULT_BASE_LEVEL,
    daevanion: DEFAULT_DAEVANION_BONUS,
    gear: 0,
    arcana: 0,
  };
}

export function sanitizePoints(value: number, max = 99): number {
  if (!Number.isFinite(value) || Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.min(max, Math.floor(value)));
}

export function calculateSkillLevel(
  allocation: Partial<SkillPointAllocation>,
  maxLevel = DEFAULT_MAX_LEVEL,
): LevelCalculationResult {
  const base = sanitizePoints(allocation.base ?? DEFAULT_BASE_LEVEL);
  const daevanion = sanitizePoints(allocation.daevanion ?? DEFAULT_DAEVANION_BONUS);
  const gear = sanitizePoints(allocation.gear ?? 0);
  const arcana = sanitizePoints(allocation.arcana ?? 0);
  const safeMax = Math.max(1, maxLevel || DEFAULT_MAX_LEVEL);

  const rawTotal = base + daevanion + gear + arcana;
  const effectiveLevel = Math.min(rawTotal, safeMax);
  const overcap = Math.max(0, rawTotal - safeMax);

  return {
    base,
    daevanion,
    gear,
    arcana,
    rawTotal,
    effectiveLevel,
    maxLevel: safeMax,
    isMaxed: rawTotal >= safeMax,
    overcap,
  };
}

export interface BuildValidation {
  activeValid: boolean;
  passiveValid: boolean;
  isComplete: boolean;
  activeRemainingToMin: number;
  passiveRemaining: number;
}

export function validateBuildSelection(
  activeCount: number,
  passiveCount: number,
): BuildValidation {
  const activeValid = activeCount >= ACTIVE_MIN_SLOTS && activeCount <= ACTIVE_MAX_SLOTS;
  const passiveValid = passiveCount === PASSIVE_TARGET_SLOTS;

  return {
    activeValid,
    passiveValid,
    isComplete: activeValid && passiveValid,
    activeRemainingToMin: Math.max(0, ACTIVE_MIN_SLOTS - activeCount),
    passiveRemaining: Math.max(0, PASSIVE_TARGET_SLOTS - passiveCount),
  };
}

export interface SerializedBuildState {
  classSlug: string;
  activeSlugs: string[];
  passiveSlugs: string[];
  allocations: Record<string, SkillPointAllocation>;
}

export function encodeBuildToHash(state: SerializedBuildState): string {
  const params = new URLSearchParams();
  params.set("c", state.classSlug);
  if (state.activeSlugs.length > 0) {
    params.set("a", state.activeSlugs.join(","));
  }
  if (state.passiveSlugs.length > 0) {
    params.set("p", state.passiveSlugs.join(","));
  }
  const nonDefault: string[] = [];
  for (const slug of [...state.activeSlugs, ...state.passiveSlugs]) {
    const alloc = state.allocations[slug];
    if (!alloc) continue;
    if (
      alloc.base !== DEFAULT_BASE_LEVEL ||
      alloc.daevanion !== DEFAULT_DAEVANION_BONUS ||
      alloc.gear !== 0 ||
      alloc.arcana !== 0
    ) {
      nonDefault.push(`${slug}:${alloc.base}.${alloc.daevanion}.${alloc.gear}.${alloc.arcana}`);
    }
  }
  if (nonDefault.length > 0) {
    params.set("pts", nonDefault.join(";"));
  }
  return `#${params.toString()}`;
}

export function decodeBuildFromHash(hash: string): Partial<SerializedBuildState> | null {
  const raw = hash.startsWith("#") ? hash.slice(1) : hash;
  if (!raw) return null;
  const params = new URLSearchParams(raw);
  const classSlug = params.get("c") || undefined;
  const activeSlugs = params.get("a")?.split(",").filter(Boolean) ?? [];
  const passiveSlugs = params.get("p")?.split(",").filter(Boolean) ?? [];
  const allocations: Record<string, SkillPointAllocation> = {};

  const ptsRaw = params.get("pts");
  if (ptsRaw) {
    for (const entry of ptsRaw.split(";")) {
      const [slug, values] = entry.split(":");
      if (!slug || !values) continue;
      const [b, d, g, ar] = values.split(".").map((n) => sanitizePoints(Number(n)));
      allocations[slug] = {
        base: b ?? DEFAULT_BASE_LEVEL,
        daevanion: d ?? DEFAULT_DAEVANION_BONUS,
        gear: g ?? 0,
        arcana: ar ?? 0,
      };
    }
  }

  return { classSlug, activeSlugs, passiveSlugs, allocations };
}

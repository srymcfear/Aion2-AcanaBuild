import type {
  ArcanaData,
  ArcanaSkillOptionSlot,
  ArcanaSlot,
  EquippedArcanaSlot,
  Skill,
  SkillPointAllocation,
} from "../types/skills";

export const DEFAULT_BASE_LEVEL = 10;
export const DEFAULT_DAEVANION_BONUS = 4;
export const DEFAULT_MAX_LEVEL = 40;

export const ACTIVE_MIN_SLOTS = 4;
export const ACTIVE_MAX_SLOTS = 6;
export const PASSIVE_TARGET_SLOTS = 4;

export const ARCANA_SKILL_OPTIONS_COUNT = 4;

export const ARCANA_SLOTS: ArcanaSlot[] = [
  "chalice",
  "parchment",
  "compass",
  "bell",
  "mirror",
  "scales",
];

export const ARCANA_SLOT_LABELS: Record<ArcanaSlot, string> = {
  bell: "Bell",
  chalice: "Chalice",
  compass: "Compass",
  mirror: "Mirror",
  parchment: "Parchment",
  scales: "Scales",
};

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

export function createEmptyArcanaOptions(): ArcanaSkillOptionSlot[] {
  return Array.from({ length: ARCANA_SKILL_OPTIONS_COUNT }, () => ({
    skillSlug: null,
    points: 0,
  }));
}

export function createDefaultArcanaLoadout(): Record<ArcanaSlot, EquippedArcanaSlot> {
  return {
    bell: { slot: "bell", cardId: null, options: createEmptyArcanaOptions() },
    chalice: { slot: "chalice", cardId: null, options: createEmptyArcanaOptions() },
    compass: { slot: "compass", cardId: null, options: createEmptyArcanaOptions() },
    mirror: { slot: "mirror", cardId: null, options: createEmptyArcanaOptions() },
    parchment: { slot: "parchment", cardId: null, options: createEmptyArcanaOptions() },
    scales: { slot: "scales", cardId: null, options: createEmptyArcanaOptions() },
  };
}

export function sanitizePoints(value: number, max = 99): number {
  if (!Number.isFinite(value) || Number.isNaN(value)) {
    return 0;
  }
  return Math.max(0, Math.min(max, Math.floor(value)));
}

export function computeArcanaSkillBonuses(
  equipped: Record<ArcanaSlot, EquippedArcanaSlot>,
): Record<string, number> {
  const bonuses: Record<string, number> = {};
  for (const slot of ARCANA_SLOTS) {
    const entry = equipped[slot];
    if (!entry || !entry.cardId) continue;
    for (const opt of entry.options) {
      if (!opt.skillSlug) continue;
      const pts = sanitizePoints(opt.points, 4);
      if (pts <= 0) continue;
      bonuses[opt.skillSlug] = (bonuses[opt.skillSlug] ?? 0) + pts;
    }
  }
  return bonuses;
}

export function getAllowedSkillsForArcanaSlot(
  arcanaData: ArcanaData | null,
  classSlug: string,
  slot: ArcanaSlot,
  classSkills: Skill[],
): { skills: Skill[]; isFilteredByMeta: boolean } {
  const pool = arcanaData?.skill_pools_by_class?.[classSlug]?.[slot];
  if (pool && pool.length > 0) {
    const poolSet = new Set(pool);
    const matched = classSkills.filter((s) => poolSet.has(s.slug));
    if (matched.length > 0) {
      return { skills: matched, isFilteredByMeta: true };
    }
  }
  return { skills: classSkills, isFilteredByMeta: false };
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
  arcanaLoadout?: Record<ArcanaSlot, EquippedArcanaSlot>;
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
      alloc.gear !== 0
    ) {
      nonDefault.push(`${slug}:${alloc.base}.${alloc.daevanion}.${alloc.gear}.0`);
    }
  }
  if (nonDefault.length > 0) {
    params.set("pts", nonDefault.join(";"));
  }

  if (state.arcanaLoadout) {
    const arcEntries: string[] = [];
    for (const slot of ARCANA_SLOTS) {
      const item = state.arcanaLoadout[slot];
      if (item?.cardId) {
        const optsStr = item.options
          .map((o) => `${o.skillSlug ?? ""}@${o.points}`)
          .join(",");
        arcEntries.push(`${slot}:${item.cardId}:${optsStr}`);
      }
    }
    if (arcEntries.length > 0) {
      params.set("arc", arcEntries.join(";"));
    }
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

  const arcanaLoadout = createDefaultArcanaLoadout();
  const arcRaw = params.get("arc");
  if (arcRaw) {
    for (const entry of arcRaw.split(";")) {
      const [slotStr, cardId, optsRaw] = entry.split(":");
      if (slotStr && ARCANA_SLOTS.includes(slotStr as ArcanaSlot) && cardId) {
        const slot = slotStr as ArcanaSlot;
        const options = createEmptyArcanaOptions();
        if (optsRaw) {
          const parsed = optsRaw.split(",");
          for (let i = 0; i < Math.min(ARCANA_SKILL_OPTIONS_COUNT, parsed.length); i++) {
            const [sSlug, pts] = parsed[i].split("@");
            options[i] = {
              skillSlug: sSlug || null,
              points: sanitizePoints(Number(pts), 4),
            };
          }
        }
        arcanaLoadout[slot] = {
          slot,
          cardId,
          options,
        };
      }
    }
  }

  return { classSlug, activeSlugs, passiveSlugs, allocations, arcanaLoadout };
}

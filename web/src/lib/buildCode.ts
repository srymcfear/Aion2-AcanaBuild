import type {
  ArcanaData,
  ArcanaSlot,
  ClassData,
  EquippedArcanaSlot,
  SkillPointAllocation,
} from "../types/skills";
import {
  ACTIVE_MAX_SLOTS,
  ARCANA_SKILL_OPTIONS_COUNT,
  ARCANA_SLOTS,
  createDefaultArcanaLoadout,
  createEmptyArcanaOptions,
  DEFAULT_BASE_LEVEL,
  DEFAULT_DAEVANION_BONUS,
  MAX_BASE_LEVEL,
  MAX_DAEVANION_BONUS,
  PASSIVE_TARGET_SLOTS,
  sanitizePoints,
} from "./skillCalc";

export const CODE_VERSION = 1;
export const CODE_SUFFIX = "AION2";

export const CLASS_ORDER = [
  "gladiator",
  "templar",
  "assassin",
  "ranger",
  "sorcerer",
  "spiritmaster",
  "cleric",
  "chanter",
  "brawler",
] as const;

export interface BuildCodePayload {
  classSlug: string;
  activeSlugs: string[];
  passiveSlugs: string[];
  allocations: Record<string, SkillPointAllocation>;
  arcanaLoadout: Record<ArcanaSlot, EquippedArcanaSlot>;
}

export interface DecodedRawBuildCode {
  classSlug: string;
  activeIndices: number[];
  passiveIndices: number[];
  customPoints: Array<{
    unifiedSkillIndex: number;
    base: number;
    daevanion: number;
    gear: number;
  }>;
  arcanaEntries: Array<{
    slot: ArcanaSlot;
    cardIndex: number;
    options: Array<{ unifiedSkillIndex: number; points: number }>;
  }>;
}

function toHexByte(n: number): string {
  return (n & 0xff).toString(16).toUpperCase().padStart(2, "0");
}

function toHexNibble(n: number): string {
  return (n & 0x0f).toString(16).toUpperCase();
}

export function extractBuildCode(input: string): string | null {
  const trimmed = input.trim();
  if (!trimmed) return null;

  const hashIdx = trimmed.indexOf("#");
  let candidate = trimmed;
  if (hashIdx !== -1) {
    const params = new URLSearchParams(trimmed.slice(hashIdx + 1));
    const b = params.get("b");
    if (b) candidate = b.trim();
  } else if (trimmed.includes("b=")) {
    const params = new URLSearchParams(trimmed);
    const b = params.get("b");
    if (b) candidate = b.trim();
  }

  const normalized = candidate.replace(/\s+/g, "").toUpperCase();
  if (!normalized.endsWith(CODE_SUFFIX)) return null;
  const hexBody = normalized.slice(0, -CODE_SUFFIX.length);
  if (hexBody.length < 10 || hexBody.length % 2 !== 0) return null;
  if (!/^[0-9A-F]+$/.test(hexBody)) return null;

  return normalized;
}

export function encodeBuildCode(
  payload: BuildCodePayload,
  classData: ClassData,
  arcanaData: ArcanaData | null,
): string {
  const classIndex = CLASS_ORDER.indexOf(
    payload.classSlug as (typeof CLASS_ORDER)[number],
  );
  const safeClassIndex = classIndex >= 0 ? classIndex : 0;

  const activeIndexMap = new Map<string, number>();
  classData.skills.active.forEach((s, idx) => activeIndexMap.set(s.slug, idx));
  const passiveIndexMap = new Map<string, number>();
  classData.skills.passive.forEach((s, idx) => passiveIndexMap.set(s.slug, idx));

  const activeCount = classData.skills.active.length;
  const toUnifiedIndex = (slug: string): number => {
    const aIdx = activeIndexMap.get(slug);
    if (aIdx !== undefined) return aIdx;
    const pIdx = passiveIndexMap.get(slug);
    if (pIdx !== undefined) return activeCount + pIdx;
    return -1;
  };

  const activeIndices = Array.from(new Set(payload.activeSlugs))
    .map((slug) => activeIndexMap.get(slug))
    .filter((idx): idx is number => idx !== undefined && idx < 16)
    .slice(0, ACTIVE_MAX_SLOTS);

  const passiveIndices = Array.from(new Set(payload.passiveSlugs))
    .map((slug) => passiveIndexMap.get(slug))
    .filter((idx): idx is number => idx !== undefined && idx < 16)
    .slice(0, PASSIVE_TARGET_SLOTS);

  const parts: string[] = [];
  parts.push(toHexByte(CODE_VERSION));
  parts.push(toHexByte(safeClassIndex));
  parts.push(toHexByte((activeIndices.length << 4) | passiveIndices.length));

  const nibbles = [...activeIndices, ...passiveIndices].map(toHexNibble);
  if (nibbles.length % 2 !== 0) nibbles.push("0");
  parts.push(nibbles.join(""));

  const customPoints: Array<{ idx: number; base: number; daev: number; gear: number }> = [];
  for (const slug of [...payload.activeSlugs, ...payload.passiveSlugs]) {
    const alloc = payload.allocations[slug];
    if (!alloc) continue;
    const base = sanitizePoints(alloc.base, MAX_BASE_LEVEL);
    const daev = sanitizePoints(alloc.daevanion, MAX_DAEVANION_BONUS);
    const gear = sanitizePoints(alloc.gear, 63);
    if (base === DEFAULT_BASE_LEVEL && daev === DEFAULT_DAEVANION_BONUS && gear === 0) {
      continue;
    }
    const idx = toUnifiedIndex(slug);
    if (idx >= 0 && idx < 32) {
      customPoints.push({ idx, base, daev, gear });
    }
  }

  parts.push(toHexByte(customPoints.length));
  for (const pt of customPoints) {
    const packed16 = ((pt.base & 0x3f) << 10) | ((pt.daev & 0x0f) << 6) | (pt.gear & 0x3f);
    parts.push(toHexByte(pt.idx));
    parts.push(toHexByte((packed16 >> 8) & 0xff));
    parts.push(toHexByte(packed16 & 0xff));
  }

  let arcanaMask = 0;
  const arcanaBytes: string[] = [];
  ARCANA_SLOTS.forEach((slot, slotBit) => {
    const equipped = payload.arcanaLoadout[slot];
    if (!equipped?.cardId || !arcanaData) return;

    const uniqueCards = (arcanaData.cards_by_slot[slot] ?? []).filter(
      (c) => c.grade === "Unique",
    );
    const cardIdx = uniqueCards.findIndex((c) => c.id === equipped.cardId);
    if (cardIdx < 0 || cardIdx > 15) return;

    arcanaMask |= 1 << slotBit;
    const validOpts: Array<{ uIdx: number; pts: number }> = [];
    for (const opt of equipped.options ?? []) {
      if (!opt.skillSlug) continue;
      const uIdx = toUnifiedIndex(opt.skillSlug);
      const pts = sanitizePoints(opt.points, 4);
      if (uIdx >= 0 && uIdx < 32 && pts > 0) {
        validOpts.push({ uIdx, pts });
      }
    }

    arcanaBytes.push(toHexByte((cardIdx << 4) | (validOpts.length & 0x0f)));
    for (const opt of validOpts.slice(0, ARCANA_SKILL_OPTIONS_COUNT)) {
      arcanaBytes.push(toHexByte(((opt.uIdx & 0x1f) << 3) | (opt.pts & 0x07)));
    }
  });

  parts.push(toHexByte(arcanaMask));
  if (arcanaBytes.length > 0) {
    parts.push(arcanaBytes.join(""));
  }

  return `${parts.join("")}${CODE_SUFFIX}`;
}

export function decodeRawBuildCode(input: string): DecodedRawBuildCode | null {
  const normalized = extractBuildCode(input);
  if (!normalized) return null;

  const hex = normalized.slice(0, -CODE_SUFFIX.length);
  const bytes: number[] = [];
  for (let i = 0; i < hex.length; i += 2) {
    bytes.push(Number.parseInt(hex.slice(i, i + 2), 16));
  }

  let pos = 0;
  const readByte = (): number | null => {
    if (pos >= bytes.length) return null;
    return bytes[pos++];
  };

  const version = readByte();
  if (version !== CODE_VERSION) return null;

  const classIdx = readByte();
  if (classIdx === null || classIdx >= CLASS_ORDER.length) return null;
  const classSlug = CLASS_ORDER[classIdx];

  const counts = readByte();
  if (counts === null) return null;
  const activeCount = (counts >> 4) & 0x0f;
  const passiveCount = counts & 0x0f;
  if (activeCount > ACTIVE_MAX_SLOTS || passiveCount > PASSIVE_TARGET_SLOTS) return null;

  const totalNibbles = activeCount + passiveCount;
  const nibbleBytesCount = Math.ceil(totalNibbles / 2);
  const nibbles: number[] = [];
  for (let i = 0; i < nibbleBytesCount; i++) {
    const b = readByte();
    if (b === null) return null;
    nibbles.push((b >> 4) & 0x0f);
    nibbles.push(b & 0x0f);
  }
  const activeIndices = nibbles.slice(0, activeCount);
  const passiveIndices = nibbles.slice(activeCount, activeCount + passiveCount);

  const customCount = readByte();
  if (customCount === null || customCount > 16) return null;
  const customPoints: DecodedRawBuildCode["customPoints"] = [];
  for (let i = 0; i < customCount; i++) {
    const idx = readByte();
    const hi = readByte();
    const lo = readByte();
    if (idx === null || hi === null || lo === null) return null;
    const packed16 = (hi << 8) | lo;
    customPoints.push({
      unifiedSkillIndex: idx,
      base: sanitizePoints((packed16 >> 10) & 0x3f, MAX_BASE_LEVEL),
      daevanion: sanitizePoints((packed16 >> 6) & 0x0f, MAX_DAEVANION_BONUS),
      gear: sanitizePoints(packed16 & 0x3f, 63),
    });
  }

  const arcanaMask = readByte();
  if (arcanaMask === null) return null;

  const arcanaEntries: DecodedRawBuildCode["arcanaEntries"] = [];
  for (let bit = 0; bit < ARCANA_SLOTS.length; bit++) {
    if ((arcanaMask & (1 << bit)) === 0) continue;
    const header = readByte();
    if (header === null) return null;
    const cardIndex = (header >> 4) & 0x0f;
    const optCount = Math.min(ARCANA_SKILL_OPTIONS_COUNT, header & 0x0f);
    const options: Array<{ unifiedSkillIndex: number; points: number }> = [];
    for (let j = 0; j < optCount; j++) {
      const optByte = readByte();
      if (optByte === null) return null;
      options.push({
        unifiedSkillIndex: (optByte >> 3) & 0x1f,
        points: sanitizePoints(optByte & 0x07, 4),
      });
    }
    arcanaEntries.push({
      slot: ARCANA_SLOTS[bit],
      cardIndex,
      options,
    });
  }

  return {
    classSlug,
    activeIndices,
    passiveIndices,
    customPoints,
    arcanaEntries,
  };
}

export function hydrateDecodedBuildCode(
  decoded: DecodedRawBuildCode,
  classData: ClassData,
  arcanaData: ArcanaData | null,
): BuildCodePayload {
  const allSkills = [...classData.skills.active, ...classData.skills.passive];

  const activeSlugs = Array.from(
    new Set(
      decoded.activeIndices
        .map((idx) => classData.skills.active[idx]?.slug)
        .filter((slug): slug is string => Boolean(slug)),
    ),
  ).slice(0, ACTIVE_MAX_SLOTS);

  const passiveSlugs = Array.from(
    new Set(
      decoded.passiveIndices
        .map((idx) => classData.skills.passive[idx]?.slug)
        .filter((slug): slug is string => Boolean(slug)),
    ),
  ).slice(0, PASSIVE_TARGET_SLOTS);

  const allocations: Record<string, SkillPointAllocation> = {};
  for (const pt of decoded.customPoints) {
    const skill = allSkills[pt.unifiedSkillIndex];
    if (!skill) continue;
    allocations[skill.slug] = {
      base: pt.base,
      daevanion: pt.daevanion,
      gear: pt.gear,
      arcana: 0,
    };
  }

  const arcanaLoadout = createDefaultArcanaLoadout();
  if (arcanaData) {
    for (const entry of decoded.arcanaEntries) {
      const uniqueCards = (arcanaData.cards_by_slot[entry.slot] ?? []).filter(
        (c) => c.grade === "Unique",
      );
      const card = uniqueCards[entry.cardIndex];
      if (!card) continue;

      const options = createEmptyArcanaOptions();
      entry.options.slice(0, ARCANA_SKILL_OPTIONS_COUNT).forEach((opt, i) => {
        const skill = allSkills[opt.unifiedSkillIndex];
        if (skill && opt.points > 0) {
          options[i] = {
            skillSlug: skill.slug,
            points: opt.points,
          };
        }
      });

      arcanaLoadout[entry.slot] = {
        slot: entry.slot,
        cardId: card.id,
        options,
      };
    }
  }

  return {
    classSlug: decoded.classSlug,
    activeSlugs,
    passiveSlugs,
    allocations,
    arcanaLoadout,
  };
}

import { describe, expect, it } from "vitest";
import type { ArcanaData, ClassData } from "../types/skills";
import {
  decodeRawBuildCode,
  encodeBuildCode,
  extractBuildCode,
  hydrateDecodedBuildCode,
} from "./buildCode";
import { createDefaultArcanaLoadout } from "./skillCalc";

const MOCK_CLASS: ClassData = {
  class: "cleric",
  class_name: "Cleric",
  source_url: "https://metabot.gg/en/aion-2/skills#cleric",
  counts: { active: 6, stigma: 0, passive: 4, total: 10 },
  skills: {
    active: Array.from({ length: 6 }, (_, i) => ({
      name: `Active ${i}`,
      slug: `act-${i}`,
      category: "active" as const,
      url: `https://metabot.gg/en/aion-2/skills/act-${i}`,
      unlock_level: 1,
      max_level: 40,
      cooldown: "10s",
      range: "20m",
      mp: "100",
      description: `Active desc ${i}`,
      specializations_count: 5,
      daevanion_nodes_count: 4,
      image: { id: null, url: null, local_path: null },
    })),
    stigma: [],
    passive: Array.from({ length: 4 }, (_, i) => ({
      name: `Passive ${i}`,
      slug: `pas-${i}`,
      category: "passive" as const,
      url: `https://metabot.gg/en/aion-2/skills/pas-${i}`,
      unlock_level: 1,
      max_level: 40,
      cooldown: null,
      range: null,
      mp: null,
      description: `Passive desc ${i}`,
      specializations_count: 5,
      daevanion_nodes_count: 4,
      image: { id: null, url: null, local_path: null },
    })),
  },
};

const MOCK_ARCANA: ArcanaData = {
  source: "https://metabot.gg/en/aion-2/arcana",
  slots: ["chalice", "parchment", "compass", "bell", "mirror", "scales"],
  total_cards: 2,
  cards_by_slot: {
    chalice: [
      {
        id: "chalice-vigor-unique",
        slot: "chalice",
        name: "Chalice of Vigor",
        grade: "Unique",
        item_level: 90,
        main_stats: null,
        set: "Primal Vigor",
        skill_options: 4,
        image: { id: null, url: null, local_path: null },
      },
    ],
    parchment: [],
    compass: [],
    bell: [
      {
        id: "bell-indom-unique",
        slot: "bell",
        name: "Bell of Indomitability",
        grade: "Unique",
        item_level: 90,
        main_stats: null,
        set: "Indomitable Dedication",
        skill_options: 4,
        image: { id: null, url: null, local_path: null },
      },
    ],
    mirror: [],
    scales: [],
  },
  skill_pools_by_class: {},
};

describe("TFT-style Hex build code", () => {
  it("encodes and decodes full build with skills, custom points, and Arcana cards", () => {
    const loadout = createDefaultArcanaLoadout();
    loadout.chalice.cardId = "chalice-vigor-unique";
    loadout.chalice.options[0] = { skillSlug: "act-2", points: 4 };
    loadout.chalice.options[1] = { skillSlug: "pas-1", points: 3 };
    loadout.bell.cardId = "bell-indom-unique";
    loadout.bell.options[0] = { skillSlug: "act-0", points: 2 };

    const code = encodeBuildCode(
      {
        classSlug: "cleric",
        activeSlugs: ["act-0", "act-1", "act-2", "act-3", "act-4", "act-5"],
        passiveSlugs: ["pas-0", "pas-1", "pas-2", "pas-3"],
        allocations: {
          "act-0": { base: 10, daevanion: 4, gear: 8, arcana: 0 },
          "pas-1": { base: 12, daevanion: 3, gear: 5, arcana: 0 },
        },
        arcanaLoadout: loadout,
      },
      MOCK_CLASS,
      MOCK_ARCANA,
    );

    expect(code).toMatch(/^[0-9A-F]+AION2$/);
    expect(code.length).toBeLessThan(64);

    const raw = decodeRawBuildCode(code);
    expect(raw).not.toBeNull();
    const restored = hydrateDecodedBuildCode(raw!, MOCK_CLASS, MOCK_ARCANA);

    expect(restored.classSlug).toBe("cleric");
    expect(restored.activeSlugs).toEqual(["act-0", "act-1", "act-2", "act-3", "act-4", "act-5"]);
    expect(restored.passiveSlugs).toEqual(["pas-0", "pas-1", "pas-2", "pas-3"]);
    expect(restored.allocations["act-0"]).toEqual({ base: 10, daevanion: 4, gear: 8, arcana: 0 });
    expect(restored.allocations["pas-1"]).toEqual({ base: 12, daevanion: 3, gear: 5, arcana: 0 });
    expect(restored.arcanaLoadout.chalice.cardId).toBe("chalice-vigor-unique");
    expect(restored.arcanaLoadout.chalice.options[0]).toEqual({ skillSlug: "act-2", points: 4 });
    expect(restored.arcanaLoadout.chalice.options[1]).toEqual({ skillSlug: "pas-1", points: 3 });
    expect(restored.arcanaLoadout.bell.options[0]).toEqual({ skillSlug: "act-0", points: 2 });
  });

  it("extracts code from full share URL or raw string and rejects invalid codes", () => {
    const code = encodeBuildCode(
      {
        classSlug: "cleric",
        activeSlugs: ["act-0", "act-1", "act-2", "act-3"],
        passiveSlugs: ["pas-0", "pas-1", "pas-2", "pas-3"],
        allocations: {},
        arcanaLoadout: createDefaultArcanaLoadout(),
      },
      MOCK_CLASS,
      MOCK_ARCANA,
    );

    expect(extractBuildCode(`https://srymcfear.github.io/Aion2-AcanaBuild/#b=${code}`)).toBe(code);
    expect(extractBuildCode(`  ${code.toLowerCase()}  `)).toBe(code);
    expect(decodeRawBuildCode("INVALID-CODE")).toBeNull();
    expect(decodeRawBuildCode("990044012301230000AION2")).toBeNull();
  });
});

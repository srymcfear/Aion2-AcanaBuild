import { describe, expect, it } from "vitest";
import {
  ARCANA_SLOTS,
  calculateSkillLevel,
  computeArcanaSkillBonuses,
  createDefaultAllocation,
  createDefaultArcanaLoadout,
  decodeBuildFromHash,
  encodeBuildToHash,
  validateBuildSelection,
} from "./skillCalc";

describe("calculateSkillLevel", () => {
  it("computes default level as 10 base + 4 daevanion = 14", () => {
    const result = calculateSkillLevel(createDefaultAllocation());
    expect(result.base).toBe(10);
    expect(result.daevanion).toBe(4);
    expect(result.gear).toBe(0);
    expect(result.arcana).toBe(0);
    expect(result.rawTotal).toBe(14);
    expect(result.effectiveLevel).toBe(14);
    expect(result.isMaxed).toBe(false);
    expect(result.overcap).toBe(0);
  });

  it("adds gear and arcana bonuses accurately", () => {
    const result = calculateSkillLevel({
      base: 10,
      daevanion: 4,
      gear: 6,
      arcana: 5,
    });
    expect(result.rawTotal).toBe(25);
    expect(result.effectiveLevel).toBe(25);
    expect(result.isMaxed).toBe(false);
  });

  it("caps effective level at maxLevel (40) and tracks overcap", () => {
    const result = calculateSkillLevel(
      { base: 10, daevanion: 4, gear: 18, arcana: 12 },
      40,
    );
    expect(result.rawTotal).toBe(44);
    expect(result.effectiveLevel).toBe(40);
    expect(result.isMaxed).toBe(true);
    expect(result.overcap).toBe(4);
  });

  it("sanitizes negative or NaN values to 0", () => {
    const result = calculateSkillLevel({
      base: 10,
      daevanion: -3,
      gear: Number.NaN,
      arcana: 2.9,
    });
    expect(result.daevanion).toBe(0);
    expect(result.gear).toBe(0);
    expect(result.arcana).toBe(2);
    expect(result.effectiveLevel).toBe(12);
  });
});

describe("ARCANA_SLOTS & computeArcanaSkillBonuses", () => {
  it("keeps exact display order Chalice -> Parchment -> Compass -> Bell -> Mirror -> Scales", () => {
    expect(ARCANA_SLOTS).toEqual([
      "chalice",
      "parchment",
      "compass",
      "bell",
      "mirror",
      "scales",
    ]);
  });

  it("sums skill bonuses across 4 skill slots per card across 6 Arcana slots", () => {
    const loadout = createDefaultArcanaLoadout();
    loadout.bell.cardId = "bell-bell-of-indomitability-unique";
    loadout.bell.options[0] = { skillSlug: "survival-stance", points: 4 };
    loadout.bell.options[1] = { skillSlug: "blood-absorption", points: 2 };

    loadout.chalice.cardId = "chalice-chalice-of-vigor-unique";
    loadout.chalice.options[0] = { skillSlug: "survival-stance", points: 3 };
    loadout.chalice.options[3] = { skillSlug: "keen-strike", points: 4 };

    const bonuses = computeArcanaSkillBonuses(loadout);
    expect(bonuses["survival-stance"]).toBe(7);
    expect(bonuses["blood-absorption"]).toBe(2);
    expect(bonuses["keen-strike"]).toBe(4);
  });
});

describe("validateBuildSelection", () => {
  it("requires 4-6 active and 4 passive skills", () => {
    expect(validateBuildSelection(3, 4).isComplete).toBe(false);
    expect(validateBuildSelection(4, 3).isComplete).toBe(false);
    expect(validateBuildSelection(4, 4).isComplete).toBe(true);
    expect(validateBuildSelection(5, 4).isComplete).toBe(true);
    expect(validateBuildSelection(6, 4).isComplete).toBe(true);
    expect(validateBuildSelection(7, 4).isComplete).toBe(false);
  });
});

describe("URL hash serialization & security validation", () => {
  it("roundtrips build state including 4-option arcana loadout cleanly", () => {
    const loadout = createDefaultArcanaLoadout();
    loadout.bell.cardId = "bell-bell-of-indomitability-unique";
    loadout.bell.options[0] = { skillSlug: "earths-retribution", points: 4 };
    loadout.bell.options[2] = { skillSlug: "judgment-thunder", points: 2 };

    const hash = encodeBuildToHash({
      classSlug: "cleric",
      activeSlugs: ["earths-retribution", "judgment-thunder", "debilitating-mark", "divine-aura"],
      passiveSlugs: ["blessings-of-the-earth", "focused-will", "sacred-might", "vital-protection"],
      allocations: {
        "earths-retribution": { base: 10, daevanion: 4, gear: 5, arcana: 0 },
      },
      arcanaLoadout: loadout,
    });
    const decoded = decodeBuildFromHash(hash);
    expect(decoded?.classSlug).toBe("cleric");
    expect(decoded?.activeSlugs).toHaveLength(4);
    expect(decoded?.passiveSlugs).toHaveLength(4);
    expect(decoded?.allocations?.["earths-retribution"]).toEqual({
      base: 10,
      daevanion: 4,
      gear: 5,
      arcana: 0,
    });
    expect(decoded?.arcanaLoadout?.bell).toEqual(loadout.bell);
  });

  it("rejects invalid class slugs and caps duplicate/overflowing skill slugs", () => {
    const decoded = decodeBuildFromHash(
      "#c=../../etc/passwd&a=s1,s1,s2,s3,s4,s5,s6,s7,s8&p=p1,p2,p2,p3,p4,p5&pts=bad-entry;s1:999.-5.abc&arc=invalid:foo:bar@99",
    );
    expect(decoded?.classSlug).toBeUndefined();
    expect(decoded?.activeSlugs).toEqual(["s1", "s2", "s3", "s4", "s5", "s6"]);
    expect(decoded?.passiveSlugs).toEqual(["p1", "p2", "p3", "p4"]);
    expect(decoded?.allocations?.s1).toEqual({
      base: 40,
      daevanion: 0,
      gear: 0,
      arcana: 0,
    });
  });
});

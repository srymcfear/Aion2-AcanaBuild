import { describe, expect, it } from "vitest";
import {
  calculateSkillLevel,
  createDefaultAllocation,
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

describe("validateBuildSelection", () => {
  it("requires 4-5 active and 4 passive skills", () => {
    expect(validateBuildSelection(3, 4).isComplete).toBe(false);
    expect(validateBuildSelection(4, 3).isComplete).toBe(false);
    expect(validateBuildSelection(4, 4).isComplete).toBe(true);
    expect(validateBuildSelection(5, 4).isComplete).toBe(true);
    expect(validateBuildSelection(6, 4).isComplete).toBe(false);
  });
});

describe("URL hash serialization", () => {
  it("roundtrips build state cleanly", () => {
    const hash = encodeBuildToHash({
      classSlug: "cleric",
      activeSlugs: ["earths-retribution", "judgment-thunder", "debilitating-mark", "divine-aura"],
      passiveSlugs: ["blessings-of-the-earth", "focused-will", "sacred-might", "vital-protection"],
      allocations: {
        "earths-retribution": { base: 10, daevanion: 4, gear: 5, arcana: 3 },
      },
    });
    const decoded = decodeBuildFromHash(hash);
    expect(decoded?.classSlug).toBe("cleric");
    expect(decoded?.activeSlugs).toHaveLength(4);
    expect(decoded?.passiveSlugs).toHaveLength(4);
    expect(decoded?.allocations?.["earths-retribution"]).toEqual({
      base: 10,
      daevanion: 4,
      gear: 5,
      arcana: 3,
    });
  });
});

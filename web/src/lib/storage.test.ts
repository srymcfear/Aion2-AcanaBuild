import { beforeEach, describe, expect, it } from "vitest";
import { createDefaultArcanaLoadout } from "./skillCalc";
import {
  clearClassBuild,
  loadClassBuild,
  loadCompactMode,
  loadLastClass,
  saveClassBuild,
  saveCompactMode,
  saveLastClass,
} from "./storage";

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.has(key) ? store.get(key)! : null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(key);
    },
    setItem(key: string, value: string) {
      store.set(key, value);
    },
  };
}

describe("localStorage persistence", () => {
  beforeEach(() => {
    Object.defineProperty(globalThis, "window", {
      value: { localStorage: createMemoryStorage() },
      configurable: true,
    });
  });

  it("saves and restores builds independently per class", () => {
    const clericArcana = createDefaultArcanaLoadout();
    clericArcana.chalice.cardId = "chalice-chalice-of-vigor-unique";
    clericArcana.chalice.options[0] = { skillSlug: "c-act-1", points: 4 };

    saveClassBuild("cleric", {
      activeSlugs: ["c-act-1", "c-act-2", "c-act-3", "c-act-4", "c-act-5"],
      passiveSlugs: ["c-pas-1", "c-pas-2", "c-pas-3", "c-pas-4"],
      allocations: { "c-act-1": { base: 10, daevanion: 4, gear: 6, arcana: 0 } },
      arcanaLoadout: clericArcana,
    });

    saveClassBuild("assassin", {
      activeSlugs: ["a-act-1", "a-act-2", "a-act-3", "a-act-4"],
      passiveSlugs: ["a-pas-1", "a-pas-2", "a-pas-3", "a-pas-4"],
      allocations: {},
      arcanaLoadout: createDefaultArcanaLoadout(),
    });

    const restoredCleric = loadClassBuild(
      "cleric",
      new Set(["c-act-1", "c-act-2", "c-act-3", "c-act-4", "c-act-5"]),
      new Set(["c-pas-1", "c-pas-2", "c-pas-3", "c-pas-4"]),
    );
    expect(restoredCleric?.activeSlugs).toHaveLength(5);
    expect(restoredCleric?.allocations["c-act-1"].gear).toBe(6);
    expect(restoredCleric?.arcanaLoadout.chalice.options[0]).toEqual({
      skillSlug: "c-act-1",
      points: 4,
    });

    clearClassBuild("assassin");
    expect(
      loadClassBuild("assassin", new Set(["a-act-1"]), new Set(["a-pas-1"])),
    ).toBeNull();
    expect(
      loadClassBuild("cleric", new Set(["c-act-1"]), new Set(["c-pas-1"])),
    ).not.toBeNull();
  });

  it("persists last class and compact mode safely", () => {
    saveLastClass("sorcerer");
    saveCompactMode(true);
    expect(loadLastClass()).toBe("sorcerer");
    expect(loadCompactMode()).toBe(true);

    saveLastClass("../../bad");
    expect(loadLastClass()).toBe("sorcerer");
  });

  it("handles corrupted localStorage JSON gracefully", () => {
    window.localStorage.setItem("acanabuild-builds-v1", "{bad-json");
    expect(
      loadClassBuild("gladiator", new Set(["g-1"]), new Set(["gp-1"])),
    ).toBeNull();
  });
});

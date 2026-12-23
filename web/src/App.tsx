import { Languages, Moon, Plus, Sun } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { ArcanaPanel } from "./components/ArcanaPanel";
import { BuildCodeModal } from "./components/BuildCodeModal";
import { BuildSummaryBar } from "./components/BuildSummaryBar";
import { ClassSelector } from "./components/ClassSelector";
import { SkillBuildCard } from "./components/SkillBuildCard";
import { SkillPicker } from "./components/SkillPicker";
import { assetUrl } from "./lib/assetUrl";
import {
  decodeRawBuildCode,
  encodeBuildCode,
  hydrateDecodedBuildCode,
  type DecodedRawBuildCode,
} from "./lib/buildCode";
import {
  ACTIVE_MAX_SLOTS,
  computeArcanaSkillBonuses,
  createDefaultAllocation,
  createDefaultArcanaLoadout,
  decodeBuildFromHash,
  PASSIVE_TARGET_SLOTS,
  VALID_CLASS_SLUGS,
} from "./lib/skillCalc";
import {
  clearClassBuild,
  loadClassBuild,
  loadCompactMode,
  loadLang,
  loadLastClass,
  loadTheme,
  saveClassBuild,
  saveCompactMode,
  saveLang,
  saveLastClass,
  saveTheme,
} from "./lib/storage";
import type {
  ArcanaData,
  ArcanaSlot,
  ClassData,
  ClassesIndex,
  EquippedArcanaSlot,
  Skill,
  SkillPointAllocation,
} from "./types/skills";

function copyTextToClipboard(text: string): void {
  if (navigator.clipboard?.writeText) {
    navigator.clipboard.writeText(text).catch(() => fallbackCopy(text));
    return;
  }
  fallbackCopy(text);
}

function fallbackCopy(text: string): void {
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.select();
    document.execCommand("copy");
    document.body.removeChild(textarea);
  } catch {
    // Ignore clipboard copy failures
  }
}

export function App() {
  const [classesIndex, setClassesIndex] = useState<ClassesIndex | null>(null);
  const [arcanaData, setArcanaData] = useState<ArcanaData | null>(null);
  const [viDescriptions, setViDescriptions] = useState<Record<string, string>>({});
  const [selectedClass, setSelectedClass] = useState<string>(() => {
    const hexCode = decodeRawBuildCode(window.location.hash);
    if (hexCode?.classSlug && VALID_CLASS_SLUGS.has(hexCode.classSlug)) {
      return hexCode.classSlug;
    }
    const legacy = decodeBuildFromHash(window.location.hash);
    if (legacy?.classSlug && VALID_CLASS_SLUGS.has(legacy.classSlug)) {
      return legacy.classSlug;
    }
    return loadLastClass() ?? "gladiator";
  });
  const [classData, setClassData] = useState<ClassData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [theme, setTheme] = useState<"dark" | "light">(() => loadTheme());
  const [lang, setLang] = useState<"vi" | "en">(() => loadLang());
  const [compactMode, setCompactMode] = useState<boolean>(() => loadCompactMode());

  const [activeSlugs, setActiveSlugs] = useState<string[]>([]);
  const [passiveSlugs, setPassiveSlugs] = useState<string[]>([]);
  const [allocations, setAllocations] = useState<Record<string, SkillPointAllocation>>({});
  const [arcanaLoadout, setArcanaLoadout] = useState<Record<ArcanaSlot, EquippedArcanaSlot>>(
    () => createDefaultArcanaLoadout(),
  );
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<"active" | "passive">("active");
  const [codeModalOpen, setCodeModalOpen] = useState(false);
  const [mobileTab, setMobileTab] = useState<"active" | "arcana" | "passive">("arcana");

  const hydratedFromHashRef = useRef(false);
  const pendingImportRef = useRef<DecodedRawBuildCode | null>(null);
  const pendingHexArcanaRef = useRef<DecodedRawBuildCode | null>(null);
  const readyClassRef = useRef<string | null>(null);
  const shouldPersistRef = useRef(false);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    saveTheme(theme);
  }, [theme]);

  useEffect(() => {
    saveLang(lang);
  }, [lang]);

  useEffect(() => {
    saveCompactMode(compactMode);
  }, [compactMode]);

  useEffect(() => {
    Promise.all([
      fetch(assetUrl("data/classes.json")).then((res) => {
        if (!res.ok) throw new Error("Không tải được danh sách class");
        return res.json() as Promise<ClassesIndex>;
      }),
      fetch(assetUrl("data/arcana.json")).then((res) => {
        if (!res.ok) throw new Error("Không tải được dữ liệu Arcana");
        return res.json() as Promise<ArcanaData>;
      }),
      fetch(assetUrl("data/skill_descriptions_vi.json"))
        .then((res) => (res.ok ? (res.json() as Promise<Record<string, string>>) : {}))
        .catch(() => ({})),
    ])
      .then(([clsIdx, arcData, viMap]) => {
        setClassesIndex(clsIdx);
        setArcanaData(arcData);
        setViDescriptions(viMap);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Lỗi tải dữ liệu");
      });
  }, []);

  useEffect(() => {
    if (!arcanaData || !classData || !pendingHexArcanaRef.current) return;
    if (pendingHexArcanaRef.current.classSlug !== classData.class) return;

    const hydrated = hydrateDecodedBuildCode(
      pendingHexArcanaRef.current,
      classData,
      arcanaData,
    );
    pendingHexArcanaRef.current = null;
    setArcanaLoadout(hydrated.arcanaLoadout);
  }, [arcanaData, classData]);

  useEffect(() => {
    let cancelled = false;
    readyClassRef.current = null;
    shouldPersistRef.current = false;
    setLoading(true);
    setError(null);

    const safeClass = VALID_CLASS_SLUGS.has(selectedClass) ? selectedClass : "gladiator";
    saveLastClass(safeClass);

    fetch(assetUrl(`data/${safeClass}.json`))
      .then((res) => {
        if (!res.ok) throw new Error(`Không tải được dữ liệu ${safeClass}`);
        return res.json() as Promise<ClassData>;
      })
      .then((data) => {
        if (cancelled) return;
        setClassData(data);

        const validActiveSet = new Set(data.skills.active.map((s) => s.slug));
        const validPassiveSet = new Set(data.skills.passive.map((s) => s.slug));

        if (pendingImportRef.current && pendingImportRef.current.classSlug === safeClass) {
          const imported = pendingImportRef.current;
          pendingImportRef.current = null;
          const hydrated = hydrateDecodedBuildCode(imported, data, arcanaData);
          if (!arcanaData && imported.arcanaEntries.length > 0) {
            pendingHexArcanaRef.current = imported;
          }
          setActiveSlugs(hydrated.activeSlugs);
          setPassiveSlugs(hydrated.passiveSlugs);
          setAllocations(hydrated.allocations);
          setArcanaLoadout(hydrated.arcanaLoadout);
          shouldPersistRef.current = true;
          readyClassRef.current = safeClass;
          setLoading(false);
          return;
        }

        const firstLoad = !hydratedFromHashRef.current;
        hydratedFromHashRef.current = true;

        const hexDecoded = firstLoad ? decodeRawBuildCode(window.location.hash) : null;
        if (hexDecoded && hexDecoded.classSlug === safeClass) {
          const hydrated = hydrateDecodedBuildCode(hexDecoded, data, arcanaData);
          if (!arcanaData && hexDecoded.arcanaEntries.length > 0) {
            pendingHexArcanaRef.current = hexDecoded;
          }
          setActiveSlugs(hydrated.activeSlugs);
          setPassiveSlugs(hydrated.passiveSlugs);
          setAllocations(hydrated.allocations);
          setArcanaLoadout(hydrated.arcanaLoadout);
          shouldPersistRef.current = false;
          readyClassRef.current = safeClass;
          setLoading(false);
          return;
        }

        const legacyDecoded = firstLoad ? decodeBuildFromHash(window.location.hash) : null;
        const restoredActive = (legacyDecoded?.activeSlugs ?? []).filter((slug) =>
          validActiveSet.has(slug),
        );
        const restoredPassive = (legacyDecoded?.passiveSlugs ?? []).filter((slug) =>
          validPassiveSet.has(slug),
        );

        if (
          legacyDecoded &&
          legacyDecoded.classSlug === safeClass &&
          (restoredActive.length > 0 || restoredPassive.length > 0)
        ) {
          setActiveSlugs(restoredActive);
          setPassiveSlugs(restoredPassive);
          setAllocations(legacyDecoded.allocations ?? {});
          setArcanaLoadout(legacyDecoded.arcanaLoadout ?? createDefaultArcanaLoadout());
          shouldPersistRef.current = false;
        } else {
          const stored = loadClassBuild(safeClass, validActiveSet, validPassiveSet);
          if (stored) {
            setActiveSlugs(stored.activeSlugs);
            setPassiveSlugs(stored.passiveSlugs);
            setAllocations(stored.allocations);
            setArcanaLoadout(stored.arcanaLoadout);
          } else {
            setActiveSlugs(data.skills.active.slice(0, 4).map((s) => s.slug));
            setPassiveSlugs(data.skills.passive.slice(0, 4).map((s) => s.slug));
            setAllocations({});
            setArcanaLoadout(createDefaultArcanaLoadout());
          }
          shouldPersistRef.current = true;
        }

        readyClassRef.current = safeClass;
        setLoading(false);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Lỗi tải dữ liệu class");
        setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedClass]);

  const currentBuildCode = useMemo(() => {
    if (!classData || classData.class !== selectedClass) return "";
    return encodeBuildCode(
      {
        classSlug: selectedClass,
        activeSlugs,
        passiveSlugs,
        allocations,
        arcanaLoadout,
      },
      classData,
      arcanaData,
    );
  }, [selectedClass, activeSlugs, passiveSlugs, allocations, arcanaLoadout, classData, arcanaData]);

  useEffect(() => {
    if (!classData || readyClassRef.current !== selectedClass || !currentBuildCode) return;

    window.history.replaceState(null, "", `#b=${currentBuildCode}`);

    if (shouldPersistRef.current) {
      saveClassBuild(selectedClass, {
        activeSlugs,
        passiveSlugs,
        allocations,
        arcanaLoadout,
      });
    }
  }, [
    selectedClass,
    activeSlugs,
    passiveSlugs,
    allocations,
    arcanaLoadout,
    classData,
    currentBuildCode,
  ]);

  const activeSkillsMap = useMemo(() => {
    const map = new Map<string, Skill>();
    classData?.skills.active.forEach((s) => map.set(s.slug, s));
    return map;
  }, [classData]);

  const passiveSkillsMap = useMemo(() => {
    const map = new Map<string, Skill>();
    classData?.skills.passive.forEach((s) => map.set(s.slug, s));
    return map;
  }, [classData]);

  const allClassSkills = useMemo(() => {
    if (!classData) return [];
    return [...classData.skills.active, ...classData.skills.passive];
  }, [classData]);

  const selectedActiveSkills = useMemo(
    () =>
      activeSlugs
        .map((slug) => activeSkillsMap.get(slug))
        .filter((s): s is Skill => Boolean(s)),
    [activeSlugs, activeSkillsMap],
  );

  const selectedPassiveSkills = useMemo(
    () =>
      passiveSlugs
        .map((slug) => passiveSkillsMap.get(slug))
        .filter((s): s is Skill => Boolean(s)),
    [passiveSlugs, passiveSkillsMap],
  );

  const arcanaBonuses = useMemo(
    () => computeArcanaSkillBonuses(arcanaLoadout),
    [arcanaLoadout],
  );

  const toggleActive = (slug: string) => {
    shouldPersistRef.current = true;
    setActiveSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= ACTIVE_MAX_SLOTS) return prev;
      return [...prev, slug];
    });
  };

  const togglePassive = (slug: string) => {
    shouldPersistRef.current = true;
    setPassiveSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= PASSIVE_TARGET_SLOTS) return prev;
      return [...prev, slug];
    });
  };

  const handleAllocationChange = (slug: string, next: SkillPointAllocation) => {
    shouldPersistRef.current = true;
    setAllocations((prev) => ({
      ...prev,
      [slug]: next,
    }));
  };

  const handleArcanaSlotChange = (slot: ArcanaSlot, next: EquippedArcanaSlot) => {
    shouldPersistRef.current = true;
    setArcanaLoadout((prev) => ({
      ...prev,
      [slot]: next,
    }));
  };

  const handleReset = () => {
    shouldPersistRef.current = false;
    clearClassBuild(selectedClass);
    setAllocations({});
    setArcanaLoadout(createDefaultArcanaLoadout());
    if (classData) {
      setActiveSlugs(classData.skills.active.slice(0, 4).map((s) => s.slug));
      setPassiveSlugs(classData.skills.passive.slice(0, 4).map((s) => s.slug));
    }
  };

  const handleCopyCode = () => {
    if (currentBuildCode) {
      copyTextToClipboard(currentBuildCode);
    }
  };

  const handleCopyLink = () => {
    copyTextToClipboard(window.location.href);
  };

  const handleImportCode = (rawInput: string): boolean => {
    const decoded = decodeRawBuildCode(rawInput);
    if (!decoded) return false;

    if (decoded.classSlug === selectedClass && classData) {
      const hydrated = hydrateDecodedBuildCode(decoded, classData, arcanaData);
      shouldPersistRef.current = true;
      setActiveSlugs(hydrated.activeSlugs);
      setPassiveSlugs(hydrated.passiveSlugs);
      setAllocations(hydrated.allocations);
      setArcanaLoadout(hydrated.arcanaLoadout);
      return true;
    }

    pendingImportRef.current = decoded;
    setSelectedClass(decoded.classSlug);
    return true;
  };

  const openPicker = (tab: "active" | "passive") => {
    setPickerTab(tab);
    setPickerOpen(true);
  };

  const getDescription = (skill: Skill): string | null => {
    if (lang === "vi") {
      return viDescriptions[skill.slug] ?? skill.description;
    }
    return skill.description;
  };

  return (
    <div className="retro-canvas flex min-h-screen flex-col text-[var(--retro-text)]">
      {classData && (
        <BuildSummaryBar
          className={classData.class_name}
          activeSkills={selectedActiveSkills}
          passiveSkills={selectedPassiveSkills}
          allocations={allocations}
          arcanaBonuses={arcanaBonuses}
          compactMode={compactMode}
          onToggleCompact={() => setCompactMode((prev) => !prev)}
          onReset={handleReset}
          onCopyCode={handleCopyCode}
          onOpenCodeModal={() => setCodeModalOpen(true)}
        />
      )}

      <main className="w-full flex-1 px-3 py-4 pb-32 sm:px-4 xl:pb-20">
        {error && (
          <div className="retro-window mb-4 bg-[#E87A35] p-3 text-sm font-bold text-[#16132B]">
            {error}
          </div>
        )}

        {loading && !classData ? (
          <div className="grid gap-4 xl:grid-cols-[140px_minmax(220px,1fr)_minmax(520px,2.1fr)_minmax(220px,1fr)]">
            <div className="retro-window h-96 animate-pulse" />
            <div className="retro-window h-96 animate-pulse" />
            <div className="retro-window h-96 animate-pulse" />
            <div className="retro-window h-96 animate-pulse" />
          </div>
        ) : (
          classData && (
            <>
              <div
                role="tablist"
                aria-label="Chuyển khu vực hiển thị"
                className="mb-3 grid grid-cols-3 gap-2 xl:hidden"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileTab === "active"}
                  onClick={() => setMobileTab("active")}
                  className={`retro-btn-sm font-retro py-2 text-xs font-bold uppercase ${
                    mobileTab === "active"
                      ? "bg-[#4D3D8A] text-[#FAF3E0]"
                      : "bg-[var(--retro-surface)] text-[var(--retro-text)]"
                  }`}
                >
                  Active ({selectedActiveSkills.length}/{ACTIVE_MAX_SLOTS})
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileTab === "arcana"}
                  onClick={() => setMobileTab("arcana")}
                  className={`retro-btn-sm font-retro py-2 text-xs font-bold uppercase ${
                    mobileTab === "arcana"
                      ? "bg-[#E87A35] text-[#16132B]"
                      : "bg-[var(--retro-surface)] text-[var(--retro-text)]"
                  }`}
                >
                  Arcana ({Object.values(arcanaLoadout).filter((x) => x.cardId).length}/6)
                </button>
                <button
                  type="button"
                  role="tab"
                  aria-selected={mobileTab === "passive"}
                  onClick={() => setMobileTab("passive")}
                  className={`retro-btn-sm font-retro py-2 text-xs font-bold uppercase ${
                    mobileTab === "passive"
                      ? "bg-[#1D9A95] text-[#FAF3E0]"
                      : "bg-[var(--retro-surface)] text-[var(--retro-text)]"
                  }`}
                >
                  Passive ({selectedPassiveSkills.length}/{PASSIVE_TARGET_SLOTS})
                </button>
              </div>

              <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[140px_minmax(220px,1fr)_minmax(520px,2.1fr)_minmax(220px,1fr)]">
                {classesIndex ? (
                  <ClassSelector
                    classes={classesIndex.classes}
                    selectedClass={selectedClass}
                    onSelectClass={(slug) => setSelectedClass(slug)}
                  />
                ) : (
                  <div className="retro-window hidden h-80 animate-pulse xl:block" />
                )}

                <section
                  aria-labelledby="active-skills-heading"
                  className={`min-w-0 ${mobileTab === "active" ? "block" : "hidden xl:block"}`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2
                        id="active-skills-heading"
                        className="font-retro text-base font-bold uppercase tracking-wide text-[var(--retro-text)]"
                      >
                        Active
                      </h2>
                      <span className="font-pixel border-2 border-[var(--retro-ink)] bg-[#4D3D8A] px-2 py-0.5 text-[10px] text-[#FAF3E0] shadow-[2px_2px_0_var(--retro-ink)]">
                        {selectedActiveSkills.length}/{ACTIVE_MAX_SLOTS}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openPicker("active")}
                      className="retro-btn-sm font-retro inline-flex items-center gap-1 bg-[#4D3D8A] px-2.5 py-1 text-[11px] font-bold uppercase text-[#FAF3E0]"
                    >
                      <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                      Chọn
                    </button>
                  </div>

                  {selectedActiveSkills.length === 0 ? (
                    <div className="retro-window p-6 text-center text-xs text-[var(--retro-text-muted)]">
                      Bấm &ldquo;Chọn&rdquo; để thêm kỹ năng Active.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
                      {selectedActiveSkills.map((skill) => (
                        <SkillBuildCard
                          key={skill.slug}
                          skill={skill}
                          descriptionText={getDescription(skill)}
                          allocation={allocations[skill.slug] ?? createDefaultAllocation()}
                          arcanaBonus={arcanaBonuses[skill.slug] ?? 0}
                          compact={compactMode}
                          onChangeAllocation={handleAllocationChange}
                          onRemove={toggleActive}
                        />
                      ))}
                    </div>
                  )}
                </section>

                <div
                  className={`min-w-0 xl:sticky xl:top-[76px] xl:max-h-[calc(100dvh-86px)] xl:overflow-y-auto xl:pr-1 xl:pb-2 ${
                    mobileTab === "arcana" ? "block" : "hidden xl:block"
                  }`}
                >
                  {arcanaData && (
                    <ArcanaPanel
                      arcanaData={arcanaData}
                      classSlug={selectedClass}
                      classSkills={allClassSkills}
                      loadout={arcanaLoadout}
                      onChangeSlot={handleArcanaSlotChange}
                    />
                  )}
                </div>

                <section
                  aria-labelledby="passive-skills-heading"
                  className={`min-w-0 ${mobileTab === "passive" ? "block" : "hidden xl:block"}`}
                >
                  <div className="mb-3 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <h2
                        id="passive-skills-heading"
                        className="font-retro text-base font-bold uppercase tracking-wide text-[var(--retro-text)]"
                      >
                        Passive
                      </h2>
                      <span className="font-pixel border-2 border-[var(--retro-ink)] bg-[#1D9A95] px-2 py-0.5 text-[10px] text-[#FAF3E0] shadow-[2px_2px_0_var(--retro-ink)]">
                        {selectedPassiveSkills.length}/{PASSIVE_TARGET_SLOTS}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => openPicker("passive")}
                      className="retro-btn-sm font-retro inline-flex items-center gap-1 bg-[#1D9A95] px-2.5 py-1 text-[11px] font-bold uppercase text-[#FAF3E0]"
                    >
                      <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                      Chọn
                    </button>
                  </div>

                  {selectedPassiveSkills.length === 0 ? (
                    <div className="retro-window p-6 text-center text-xs text-[var(--retro-text-muted)]">
                      Bấm &ldquo;Chọn&rdquo; để thêm kỹ năng Passive.
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 xl:grid-cols-1">
                      {selectedPassiveSkills.map((skill) => (
                        <SkillBuildCard
                          key={skill.slug}
                          skill={skill}
                          descriptionText={getDescription(skill)}
                          allocation={allocations[skill.slug] ?? createDefaultAllocation()}
                          arcanaBonus={arcanaBonuses[skill.slug] ?? 0}
                          compact={compactMode}
                          onChangeAllocation={handleAllocationChange}
                          onRemove={togglePassive}
                        />
                      ))}
                    </div>
                  )}
                </section>
              </div>

              <SkillPicker
                open={pickerOpen}
                initialTab={pickerTab}
                classNameLabel={classData.class_name}
                activeSkills={classData.skills.active}
                passiveSkills={classData.skills.passive}
                selectedActiveSlugs={activeSlugs}
                selectedPassiveSlugs={passiveSlugs}
                lang={lang}
                viDescriptions={viDescriptions}
                onToggleActive={toggleActive}
                onTogglePassive={togglePassive}
                onClose={() => setPickerOpen(false)}
              />

              <BuildCodeModal
                open={codeModalOpen}
                currentCode={currentBuildCode}
                onCopyCode={handleCopyCode}
                onCopyLink={handleCopyLink}
                onImportCode={handleImportCode}
                onClose={() => setCodeModalOpen(false)}
              />
            </>
          )
        )}
      </main>

      <div
        role="region"
        aria-label="Cài đặt hiển thị nhanh"
        className="retro-window fixed right-3 bottom-[68px] z-50 flex items-center gap-1.5 p-1.5 xl:right-4 xl:bottom-4"
      >
        <button
          type="button"
          onClick={() => setLang((prev) => (prev === "vi" ? "en" : "vi"))}
          className="retro-btn-sm inline-flex items-center gap-1.5 bg-[#4D3D8A] px-2.5 py-1.5 text-xs font-bold text-[#FAF3E0] hover:bg-[#5c4ba1]"
          title="Đổi ngôn ngữ mô tả kỹ năng (VI / EN)"
        >
          <Languages className="h-3.5 w-3.5 text-[#38C6B8]" />
          <span className="font-pixel text-[10px]">{lang.toUpperCase()}</span>
        </button>

        <button
          type="button"
          onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
          className="retro-btn-sm inline-flex items-center gap-1.5 bg-[#131129] px-2.5 py-1.5 text-xs font-bold text-[#FAF3E0] hover:bg-[#221D4A]"
          title="Chuyển nền Sáng / Tối"
        >
          {theme === "dark" ? (
            <>
              <Moon className="h-3.5 w-3.5 text-[#E87A35]" />
              <span>Tối</span>
            </>
          ) : (
            <>
              <Sun className="h-3.5 w-3.5 text-[#E87A35]" />
              <span>Sáng</span>
            </>
          )}
        </button>
      </div>
    </div>
  );
}

export default App;

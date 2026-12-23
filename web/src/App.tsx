import { Languages, Moon, Plus, Sun } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ArcanaPanel } from "./components/ArcanaPanel";
import { BuildSummaryBar } from "./components/BuildSummaryBar";
import { ClassSelector } from "./components/ClassSelector";
import { SkillBuildCard } from "./components/SkillBuildCard";
import { SkillPicker } from "./components/SkillPicker";
import { assetUrl } from "./lib/assetUrl";
import {
  ACTIVE_MAX_SLOTS,
  computeArcanaSkillBonuses,
  createDefaultAllocation,
  createDefaultArcanaLoadout,
  decodeBuildFromHash,
  encodeBuildToHash,
  PASSIVE_TARGET_SLOTS,
} from "./lib/skillCalc";
import type {
  ArcanaData,
  ArcanaSlot,
  ClassData,
  ClassesIndex,
  EquippedArcanaSlot,
  Skill,
  SkillPointAllocation,
} from "./types/skills";

export function App() {
  const [classesIndex, setClassesIndex] = useState<ClassesIndex | null>(null);
  const [arcanaData, setArcanaData] = useState<ArcanaData | null>(null);
  const [viDescriptions, setViDescriptions] = useState<Record<string, string>>({});
  const [selectedClass, setSelectedClass] = useState<string>(() => {
    const decoded = decodeBuildFromHash(window.location.hash);
    return decoded?.classSlug ?? "gladiator";
  });
  const [classData, setClassData] = useState<ClassData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [theme, setTheme] = useState<"dark" | "light">(() => {
    const saved = window.localStorage.getItem("acanabuild-theme");
    return saved === "light" ? "light" : "dark";
  });
  const [lang, setLang] = useState<"vi" | "en">(() => {
    const saved = window.localStorage.getItem("acanabuild-lang");
    return saved === "en" ? "en" : "vi";
  });

  const [activeSlugs, setActiveSlugs] = useState<string[]>([]);
  const [passiveSlugs, setPassiveSlugs] = useState<string[]>([]);
  const [allocations, setAllocations] = useState<Record<string, SkillPointAllocation>>({});
  const [arcanaLoadout, setArcanaLoadout] = useState<Record<ArcanaSlot, EquippedArcanaSlot>>(
    () => decodeBuildFromHash(window.location.hash)?.arcanaLoadout ?? createDefaultArcanaLoadout(),
  );
  const [compactMode, setCompactMode] = useState(false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [pickerTab, setPickerTab] = useState<"active" | "passive">("active");
  const [hydratedFromHash, setHydratedFromHash] = useState(false);

  // Sync theme attribute & storage
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem("acanabuild-theme", theme);
  }, [theme]);

  useEffect(() => {
    window.localStorage.setItem("acanabuild-lang", lang);
  }, [lang]);

  // Load classes manifest, arcana data, and Vietnamese skill descriptions once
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

  // Load selected class JSON
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(assetUrl(`data/${selectedClass}.json`))
      .then((res) => {
        if (!res.ok) throw new Error(`Không tải được dữ liệu ${selectedClass}`);
        return res.json() as Promise<ClassData>;
      })
      .then((data) => {
        if (cancelled) return;
        setClassData(data);

        const decoded = !hydratedFromHash ? decodeBuildFromHash(window.location.hash) : null;
        if (
          decoded &&
          decoded.classSlug === selectedClass &&
          (decoded.activeSlugs?.length || decoded.passiveSlugs?.length)
        ) {
          setActiveSlugs(decoded.activeSlugs ?? []);
          setPassiveSlugs(decoded.passiveSlugs ?? []);
          setAllocations(decoded.allocations ?? {});
          if (decoded.arcanaLoadout) {
            setArcanaLoadout(decoded.arcanaLoadout);
          }
          setHydratedFromHash(true);
        } else {
          const defaultActive = data.skills.active.slice(0, 4).map((s) => s.slug);
          const defaultPassive = data.skills.passive.slice(0, 4).map((s) => s.slug);
          setActiveSlugs(defaultActive);
          setPassiveSlugs(defaultPassive);
          setAllocations({});
          setArcanaLoadout(createDefaultArcanaLoadout());
          setHydratedFromHash(true);
        }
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
  }, [selectedClass, hydratedFromHash]);

  // Sync build state to URL hash
  useEffect(() => {
    if (!classData) return;
    const hash = encodeBuildToHash({
      classSlug: selectedClass,
      activeSlugs,
      passiveSlugs,
      allocations,
      arcanaLoadout,
    });
    window.history.replaceState(null, "", hash);
  }, [selectedClass, activeSlugs, passiveSlugs, allocations, arcanaLoadout, classData]);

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
    setActiveSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= ACTIVE_MAX_SLOTS) return prev;
      return [...prev, slug];
    });
  };

  const togglePassive = (slug: string) => {
    setPassiveSlugs((prev) => {
      if (prev.includes(slug)) return prev.filter((s) => s !== slug);
      if (prev.length >= PASSIVE_TARGET_SLOTS) return prev;
      return [...prev, slug];
    });
  };

  const handleAllocationChange = (slug: string, next: SkillPointAllocation) => {
    setAllocations((prev) => ({
      ...prev,
      [slug]: next,
    }));
  };

  const handleArcanaSlotChange = (slot: ArcanaSlot, next: EquippedArcanaSlot) => {
    setArcanaLoadout((prev) => ({
      ...prev,
      [slot]: next,
    }));
  };

  const handleReset = () => {
    setAllocations({});
    setArcanaLoadout(createDefaultArcanaLoadout());
    if (classData) {
      setActiveSlugs(classData.skills.active.slice(0, 4).map((s) => s.slug));
      setPassiveSlugs(classData.skills.passive.slice(0, 4).map((s) => s.slug));
    }
  };

  const handleCopyLink = () => {
    navigator.clipboard?.writeText(window.location.href).catch(() => {});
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
      {/* Header: Retro Indigo Grid + Class Selector + Theme & VI/EN Toggles */}
      <header className="retro-grid-bg text-[#FAF3E0]">
        <div className="mx-auto max-w-[1640px] px-4 py-4 sm:px-6">
          <div className="mb-3.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-baseline gap-2.5">
              <h1 className="font-pixel text-2xl leading-none tracking-tight text-[#E87A35] sm:text-3xl">
                AION 2
              </h1>
              <span className="font-pixel text-2xl leading-none tracking-tight text-[#38C6B8] sm:text-3xl">
                ACANABUILD
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLang((prev) => (prev === "vi" ? "en" : "vi"))}
                className="retro-btn-sm inline-flex items-center gap-1.5 bg-[#221D4A] px-3 py-1.5 text-xs font-bold text-[#FAF3E0] hover:bg-[#312A66]"
                title="Đổi ngôn ngữ mô tả kỹ năng (VI / EN)"
              >
                <Languages className="h-3.5 w-3.5 text-[#38C6B8]" />
                <span className="font-pixel text-[10px]">{lang.toUpperCase()}</span>
              </button>

              <button
                type="button"
                onClick={() => setTheme((prev) => (prev === "dark" ? "light" : "dark"))}
                className="retro-btn-sm inline-flex items-center gap-1.5 bg-[#221D4A] px-3 py-1.5 text-xs font-bold text-[#FAF3E0] hover:bg-[#312A66]"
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

          {classesIndex && (
            <ClassSelector
              classes={classesIndex.classes}
              selectedClass={selectedClass}
              onSelectClass={(slug) => setSelectedClass(slug)}
            />
          )}
        </div>
      </header>

      {/* Orange Build Summary Bar */}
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
          onCopyLink={handleCopyLink}
        />
      )}

      {/* Main 3-Column Workspace: Active (Left) — Arcana 3x2 (Center) — Passive (Right) */}
      <main className="mx-auto w-full max-w-[1640px] flex-1 px-4 py-5 sm:px-6">
        {error && (
          <div className="retro-window mb-4 bg-[#E87A35] p-3 text-sm font-bold text-[#16132B]">
            {error}
          </div>
        )}

        {loading && !classData ? (
          <div className="grid gap-5 xl:grid-cols-[minmax(280px,1fr)_minmax(640px,2.05fr)_minmax(280px,1fr)]">
            <div className="retro-window h-96 animate-pulse" />
            <div className="retro-window h-96 animate-pulse" />
            <div className="retro-window h-96 animate-pulse" />
          </div>
        ) : (
          classData && (
            <>
              <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-[minmax(280px,1fr)_minmax(640px,2.05fr)_minmax(280px,1fr)]">
                {/* Left Column: Active Skills (up to 6) */}
                <section aria-labelledby="active-skills-heading" className="min-w-0">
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

                {/* Center Column: 6 Unique Arcana Cards (3x2) */}
                <div className="min-w-0">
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

                {/* Right Column: Passive Skills (4) */}
                <section aria-labelledby="passive-skills-heading" className="min-w-0">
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

              {/* Retro OS Modal Skill Picker */}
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
            </>
          )
        )}
      </main>

      {/* Retro Footer */}
      <footer className="retro-grid-bg mt-6 border-t-2 border-[var(--retro-ink)] py-3 text-xs text-[#F4E7CC]/80">
        <div className="mx-auto flex max-w-[1640px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6">
          <span className="font-pixel text-[10px] text-[#E87A35]">AION 2 ACANABUILD</span>
          <span className="font-pixel text-[9px] text-[#38C6B8]">CHALICE · PARCHMENT · COMPASS · BELL · MIRROR · SCALES</span>
        </div>
      </footer>
    </div>
  );
}

export default App;

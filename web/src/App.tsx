import { Plus } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ArcanaPanel } from "./components/ArcanaPanel";
import { BuildSummaryBar } from "./components/BuildSummaryBar";
import { ClassSelector } from "./components/ClassSelector";
import { SkillBuildCard } from "./components/SkillBuildCard";
import { SkillPicker } from "./components/SkillPicker";
import { assetUrl } from "./lib/assetUrl";
import {
  ACTIVE_MAX_SLOTS,
  ACTIVE_MIN_SLOTS,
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
  const [selectedClass, setSelectedClass] = useState<string>(() => {
    const decoded = decodeBuildFromHash(window.location.hash);
    return decoded?.classSlug ?? "gladiator";
  });
  const [classData, setClassData] = useState<ClassData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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

  // Load classes manifest and arcana data once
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
    ])
      .then(([clsIdx, arcData]) => {
        setClassesIndex(clsIdx);
        setArcanaData(arcData);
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

  return (
    <div className="flex min-h-screen flex-col bg-[#F4E7CC] text-[#16132B]">
      {/* Band 1: 90s Indigo Grid Header & Class Selector */}
      <header className="retro-grid-bg text-[#FAF3E0]">
        <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-baseline gap-2.5">
                <h1 className="font-pixel text-2xl leading-none tracking-tight text-[#E87A35] sm:text-3xl">
                  AION 2
                </h1>
                <span className="font-pixel text-2xl leading-none tracking-tight text-[#38C6B8] sm:text-3xl">
                  ACANABUILD
                </span>
              </div>
              <p className="mt-2 text-xs text-[#F4E7CC]/80 sm:text-sm">
                Bảng tính cấp độ kỹ năng (Base 10 + Daevanion 4 + Gear + 6 thẻ Arcana)
              </p>
            </div>

            <div className="hidden border-2 border-[#38C6B8] bg-[#131129] px-3 py-1.5 text-right sm:block">
              <div className="font-pixel text-[10px] text-[#38C6B8]">9 CLASSES</div>
              <div className="font-pixel text-[9px] text-[#F4E7CC]/80">SKILL + ARCANA</div>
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

      {/* Band 2: Sunset Orange Build Summary Bar */}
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

      {/* Band 3: Warm Cream Main Workspace */}
      <main className="mx-auto w-full max-w-[1440px] flex-1 space-y-8 px-4 py-6 sm:px-6 lg:px-8">
        {error && (
          <div className="retro-window bg-[#FCE5C4] p-4 text-sm font-bold text-[#16132B]">
            {error}
          </div>
        )}

        {loading && !classData ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="retro-window h-72 animate-pulse bg-[#FAF3E0]" />
            ))}
          </div>
        ) : (
          classData && (
            <>
              {/* 6 Unique Arcana Cards (1 Row) */}
              {arcanaData && (
                <ArcanaPanel
                  arcanaData={arcanaData}
                  classSlug={selectedClass}
                  classSkills={allClassSkills}
                  loadout={arcanaLoadout}
                  onChangeSlot={handleArcanaSlotChange}
                />
              )}

              {/* Active Skills Section */}
              <section aria-labelledby="active-skills-heading">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <h2
                      id="active-skills-heading"
                      className="font-retro text-lg font-bold uppercase tracking-wide text-[#16132B]"
                    >
                      Kỹ năng Active
                    </h2>
                    <span className="font-pixel border-2 border-[#16132B] bg-[#4D3D8A] px-2 py-0.5 text-[10px] text-[#FAF3E0] shadow-[2px_2px_0_#16132B]">
                      {selectedActiveSkills.length}/{ACTIVE_MAX_SLOTS}
                    </span>
                    <span className="hidden text-xs font-medium text-[#16132B]/70 sm:inline">
                      (chọn {ACTIVE_MIN_SLOTS}–{ACTIVE_MAX_SLOTS} kỹ năng)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openPicker("active")}
                    className="retro-btn-sm font-retro inline-flex items-center gap-1.5 bg-[#4D3D8A] px-3.5 py-1.5 text-xs font-bold uppercase text-[#FAF3E0]"
                  >
                    <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                    Chọn Active
                  </button>
                </div>

                {selectedActiveSkills.length === 0 ? (
                  <div className="retro-window p-8 text-center">
                    <p className="text-sm font-medium text-[#16132B]/75">
                      Chưa chọn kỹ năng Active nào. Bấm &ldquo;Chọn Active&rdquo; để thêm.
                    </p>
                  </div>
                ) : (
                  <div
                    className={
                      compactMode
                        ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-5"
                        : "grid gap-4 md:grid-cols-2 xl:grid-cols-3"
                    }
                  >
                    {selectedActiveSkills.map((skill) => (
                      <SkillBuildCard
                        key={skill.slug}
                        skill={skill}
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

              {/* Passive Skills Section */}
              <section aria-labelledby="passive-skills-heading">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <h2
                      id="passive-skills-heading"
                      className="font-retro text-lg font-bold uppercase tracking-wide text-[#16132B]"
                    >
                      Kỹ năng Passive
                    </h2>
                    <span className="font-pixel border-2 border-[#16132B] bg-[#1D9A95] px-2 py-0.5 text-[10px] text-[#FAF3E0] shadow-[2px_2px_0_#16132B]">
                      {selectedPassiveSkills.length}/{PASSIVE_TARGET_SLOTS}
                    </span>
                    <span className="hidden text-xs font-medium text-[#16132B]/70 sm:inline">
                      (chọn {PASSIVE_TARGET_SLOTS} kỹ năng)
                    </span>
                  </div>

                  <button
                    type="button"
                    onClick={() => openPicker("passive")}
                    className="retro-btn-sm font-retro inline-flex items-center gap-1.5 bg-[#1D9A95] px-3.5 py-1.5 text-xs font-bold uppercase text-[#FAF3E0]"
                  >
                    <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                    Chọn Passive
                  </button>
                </div>

                {selectedPassiveSkills.length === 0 ? (
                  <div className="retro-window p-8 text-center">
                    <p className="text-sm font-medium text-[#16132B]/75">
                      Chưa chọn kỹ năng Passive nào. Bấm &ldquo;Chọn Passive&rdquo; để thêm.
                    </p>
                  </div>
                ) : (
                  <div
                    className={
                      compactMode
                        ? "grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
                        : "grid gap-4 md:grid-cols-2 xl:grid-cols-4"
                    }
                  >
                    {selectedPassiveSkills.map((skill) => (
                      <SkillBuildCard
                        key={skill.slug}
                        skill={skill}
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

              {/* Retro OS Modal Skill Picker */}
              <SkillPicker
                open={pickerOpen}
                initialTab={pickerTab}
                classNameLabel={classData.class_name}
                activeSkills={classData.skills.active}
                passiveSkills={classData.skills.passive}
                selectedActiveSlugs={activeSlugs}
                selectedPassiveSlugs={passiveSlugs}
                onToggleActive={toggleActive}
                onTogglePassive={togglePassive}
                onClose={() => setPickerOpen(false)}
              />
            </>
          )
        )}
      </main>

      {/* Band 4: Retro Footer */}
      <footer className="retro-grid-bg mt-8 border-t-2 border-[#16132B] py-4 text-center text-xs text-[#F4E7CC]/80">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-2 px-4 sm:px-6 lg:px-8">
          <span className="font-pixel text-[10px] text-[#E87A35]">AION 2 ACANABUILD</span>
          <span>Dữ liệu kỹ năng &amp; thẻ Arcana AION 2</span>
        </div>
      </footer>
    </div>
  );
}

export default App;

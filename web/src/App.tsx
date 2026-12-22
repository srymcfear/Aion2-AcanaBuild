import { useEffect, useMemo, useState } from "react";
import { Sparkles, Zap, ShieldCheck } from "lucide-react";
import { ArcanaPanel } from "./components/ArcanaPanel";
import { BuildSummaryBar } from "./components/BuildSummaryBar";
import { ClassSelector } from "./components/ClassSelector";
import { SkillBuildCard } from "./components/SkillBuildCard";
import { SkillPicker } from "./components/SkillPicker";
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
  const [hydratedFromHash, setHydratedFromHash] = useState(false);

  // Load classes manifest and arcana data once
  useEffect(() => {
    Promise.all([
      fetch("/data/classes.json").then((res) => {
        if (!res.ok) throw new Error("Failed to load classes index");
        return res.json() as Promise<ClassesIndex>;
      }),
      fetch("/data/arcana.json").then((res) => {
        if (!res.ok) throw new Error("Failed to load arcana data");
        return res.json() as Promise<ArcanaData>;
      }),
    ])
      .then(([clsIdx, arcData]) => {
        setClassesIndex(clsIdx);
        setArcanaData(arcData);
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : "Failed to load data");
      });
  }, []);

  // Load selected class JSON
  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(null);

    fetch(`/data/${selectedClass}.json`)
      .then((res) => {
        if (!res.ok) throw new Error(`Failed to load ${selectedClass}.json`);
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
        setError(err instanceof Error ? err.message : "Failed to load class data");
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

  return (
    <div className="min-h-screen bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-slate-900 via-slate-950 to-slate-950 text-slate-100">
      <div className="mx-auto max-w-[1440px] px-4 py-5 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="mb-6 flex flex-col gap-4 border-b border-slate-800/80 pb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-amber-600 text-slate-950 shadow-lg shadow-amber-500/20">
                <Sparkles className="h-5 w-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold tracking-tight text-white sm:text-2xl">
                  AION 2 AcanaBuild
                </h1>
                <p className="text-xs text-slate-400 sm:text-sm">
                  Active (4–5) &amp; Passive (4) Skill Level Calculator · Base 10 + Daevanion 4 + Gear + 6 Arcana Cards
                </p>
              </div>
            </div>
          </div>

          {classesIndex && (
            <ClassSelector
              classes={classesIndex.classes}
              selectedClass={selectedClass}
              onSelectClass={(slug) => setSelectedClass(slug)}
            />
          )}
        </header>

        {error && (
          <div className="mb-6 rounded-xl border border-rose-500/40 bg-rose-500/10 p-4 text-sm text-rose-200">
            {error}
          </div>
        )}

        {loading && !classData ? (
          <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
            <div className="h-96 animate-pulse rounded-2xl bg-slate-900/60" />
            <div className="h-96 animate-pulse rounded-2xl bg-slate-900/60" />
          </div>
        ) : (
          classData && (
            <div className="space-y-6">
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

              {arcanaData && (
                <ArcanaPanel
                  arcanaData={arcanaData}
                  classSlug={selectedClass}
                  classSkills={allClassSkills}
                  loadout={arcanaLoadout}
                  onChangeSlot={handleArcanaSlotChange}
                />
              )}

              <div className="grid items-start gap-6 lg:grid-cols-[340px_1fr]">
                <SkillPicker
                  activeSkills={classData.skills.active}
                  passiveSkills={classData.skills.passive}
                  selectedActiveSlugs={activeSlugs}
                  selectedPassiveSlugs={passiveSlugs}
                  onToggleActive={toggleActive}
                  onTogglePassive={togglePassive}
                />

                <main className="space-y-8">
                  {/* Active Skills Section */}
                  <section aria-labelledby="active-skills-heading">
                    <div className="mb-3 flex items-center justify-between">
                      <h2
                        id="active-skills-heading"
                        className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-amber-300"
                      >
                        <Zap className="h-4 w-4" />
                        Active Skills ({selectedActiveSkills.length} / {ACTIVE_MAX_SLOTS})
                      </h2>
                      <span className="text-xs text-slate-400">
                        Select 4–5 active skills
                      </span>
                    </div>

                    {selectedActiveSkills.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-8 text-center text-sm text-slate-500">
                        Pick 4–5 Active skills from the left panel to calculate their levels.
                      </div>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-2">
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
                    <div className="mb-3 flex items-center justify-between">
                      <h2
                        id="passive-skills-heading"
                        className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-sky-300"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        Passive Skills ({selectedPassiveSkills.length} / {PASSIVE_TARGET_SLOTS})
                      </h2>
                      <span className="text-xs text-slate-400">
                        Select 4 passive skills
                      </span>
                    </div>

                    {selectedPassiveSkills.length === 0 ? (
                      <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-8 text-center text-sm text-slate-500">
                        Pick 4 Passive skills from the left panel to calculate their levels.
                      </div>
                    ) : (
                      <div className="grid gap-4 md:grid-cols-2">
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
                </main>
              </div>
            </div>
          )
        )}
      </div>
    </div>
  );
}

export default App;

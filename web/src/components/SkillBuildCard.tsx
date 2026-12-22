import { Minus, Plus, X } from "lucide-react";
import { calculateSkillLevel, DEFAULT_MAX_LEVEL, sanitizePoints } from "../lib/skillCalc";
import type { Skill, SkillPointAllocation } from "../types/skills";
import { SkillIcon } from "./SkillIcon";

interface SkillBuildCardProps {
  skill: Skill;
  allocation: SkillPointAllocation;
  arcanaBonus: number;
  compact?: boolean;
  onChangeAllocation: (slug: string, next: SkillPointAllocation) => void;
  onRemove: (slug: string) => void;
}

interface PointBoxProps {
  label: string;
  value: number;
  accent: "slate" | "amber" | "emerald" | "violet";
  max?: number;
  readOnly?: boolean;
  onChange?: (val: number) => void;
}

const ACCENT_STYLES: Record<PointBoxProps["accent"], string> = {
  slate: "border-slate-700/80 focus-within:border-slate-400 text-slate-200",
  amber: "border-amber-500/40 focus-within:border-amber-400 text-amber-200",
  emerald: "border-emerald-500/40 focus-within:border-emerald-400 text-emerald-200",
  violet: "border-violet-500/40 focus-within:border-violet-400 text-violet-200",
};

const LABEL_STYLES: Record<PointBoxProps["accent"], string> = {
  slate: "text-slate-400",
  amber: "text-amber-400",
  emerald: "text-emerald-400",
  violet: "text-violet-400",
};

function PointBox({
  label,
  value,
  accent,
  max = 50,
  readOnly = false,
  onChange,
}: PointBoxProps) {
  return (
    <div className="flex flex-col gap-1">
      <span className={`text-[11px] font-semibold uppercase tracking-wider ${LABEL_STYLES[accent]}`}>
        {label}
      </span>
      <div
        className={`flex items-center overflow-hidden rounded-lg border bg-slate-950/90 transition-colors ${ACCENT_STYLES[accent]} ${
          readOnly ? "opacity-85" : ""
        }`}
      >
        {!readOnly && onChange && (
          <button
            type="button"
            aria-label={`Decrease ${label}`}
            onClick={() => onChange(sanitizePoints(value - 1, max))}
            className="px-2 py-1.5 text-slate-400 hover:bg-slate-800 hover:text-white active:bg-slate-700"
          >
            <Minus className="h-3 w-3" />
          </button>
        )}
        <input
          type="number"
          min={0}
          max={max}
          value={value}
          readOnly={readOnly}
          aria-label={`${label} points`}
          onChange={(e) => onChange?.(sanitizePoints(Number(e.target.value), max))}
          className="w-full min-w-[2.25rem] bg-transparent py-1 text-center text-sm font-bold text-slate-100 focus:outline-none"
        />
        {!readOnly && onChange && (
          <button
            type="button"
            aria-label={`Increase ${label}`}
            onClick={() => onChange(sanitizePoints(value + 1, max))}
            className="px-2 py-1.5 text-slate-400 hover:bg-slate-800 hover:text-white active:bg-slate-700"
          >
            <Plus className="h-3 w-3" />
          </button>
        )}
      </div>
    </div>
  );
}

export function SkillBuildCard({
  skill,
  allocation,
  arcanaBonus,
  compact = false,
  onChangeAllocation,
  onRemove,
}: SkillBuildCardProps) {
  const maxLevel = skill.max_level ?? DEFAULT_MAX_LEVEL;
  const calc = calculateSkillLevel(
    { ...allocation, arcana: arcanaBonus },
    maxLevel,
  );
  const progressPct = Math.min(100, Math.round((calc.effectiveLevel / calc.maxLevel) * 100));

  const updateField = (field: keyof SkillPointAllocation, val: number) => {
    onChangeAllocation(skill.slug, {
      ...allocation,
      [field]: val,
    });
  };

  if (compact) {
    return (
      <div className="flex items-center justify-between gap-3 rounded-xl border border-slate-800/90 bg-slate-900/75 px-3.5 py-2.5 shadow-sm transition-all hover:border-slate-700">
        <div className="flex min-w-0 items-center gap-3">
          <SkillIcon
            skill={skill}
            level={calc.effectiveLevel}
            isMaxed={calc.isMaxed}
            size="md"
          />
          <div className="min-w-0">
            <h3 className="truncate text-sm font-semibold text-white">{skill.name}</h3>
            <span className="text-xs font-medium text-amber-300">
              Lv. {calc.effectiveLevel}
              {calc.isMaxed ? " (Max)" : ""}
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRemove(skill.slug)}
          aria-label={`Remove ${skill.name}`}
          className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-800 hover:text-rose-400"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    );
  }

  return (
    <div className="group relative flex flex-col gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/75 p-4 shadow-sm transition-all hover:border-slate-700">
      {/* Header */}
      <div className="flex items-start gap-3">
        <SkillIcon
          skill={skill}
          level={calc.effectiveLevel}
          isMaxed={calc.isMaxed}
          size="lg"
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-white">{skill.name}</h3>
                <span
                  className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                    skill.category === "active"
                      ? "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
                      : "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30"
                  }`}
                >
                  {skill.category}
                </span>
                {calc.isMaxed && (
                  <span className="rounded-md bg-emerald-500/20 px-1.5 py-0.5 text-[10px] font-bold uppercase text-emerald-300 ring-1 ring-emerald-500/40">
                    MAX{calc.overcap > 0 ? ` (+${calc.overcap} over)` : ""}
                  </span>
                )}
              </div>
              <div className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-slate-400">
                {skill.cooldown && <span>CD: {skill.cooldown}</span>}
                {skill.range && <span>Range: {skill.range}</span>}
                {skill.mp && <span>MP: {skill.mp}</span>}
              </div>
            </div>

            <button
              type="button"
              onClick={() => onRemove(skill.slug)}
              aria-label={`Remove ${skill.name}`}
              className="rounded-lg p-1.5 text-slate-500 transition-colors hover:bg-slate-800 hover:text-rose-400"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      {skill.description && (
        <p className="line-clamp-2 text-xs leading-relaxed text-slate-300/90">
          {skill.description}
        </p>
      )}

      {/* Point Input Boxes */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
        <PointBox
          label="Base"
          value={allocation.base}
          accent="slate"
          max={40}
          onChange={(v) => updateField("base", v)}
        />
        <PointBox
          label="Daevanion"
          value={allocation.daevanion}
          accent="amber"
          max={10}
          onChange={(v) => updateField("daevanion", v)}
        />
        <PointBox
          label="Gear (+)"
          value={allocation.gear}
          accent="emerald"
          max={40}
          onChange={(v) => updateField("gear", v)}
        />
        <PointBox
          label="Arcana (Auto)"
          value={arcanaBonus}
          accent="violet"
          readOnly
        />
      </div>

      {/* Live Formula & Progress Bar */}
      <div className="mt-0.5 space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-slate-400">
            {calc.base} (Base) + {calc.daevanion} (Daev) +{" "}
            <span className="text-emerald-300">{calc.gear} (Gear)</span> +{" "}
            <span className="text-violet-300">{calc.arcana} (Arcana)</span>
          </span>
          <span className="font-bold text-amber-300">
            Lv. {calc.effectiveLevel} / {calc.maxLevel}
          </span>
        </div>
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-200 ${
              calc.isMaxed
                ? "bg-gradient-to-r from-amber-400 to-emerald-400"
                : "bg-gradient-to-r from-amber-500 to-amber-300"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </div>
  );
}

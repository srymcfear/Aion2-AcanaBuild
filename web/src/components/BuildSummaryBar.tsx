import { Check, Copy, Eye, EyeOff, RotateCcw } from "lucide-react";
import { useState } from "react";
import {
  ACTIVE_MAX_SLOTS,
  ACTIVE_MIN_SLOTS,
  calculateSkillLevel,
  DEFAULT_MAX_LEVEL,
  PASSIVE_TARGET_SLOTS,
  validateBuildSelection,
} from "../lib/skillCalc";
import type { Skill, SkillPointAllocation } from "../types/skills";
import { SkillIcon } from "./SkillIcon";

interface BuildSummaryBarProps {
  className: string;
  activeSkills: Skill[];
  passiveSkills: Skill[];
  allocations: Record<string, SkillPointAllocation>;
  arcanaBonuses: Record<string, number>;
  compactMode: boolean;
  onToggleCompact: () => void;
  onReset: () => void;
  onCopyLink: () => void;
}

export function BuildSummaryBar({
  className,
  activeSkills,
  passiveSkills,
  allocations,
  arcanaBonuses,
  compactMode,
  onToggleCompact,
  onReset,
  onCopyLink,
}: BuildSummaryBarProps) {
  const [copied, setCopied] = useState(false);
  const validation = validateBuildSelection(activeSkills.length, passiveSkills.length);

  const handleCopy = () => {
    onCopyLink();
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  return (
    <section
      aria-label="Build Summary Hotbar"
      className="rounded-2xl border border-slate-800/90 bg-slate-900/80 p-4 shadow-lg backdrop-blur-md"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        {/* Left: Status */}
        <div>
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-white">
              {className} Build Preview
            </h2>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                validation.isComplete
                  ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                  : "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
              }`}
            >
              {validation.isComplete
                ? "Build Ready"
                : `Pick ${ACTIVE_MIN_SLOTS}–${ACTIVE_MAX_SLOTS} Active & ${PASSIVE_TARGET_SLOTS} Passive`}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-slate-400">
            Active: {activeSkills.length}/{ACTIVE_MAX_SLOTS} · Passive:{" "}
            {passiveSkills.length}/{PASSIVE_TARGET_SLOTS} · Default: 10 Base + 4 Daevanion
          </p>
        </div>

        {/* Center: Compact Icon Strip */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-amber-400">
              Active
            </span>
            <div className="flex items-center gap-2">
              {activeSkills.map((skill) => {
                const calc = calculateSkillLevel(
                  {
                    ...(allocations[skill.slug] ?? {}),
                    arcana: arcanaBonuses[skill.slug] ?? 0,
                  },
                  skill.max_level ?? DEFAULT_MAX_LEVEL,
                );
                return (
                  <SkillIcon
                    key={skill.slug}
                    skill={skill}
                    level={calc.effectiveLevel}
                    isMaxed={calc.isMaxed}
                    size="sm"
                  />
                );
              })}
              {activeSkills.length === 0 && (
                <span className="text-xs text-slate-500">None selected</span>
              )}
            </div>
          </div>

          <div className="hidden h-7 w-px bg-slate-800 sm:block" />

          <div className="flex items-center gap-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-sky-400">
              Passive
            </span>
            <div className="flex items-center gap-2">
              {passiveSkills.map((skill) => {
                const calc = calculateSkillLevel(
                  {
                    ...(allocations[skill.slug] ?? {}),
                    arcana: arcanaBonuses[skill.slug] ?? 0,
                  },
                  skill.max_level ?? DEFAULT_MAX_LEVEL,
                );
                return (
                  <SkillIcon
                    key={skill.slug}
                    skill={skill}
                    level={calc.effectiveLevel}
                    isMaxed={calc.isMaxed}
                    size="sm"
                  />
                );
              })}
              {passiveSkills.length === 0 && (
                <span className="text-xs text-slate-500">None selected</span>
              )}
            </div>
          </div>
        </div>

        {/* Right: Actions */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onToggleCompact}
            aria-pressed={compactMode}
            className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold transition-colors ${
              compactMode
                ? "border-amber-500/60 bg-amber-500/15 text-amber-200"
                : "border-slate-700 bg-slate-800/80 text-slate-200 hover:border-amber-500/40 hover:text-white"
            }`}
          >
            {compactMode ? (
              <>
                <Eye className="h-3.5 w-3.5" />
                Chỉ tên skill
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Chi tiết
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800/80 px-3 py-2 text-xs font-semibold text-slate-200 transition-colors hover:border-amber-500/50 hover:text-white"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-400" />
                Copied Link
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Share Build
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-800 bg-slate-950/70 px-3 py-2 text-xs font-semibold text-slate-300 transition-colors hover:border-rose-500/40 hover:text-rose-300"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reset
          </button>
        </div>
      </div>
    </section>
  );
}

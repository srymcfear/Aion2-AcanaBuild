import { Minus, Plus, X } from "lucide-react";
import {
  calculateSkillLevel,
  DEFAULT_MAX_LEVEL,
  MAX_BASE_LEVEL,
  MAX_DAEVANION_BONUS,
  sanitizePoints,
} from "../lib/skillCalc";
import type { Skill, SkillPointAllocation } from "../types/skills";
import { SkillIcon } from "./SkillIcon";

interface SkillBuildCardProps {
  skill: Skill;
  descriptionText: string | null;
  allocation: SkillPointAllocation;
  arcanaBonus: number;
  compact?: boolean;
  onChangeAllocation: (slug: string, next: SkillPointAllocation) => void;
  onRemove: (slug: string) => void;
}

interface PointBoxProps {
  label: string;
  value: number;
  max?: number;
  readOnly?: boolean;
  highlight?: "orange" | "teal" | "purple";
  onChange?: (val: number) => void;
}

function PointBox({
  label,
  value,
  max = 50,
  readOnly = false,
  highlight,
  onChange,
}: PointBoxProps) {
  const labelColor =
    highlight === "teal"
      ? "text-[#38C6B8]"
      : highlight === "orange"
        ? "text-[#E87A35]"
        : highlight === "purple"
          ? "text-[#a898f5]"
          : "text-[var(--retro-text-muted)]";

  return (
    <div className="flex flex-col gap-0.5">
      <span className={`text-[9px] font-bold uppercase tracking-wider ${labelColor}`}>
        {label}
      </span>
      <div
        className={`flex items-center border-2 border-[var(--retro-ink)] bg-[var(--retro-input)] ${
          readOnly ? "opacity-90" : ""
        }`}
      >
        {!readOnly && onChange && (
          <button
            type="button"
            disabled={value <= 0}
            aria-label={`Giảm ${label}`}
            onClick={() => onChange(sanitizePoints(value - 1, max))}
            className="border-r border-[var(--retro-ink)] px-2.5 py-1.5 text-[var(--retro-text)] hover:bg-[#E87A35] hover:text-[#16132B] disabled:opacity-30 xl:px-1 xl:py-0.5"
          >
            <Minus className="h-3.5 w-3.5 xl:h-2.5 xl:w-2.5" />
          </button>
        )}
        <input
          type="number"
          min={0}
          max={max}
          value={value}
          readOnly={readOnly}
          aria-label={`Điểm ${label}`}
          onChange={(e) => onChange?.(sanitizePoints(Number(e.target.value), max))}
          className="w-full min-w-[1.5rem] bg-transparent py-1.5 text-center text-xs font-bold text-[var(--retro-text)] tabular-nums focus:outline-none xl:py-0.5 xl:text-[11px]"
        />
        {!readOnly && onChange && (
          <button
            type="button"
            disabled={value >= max}
            aria-label={`Tăng ${label}`}
            onClick={() => onChange(sanitizePoints(value + 1, max))}
            className="border-l border-[var(--retro-ink)] px-2.5 py-1.5 text-[var(--retro-text)] hover:bg-[#38C6B8] hover:text-[#16132B] disabled:opacity-30 xl:px-1 xl:py-0.5"
          >
            <Plus className="h-3.5 w-3.5 xl:h-2.5 xl:w-2.5" />
          </button>
        )}
      </div>
    </div>
  );
}

export function SkillBuildCard({
  skill,
  descriptionText,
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
  const isActive = skill.category === "active";
  const barColor = isActive ? "bg-[#4D3D8A]" : "bg-[#1D9A95]";

  const updateField = (field: keyof SkillPointAllocation, val: number) => {
    onChangeAllocation(skill.slug, {
      ...allocation,
      [field]: val,
    });
  };

  if (compact) {
    return (
      <article className="retro-window flex items-center justify-between gap-2 p-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <SkillIcon
            skill={skill}
            level={calc.effectiveLevel}
            isMaxed={calc.isMaxed}
            size="sm"
          />
          <div className="min-w-0">
            <h3 className="font-retro truncate text-xs font-bold text-[var(--retro-text)]">
              {skill.name}
            </h3>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="font-pixel text-[9px] text-[#38C6B8]">
                LV.{calc.effectiveLevel}
              </span>
              {calc.isMaxed && (
                <span className="font-pixel border border-[var(--retro-ink)] bg-[#E87A35] px-1 text-[8px] text-[#16132B]">
                  MAX
                </span>
              )}
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onRemove(skill.slug)}
          aria-label={`Bỏ ${skill.name}`}
          className="flex h-5 w-5 shrink-0 items-center justify-center border border-[var(--retro-ink)] bg-[var(--retro-surface-alt)] text-[var(--retro-text)] hover:bg-[#E87A35] hover:text-[#16132B]"
        >
          <X className="h-3 w-3 stroke-[2.5]" />
        </button>
      </article>
    );
  }

  return (
    <article className="retro-window flex flex-col overflow-hidden">
      <div
        className={`flex items-center justify-between border-b-2 border-[var(--retro-ink)] px-2.5 py-1 text-[#FAF3E0] ${barColor}`}
      >
        <div className="flex min-w-0 items-center gap-1.5">
          <span className="font-retro truncate text-xs font-bold">
            {skill.name}
          </span>
          {calc.isMaxed && (
            <span className="font-pixel shrink-0 border border-[var(--retro-ink)] bg-[#E87A35] px-1 py-0.5 text-[8px] leading-none text-[#16132B]">
              MAX
            </span>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <span className="font-pixel text-[9px] text-[#FAF3E0]">
            LV.{calc.effectiveLevel}
          </span>
          <button
            type="button"
            onClick={() => onRemove(skill.slug)}
            aria-label={`Bỏ ${skill.name}`}
            className="flex h-6 w-6 items-center justify-center border border-[var(--retro-ink)] bg-[#FAF3E0] text-[#16132B] hover:bg-[#E87A35] xl:h-4 xl:w-4"
          >
            <X className="h-3.5 w-3.5 stroke-[3] xl:h-2.5 xl:w-2.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 p-2.5">
        <div className="flex items-start gap-2.5">
          <SkillIcon
            skill={skill}
            level={calc.effectiveLevel}
            isMaxed={calc.isMaxed}
            size="md"
          />

          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap gap-1 text-[10px] font-medium text-[var(--retro-text-muted)]">
              {skill.cooldown && (
                <span className="border border-[var(--retro-ink)]/40 bg-[var(--retro-surface-alt)] px-1 py-0.5">
                  CD {skill.cooldown}
                </span>
              )}
              {skill.range && (
                <span className="border border-[var(--retro-ink)]/40 bg-[var(--retro-surface-alt)] px-1 py-0.5">
                  {skill.range}
                </span>
              )}
              {skill.mp && (
                <span className="border border-[var(--retro-ink)]/40 bg-[var(--retro-surface-alt)] px-1 py-0.5">
                  MP {skill.mp}
                </span>
              )}
            </div>
            {descriptionText && (
              <p
                className="mt-1 line-clamp-2 text-[11px] leading-snug text-[var(--retro-text-muted)]"
                title={descriptionText}
              >
                {descriptionText}
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5">
          <PointBox
            label="Base"
            value={allocation.base}
            max={MAX_BASE_LEVEL}
            onChange={(v) => updateField("base", v)}
          />
          <PointBox
            label="Daevanion"
            value={allocation.daevanion}
            highlight="orange"
            max={MAX_DAEVANION_BONUS}
            onChange={(v) => updateField("daevanion", v)}
          />
          <PointBox
            label="Gear (+)"
            value={allocation.gear}
            highlight="teal"
            max={99}
            onChange={(v) => updateField("gear", v)}
          />
          <PointBox
            label="Arcana"
            value={arcanaBonus}
            highlight="purple"
            readOnly
          />
        </div>

        <div className="h-2 w-full border border-[var(--retro-ink)] bg-[var(--retro-input)]">
          <div
            className={`h-full transition-all duration-200 ${
              calc.isMaxed ? "bg-[#E87A35]" : "bg-[#23A39F]"
            }`}
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </div>
    </article>
  );
}

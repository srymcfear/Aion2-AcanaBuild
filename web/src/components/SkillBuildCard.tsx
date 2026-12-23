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
  tint: string;
  max?: number;
  readOnly?: boolean;
  onChange?: (val: number) => void;
}

function PointBox({
  label,
  value,
  tint,
  max = 50,
  readOnly = false,
  onChange,
}: PointBoxProps) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-[10px] font-bold uppercase tracking-wider text-[#16132B]/75">
        {label}
      </span>
      <div
        className={`flex items-center border-2 border-[#16132B] ${tint} ${
          readOnly ? "opacity-90" : ""
        }`}
      >
        {!readOnly && onChange && (
          <button
            type="button"
            aria-label={`Giảm ${label}`}
            onClick={() => onChange(sanitizePoints(value - 1, max))}
            className="border-r-2 border-[#16132B] px-1.5 py-1 text-[#16132B] hover:bg-[#E87A35] active:bg-[#d26925]"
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
          aria-label={`Điểm ${label}`}
          onChange={(e) => onChange?.(sanitizePoints(Number(e.target.value), max))}
          className="w-full min-w-[2rem] bg-transparent py-1 text-center text-xs font-bold text-[#16132B] tabular-nums focus:outline-none"
        />
        {!readOnly && onChange && (
          <button
            type="button"
            aria-label={`Tăng ${label}`}
            onClick={() => onChange(sanitizePoints(value + 1, max))}
            className="border-l-2 border-[#16132B] px-1.5 py-1 text-[#16132B] hover:bg-[#38C6B8] active:bg-[#23A39F]"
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
      <article className="retro-window flex items-center justify-between gap-2.5 p-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <SkillIcon
            skill={skill}
            level={calc.effectiveLevel}
            isMaxed={calc.isMaxed}
            size="md"
          />
          <div className="min-w-0">
            <h3 className="font-retro truncate text-sm font-bold text-[#16132B]">
              {skill.name}
            </h3>
            <div className="mt-0.5 flex items-center gap-1.5">
              <span className="font-pixel text-[10px] text-[#4D3D8A]">
                LV.{calc.effectiveLevel}
              </span>
              {calc.isMaxed && (
                <span className="font-pixel border border-[#16132B] bg-[#E87A35] px-1 text-[9px] text-[#16132B]">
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
          className="flex h-6 w-6 shrink-0 items-center justify-center border-2 border-[#16132B] bg-[#F4E7CC] text-[#16132B] hover:bg-[#E87A35]"
        >
          <X className="h-3.5 w-3.5 stroke-[2.5]" />
        </button>
      </article>
    );
  }

  return (
    <article className="retro-window flex flex-col overflow-hidden">
      {/* OS Window Title Bar */}
      <div
        className={`flex items-center justify-between border-b-2 border-[#16132B] px-3 py-1.5 text-[#FAF3E0] ${barColor}`}
      >
        <div className="flex items-center gap-2">
          <span className="font-pixel text-[10px] tracking-wider uppercase">
            {skill.category}
          </span>
          {calc.isMaxed && (
            <span className="font-pixel border border-[#16132B] bg-[#E87A35] px-1.5 py-0.5 text-[9px] leading-none text-[#16132B]">
              MAX{calc.overcap > 0 ? ` +${calc.overcap}` : ""}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <span className="font-pixel text-[10px] text-[#FAF3E0]">
            LV.{calc.effectiveLevel}/{calc.maxLevel}
          </span>
          <button
            type="button"
            onClick={() => onRemove(skill.slug)}
            aria-label={`Bỏ ${skill.name}`}
            className="flex h-4 w-4 items-center justify-center border border-[#16132B] bg-[#FAF3E0] text-[#16132B] hover:bg-[#E87A35]"
          >
            <X className="h-2.5 w-2.5 stroke-[3]" />
          </button>
        </div>
      </div>

      {/* Card Body */}
      <div className="flex flex-1 flex-col gap-3 p-3.5">
        <div className="flex items-start gap-3">
          <SkillIcon
            skill={skill}
            level={calc.effectiveLevel}
            isMaxed={calc.isMaxed}
            size="lg"
          />

          <div className="min-w-0 flex-1">
            <h3 className="font-retro text-base font-bold leading-snug text-[#16132B]">
              {skill.name}
            </h3>
            <div className="mt-1 flex flex-wrap gap-1.5 text-[11px] font-medium text-[#16132B]/75">
              {skill.cooldown && (
                <span className="border border-[#16132B]/30 bg-[#F4E7CC] px-1.5 py-0.5">
                  CD {skill.cooldown}
                </span>
              )}
              {skill.range && (
                <span className="border border-[#16132B]/30 bg-[#F4E7CC] px-1.5 py-0.5">
                  Tầm {skill.range}
                </span>
              )}
              {skill.mp && (
                <span className="border border-[#16132B]/30 bg-[#F4E7CC] px-1.5 py-0.5">
                  MP {skill.mp}
                </span>
              )}
            </div>
          </div>
        </div>

        {skill.description && (
          <p className="line-clamp-2 text-xs leading-relaxed text-[#16132B]/80">
            {skill.description}
          </p>
        )}

        {/* 4 Point Boxes */}
        <div className="mt-auto grid grid-cols-2 gap-2 sm:grid-cols-4">
          <PointBox
            label="Base"
            value={allocation.base}
            tint="bg-white"
            max={40}
            onChange={(v) => updateField("base", v)}
          />
          <PointBox
            label="Daevanion"
            value={allocation.daevanion}
            tint="bg-[#FCE5C4]"
            max={10}
            onChange={(v) => updateField("daevanion", v)}
          />
          <PointBox
            label="Gear (+)"
            value={allocation.gear}
            tint="bg-[#D4F3EE]"
            max={40}
            onChange={(v) => updateField("gear", v)}
          />
          <PointBox
            label="Arcana"
            value={arcanaBonus}
            tint="bg-[#E5DFF8]"
            readOnly
          />
        </div>

        {/* Formula & Pixel Progress Bar */}
        <div className="space-y-1.5 pt-1">
          <div className="flex items-center justify-between text-[11px] font-medium text-[#16132B]/80">
            <span>
              {calc.base} + {calc.daevanion} + {calc.gear} (Gear) + {calc.arcana} (Arcana)
            </span>
            <span className="font-bold text-[#4D3D8A]">
              = Lv.{calc.effectiveLevel}
            </span>
          </div>
          <div className="h-2.5 w-full border-2 border-[#16132B] bg-[#F4E7CC]">
            <div
              className={`h-full transition-all duration-200 ${
                calc.isMaxed ? "bg-[#E87A35]" : "bg-[#23A39F]"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>
      </div>
    </article>
  );
}

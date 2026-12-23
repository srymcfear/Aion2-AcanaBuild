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
      aria-label="Thanh tóm tắt Build"
      className="border-y-2 border-[#16132B] bg-[#E87A35] text-[#16132B]"
    >
      <div className="mx-auto flex max-w-[1440px] flex-col gap-3 px-4 py-3.5 sm:px-6 lg:flex-row lg:items-center lg:justify-between lg:px-8">
        {/* Left: Class & Status */}
        <div className="flex flex-wrap items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-retro text-lg font-bold uppercase tracking-wide text-[#16132B]">
                {className}
              </h2>
              <span
                className={`font-pixel border-2 border-[#16132B] px-2 py-0.5 text-[10px] ${
                  validation.isComplete
                    ? "bg-[#23A39F] text-[#FAF3E0]"
                    : "bg-[#FAF3E0] text-[#16132B]"
                }`}
              >
                {validation.isComplete
                  ? "READY"
                  : `ACTIVE ${ACTIVE_MIN_SLOTS}-${ACTIVE_MAX_SLOTS} / PASSIVE ${PASSIVE_TARGET_SLOTS}`}
              </span>
            </div>
            <p className="mt-0.5 text-xs font-medium text-[#16132B]/85">
              Active {activeSkills.length}/{ACTIVE_MAX_SLOTS} · Passive{" "}
              {passiveSkills.length}/{PASSIVE_TARGET_SLOTS} · Mặc định: 10 Base + 4 Daevanion
            </p>
          </div>
        </div>

        {/* Center: Compact Skill Icon Strip */}
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="font-pixel text-[10px] text-[#16132B]">ACT</span>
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
                <span className="text-xs font-medium text-[#16132B]/70">Trống</span>
              )}
            </div>
          </div>

          <div className="hidden h-8 w-0.5 bg-[#16132B]/30 sm:block" />

          <div className="flex items-center gap-2">
            <span className="font-pixel text-[10px] text-[#16132B]">PAS</span>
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
                <span className="text-xs font-medium text-[#16132B]/70">Trống</span>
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
            className={`retro-btn-sm inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-bold ${
              compactMode
                ? "bg-[#4D3D8A] text-[#FAF3E0]"
                : "bg-[#FAF3E0] text-[#16132B]"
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
            className="retro-btn-sm inline-flex items-center gap-1.5 bg-[#23A39F] px-3 py-1.5 text-xs font-bold text-[#FAF3E0]"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Đã sao chép
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Chia sẻ
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onReset}
            className="retro-btn-sm inline-flex items-center gap-1.5 bg-[#131129] px-3 py-1.5 text-xs font-bold text-[#FAF3E0]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại
          </button>
        </div>
      </div>
    </section>
  );
}

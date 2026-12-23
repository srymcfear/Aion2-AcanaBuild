import { Check, Copy, Download, Eye, EyeOff, RotateCcw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { assetUrl } from "../lib/assetUrl";
import {
  ACTIVE_MAX_SLOTS,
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
  onCopyCode: () => void;
  onOpenCodeModal: () => void;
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
  onCopyCode,
  onOpenCodeModal,
}: BuildSummaryBarProps) {
  const [copied, setCopied] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const validation = validateBuildSelection(activeSkills.length, passiveSkills.length);

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = () => {
    onCopyCode();
    setCopied(true);
    if (copyTimerRef.current !== null) {
      window.clearTimeout(copyTimerRef.current);
    }
    copyTimerRef.current = window.setTimeout(() => {
      setCopied(false);
      copyTimerRef.current = null;
    }, 1800);
  };

  return (
    <section
      aria-label="Thanh tóm tắt Build"
      className="sticky top-0 z-40 border-b-2 border-[var(--retro-ink)] bg-[#E87A35] text-[#16132B] shadow-[0_3px_0_var(--retro-ink)]"
    >
      <div className="flex w-full flex-col gap-1.5 px-3 py-2 sm:px-4 lg:flex-row lg:items-center lg:justify-between lg:gap-3 lg:py-2.5">
        <div className="flex items-center gap-2.5">
          <img
            src={assetUrl("logo.jpg")}
            alt="AION 2 Logo"
            className="h-9 w-9 shrink-0 border-2 border-[#16132B] bg-[#080d18] object-cover shadow-[2px_2px_0_#16132B]"
          />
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
            {activeSkills.length}/{ACTIVE_MAX_SLOTS} · {passiveSkills.length}/{PASSIVE_TARGET_SLOTS}
          </span>
        </div>

        <div className="no-scrollbar flex flex-nowrap items-center gap-3 overflow-x-auto py-1 lg:flex-wrap lg:overflow-visible lg:py-0">
          <div className="flex shrink-0 items-center gap-1.5">
            <span className="font-pixel text-[9px] text-[#16132B]">ACT</span>
            <div className="flex items-center gap-1.5">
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
            </div>
          </div>

          <div className="h-7 w-0.5 shrink-0 bg-[#16132B]/30" />

          <div className="flex shrink-0 items-center gap-1.5">
            <span className="font-pixel text-[9px] text-[#16132B]">PAS</span>
            <div className="flex items-center gap-1.5">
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
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 lg:gap-2">
          <button
            type="button"
            onClick={onToggleCompact}
            aria-pressed={compactMode}
            className={`retro-btn-sm inline-flex items-center gap-1 px-2 py-1 text-[11px] font-bold lg:gap-1.5 lg:px-3 lg:py-1.5 lg:text-xs ${
              compactMode
                ? "bg-[#4D3D8A] text-[#FAF3E0]"
                : "bg-[#FAF3E0] text-[#16132B]"
            }`}
          >
            {compactMode ? (
              <>
                <Eye className="h-3.5 w-3.5" />
                Mở rộng
              </>
            ) : (
              <>
                <EyeOff className="h-3.5 w-3.5" />
                Thu gọn
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleCopy}
            className="retro-btn-sm inline-flex items-center gap-1 bg-[#23A39F] px-2 py-1 text-[11px] font-bold text-[#FAF3E0] lg:gap-1.5 lg:px-3 lg:py-1.5 lg:text-xs"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5" />
                Đã sao chép
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Chép mã
              </>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenCodeModal}
            className="retro-btn-sm inline-flex items-center gap-1 bg-[#4D3D8A] px-2 py-1 text-[11px] font-bold text-[#FAF3E0] lg:gap-1.5 lg:px-3 lg:py-1.5 lg:text-xs"
          >
            <Download className="h-3.5 w-3.5" />
            Nhập mã
          </button>

          <button
            type="button"
            onClick={onReset}
            className="retro-btn-sm inline-flex items-center gap-1 bg-[#131129] px-2 py-1 text-[11px] font-bold text-[#FAF3E0] lg:gap-1.5 lg:px-3 lg:py-1.5 lg:text-xs"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại
          </button>
        </div>
      </div>
    </section>
  );
}

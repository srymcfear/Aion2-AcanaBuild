import { assetUrl } from "../lib/assetUrl";
import type { Skill } from "../types/skills";

interface SkillIconProps {
  skill: Skill;
  level?: number;
  isMaxed?: boolean;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES = {
  sm: "h-10 w-10",
  md: "h-12 w-12",
  lg: "h-14 w-14",
};

export function SkillIcon({
  skill,
  level,
  isMaxed = false,
  size = "md",
}: SkillIconProps) {
  const localSrc = skill.image.local_path ? assetUrl(skill.image.local_path) : null;
  const initials = skill.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className={`relative shrink-0 ${SIZE_CLASSES[size]}`}>
      <div className="flex h-full w-full items-center justify-center overflow-hidden border-2 border-[#16132B] bg-[#131129] shadow-[2px_2px_0_#16132B]">
        {localSrc ? (
          <img
            src={localSrc}
            alt={skill.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="font-pixel text-[10px] text-[#F4E7CC]">
            {initials}
          </span>
        )}
      </div>

      {level !== undefined && (
        <span
          className={`font-pixel absolute -right-1.5 -bottom-1.5 border-2 border-[#16132B] px-1 py-0.5 text-[9px] leading-none shadow-[2px_2px_0_#16132B] ${
            isMaxed
              ? "bg-[#E87A35] text-[#16132B]"
              : "bg-[#131129] text-[#38C6B8]"
          }`}
        >
          LV.{level}
        </span>
      )}
    </div>
  );
}

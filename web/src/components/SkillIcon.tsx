import type { Skill } from "../types/skills";

interface SkillIconProps {
  skill: Skill;
  level?: number;
  isMaxed?: boolean;
  size?: "sm" | "md" | "lg";
}

const SIZE_CLASSES = {
  sm: "h-10 w-10 rounded-lg",
  md: "h-12 w-12 rounded-xl",
  lg: "h-14 w-14 rounded-xl",
};

export function SkillIcon({
  skill,
  level,
  isMaxed = false,
  size = "md",
}: SkillIconProps) {
  const localSrc = skill.image.local_path ? `/${skill.image.local_path}` : null;
  const initials = skill.name
    .split(" ")
    .slice(0, 2)
    .map((w) => w[0])
    .join("")
    .toUpperCase();

  return (
    <div className={`relative shrink-0 ${SIZE_CLASSES[size]}`}>
      <div
        className={`flex h-full w-full items-center justify-center overflow-hidden rounded-inherit border ${
          skill.category === "active"
            ? "border-amber-500/40 bg-slate-900"
            : "border-sky-500/40 bg-slate-900"
        } shadow-inner`}
      >
        {localSrc ? (
          <img
            src={localSrc}
            alt={skill.name}
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-xs font-bold tracking-wider text-slate-400">
            {initials}
          </span>
        )}
      </div>

      {level !== undefined && (
        <span
          className={`absolute -right-1.5 -bottom-1.5 rounded-md px-1.5 py-0.5 text-[11px] font-bold leading-none shadow-md ring-1 ${
            isMaxed
              ? "bg-amber-500 text-slate-950 ring-amber-300"
              : "bg-slate-950/95 text-amber-300 ring-amber-500/50"
          }`}
        >
          Lv.{level}
        </span>
      )}
    </div>
  );
}

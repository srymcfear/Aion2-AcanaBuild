import type { ClassSummary } from "../types/skills";

interface ClassSelectorProps {
  classes: ClassSummary[];
  selectedClass: string;
  onSelectClass: (classSlug: string) => void;
}

export function ClassSelector({
  classes,
  selectedClass,
  onSelectClass,
}: ClassSelectorProps) {
  return (
    <div
      className="flex flex-wrap gap-2"
      role="tablist"
      aria-label="Chọn Class AION 2"
    >
      {classes.map((cls) => {
        const isSelected = cls.class === selectedClass;
        return (
          <button
            key={cls.class}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelectClass(cls.class)}
            className={`retro-btn-sm font-retro px-3.5 py-1.5 text-xs font-bold uppercase tracking-wider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38C6B8] sm:text-sm ${
              isSelected
                ? "bg-[#E87A35] text-[#16132B]"
                : "bg-[#221D4A] text-[#F4E7CC] hover:bg-[#312A66] hover:text-white"
            }`}
          >
            {cls.class_name}
          </button>
        );
      })}
    </div>
  );
}

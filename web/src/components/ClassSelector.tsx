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
    <aside
      aria-label="Chọn Class AION 2"
      className="retro-window overflow-hidden xl:sticky xl:top-4"
    >
      <div className="border-b-2 border-[var(--retro-ink)] bg-[#4D3D8A] px-2.5 py-1.5 text-[#FAF3E0]">
        <span className="font-pixel text-[10px] tracking-wider">CLASS</span>
      </div>

      <div
        className="flex flex-wrap gap-1.5 p-2 xl:flex-col"
        role="tablist"
        aria-orientation="vertical"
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
              className={`retro-btn-sm font-retro px-2.5 py-1.5 text-left text-xs font-bold uppercase tracking-wider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38C6B8] xl:w-full ${
                isSelected
                  ? "bg-[#E87A35] text-[#16132B]"
                  : "bg-[var(--retro-input)] text-[var(--retro-text)] hover:bg-[var(--retro-surface-alt)]"
              }`}
            >
              {cls.class_name}
            </button>
          );
        })}
      </div>
    </aside>
  );
}

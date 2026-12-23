import { useEffect, useRef } from "react";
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
  const mobileBtnRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  useEffect(() => {
    const activeBtn = mobileBtnRefs.current[selectedClass];
    if (activeBtn && typeof activeBtn.scrollIntoView === "function") {
      activeBtn.scrollIntoView({
        behavior: "smooth",
        inline: "center",
        block: "nearest",
      });
    }
  }, [selectedClass]);

  return (
    <>
      <aside
        aria-label="Chọn Class AION 2"
        className="retro-window hidden overflow-hidden xl:sticky xl:top-[76px] xl:block"
      >
        <div className="border-b-2 border-[var(--retro-ink)] bg-[#4D3D8A] px-2.5 py-1.5 text-[#FAF3E0]">
          <span className="font-pixel text-[10px] tracking-wider">CLASS</span>
        </div>

        <div
          className="flex flex-col gap-1.5 p-2"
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
                className={`retro-btn-sm font-retro w-full px-2.5 py-1.5 text-left text-xs font-bold uppercase tracking-wider focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#38C6B8] ${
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

      <nav
        aria-label="Chọn nhanh Class"
        className="fixed inset-x-0 bottom-0 z-40 border-t-2 border-[var(--retro-ink)] bg-[var(--retro-surface)]/95 shadow-[0_-4px_16px_rgba(0,0,0,0.45)] backdrop-blur-md xl:hidden"
      >
        <div className="relative flex items-center">
          <span className="font-pixel shrink-0 border-r-2 border-[var(--retro-ink)] bg-[#4D3D8A] px-2.5 py-3.5 text-[9px] tracking-wider text-[#FAF3E0]">
            CLASS
          </span>

          <div
            role="tablist"
            aria-orientation="horizontal"
            className="no-scrollbar flex flex-1 snap-x snap-mandatory gap-2 overflow-x-auto scroll-smooth px-3 py-2"
            style={{ WebkitOverflowScrolling: "touch" }}
          >
            {classes.map((cls) => {
              const isSelected = cls.class === selectedClass;
              return (
                <button
                  key={cls.class}
                  ref={(el) => {
                    mobileBtnRefs.current[cls.class] = el;
                  }}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectClass(cls.class)}
                  className={`retro-btn-sm font-retro shrink-0 snap-center px-3.5 py-2 text-xs font-bold uppercase tracking-wider transition-transform ${
                    isSelected
                      ? "scale-[1.03] bg-[#E87A35] text-[#16132B]"
                      : "bg-[var(--retro-input)] text-[var(--retro-text)]"
                  }`}
                >
                  {cls.class_name}
                </button>
              );
            })}
          </div>
        </div>
      </nav>
    </>
  );
}

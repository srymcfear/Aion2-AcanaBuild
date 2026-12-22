import { Shield, Sparkles, Sword, Wand2 } from "lucide-react";
import type { ClassSummary } from "../types/skills";

interface ClassSelectorProps {
  classes: ClassSummary[];
  selectedClass: string;
  onSelectClass: (classSlug: string) => void;
}

function getClassIcon(slug: string) {
  switch (slug) {
    case "gladiator":
    case "templar":
    case "brawler":
      return <Shield className="h-4 w-4" />;
    case "assassin":
    case "ranger":
      return <Sword className="h-4 w-4" />;
    case "sorcerer":
    case "spiritmaster":
      return <Wand2 className="h-4 w-4" />;
    default:
      return <Sparkles className="h-4 w-4" />;
  }
}

export function ClassSelector({
  classes,
  selectedClass,
  onSelectClass,
}: ClassSelectorProps) {
  return (
    <div className="flex flex-wrap gap-2" role="tablist" aria-label="AION 2 Classes">
      {classes.map((cls) => {
        const isSelected = cls.class === selectedClass;
        return (
          <button
            key={cls.class}
            type="button"
            role="tab"
            aria-selected={isSelected}
            onClick={() => onSelectClass(cls.class)}
            className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
              isSelected
                ? "border-amber-400/70 bg-amber-500/15 text-amber-200 shadow-sm shadow-amber-500/10"
                : "border-slate-800 bg-slate-900/70 text-slate-300 hover:border-slate-700 hover:bg-slate-800/80 hover:text-white"
            }`}
          >
            <span className={isSelected ? "text-amber-400" : "text-slate-400"}>
              {getClassIcon(cls.class)}
            </span>
            <span>{cls.class_name}</span>
          </button>
        );
      })}
    </div>
  );
}

import { Check, Search, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  ACTIVE_MAX_SLOTS,
  ACTIVE_MIN_SLOTS,
  PASSIVE_TARGET_SLOTS,
} from "../lib/skillCalc";
import type { Skill } from "../types/skills";
import { SkillIcon } from "./SkillIcon";

interface SkillPickerProps {
  open: boolean;
  initialTab: "active" | "passive";
  classNameLabel: string;
  activeSkills: Skill[];
  passiveSkills: Skill[];
  selectedActiveSlugs: string[];
  selectedPassiveSlugs: string[];
  lang: "vi" | "en";
  viDescriptions: Record<string, string>;
  onToggleActive: (slug: string) => void;
  onTogglePassive: (slug: string) => void;
  onClose: () => void;
}

export function SkillPicker({
  open,
  initialTab,
  classNameLabel,
  activeSkills,
  passiveSkills,
  selectedActiveSlugs,
  selectedPassiveSlugs,
  lang,
  viDescriptions,
  onToggleActive,
  onTogglePassive,
  onClose,
}: SkillPickerProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [tab, setTab] = useState<"active" | "passive">(initialTab);
  const [query, setQuery] = useState("");

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab, open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      setQuery("");
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const skills = tab === "active" ? activeSkills : passiveSkills;
  const selectedSlugs = tab === "active" ? selectedActiveSlugs : selectedPassiveSlugs;
  const maxSlots = tab === "active" ? ACTIVE_MAX_SLOTS : PASSIVE_TARGET_SLOTS;
  const onToggle = tab === "active" ? onToggleActive : onTogglePassive;

  const filtered = skills.filter((s) =>
    s.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <dialog
      ref={dialogRef}
      className="retro-dialog"
      aria-labelledby="skill-picker-title"
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => {
        if (e.target === dialogRef.current) {
          onClose();
        }
      }}
    >
      <div className="retro-window flex max-h-[85vh] flex-col overflow-hidden">
        {/* Retro OS Title Bar */}
        <div className="flex items-center justify-between border-b-2 border-[var(--retro-ink)] bg-[#4D3D8A] px-3.5 py-2 text-[#FAF3E0]">
          <h2
            id="skill-picker-title"
            className="font-retro text-sm font-bold uppercase tracking-wider"
          >
            Chọn Kỹ Năng — {classNameLabel}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng cửa sổ chọn kỹ năng"
            className="flex h-5 w-5 items-center justify-center border border-[var(--retro-ink)] bg-[#E87A35] text-[#16132B] hover:bg-[#FAF3E0]"
          >
            <X className="h-3.5 w-3.5 stroke-[3]" />
          </button>
        </div>

        {/* Controls Bar */}
        <div className="flex flex-col gap-3 border-b-2 border-[var(--retro-ink)] bg-[var(--retro-surface-alt)] p-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setTab("active")}
              className={`retro-btn-sm font-retro px-3 py-1.5 text-xs font-bold uppercase ${
                tab === "active"
                  ? "bg-[#4D3D8A] text-[#FAF3E0]"
                  : "bg-[var(--retro-surface)] text-[var(--retro-text)]"
              }`}
            >
              Active ({selectedActiveSlugs.length}/{ACTIVE_MAX_SLOTS})
            </button>
            <button
              type="button"
              onClick={() => setTab("passive")}
              className={`retro-btn-sm font-retro px-3 py-1.5 text-xs font-bold uppercase ${
                tab === "passive"
                  ? "bg-[#1D9A95] text-[#FAF3E0]"
                  : "bg-[var(--retro-surface)] text-[var(--retro-text)]"
              }`}
            >
              Passive ({selectedPassiveSlugs.length}/{PASSIVE_TARGET_SLOTS})
            </button>
          </div>

          <div className="relative flex-1 sm:max-w-xs">
            <Search className="pointer-events-none absolute top-1/2 left-2.5 h-4 w-4 -translate-y-1/2 text-[var(--retro-text-muted)]" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Tìm tên kỹ năng..."
              className="w-full border-2 border-[var(--retro-ink)] bg-[var(--retro-input)] py-1.5 pr-3 pl-8 text-xs font-medium text-[var(--retro-text)] placeholder:text-[var(--retro-text-muted)] focus:outline-2 focus:outline-[#23A39F]"
            />
          </div>
        </div>

        {/* Skill Grid */}
        <div className="grid flex-1 grid-cols-1 gap-2.5 overflow-y-auto bg-[var(--retro-surface)] p-3.5 sm:grid-cols-2">
          {filtered.map((skill) => {
            const isSelected = selectedSlugs.includes(skill.slug);
            const isFull = !isSelected && selectedSlugs.length >= maxSlots;
            const desc =
              lang === "vi"
                ? viDescriptions[skill.slug] ?? skill.description
                : skill.description;

            return (
              <button
                key={skill.slug}
                type="button"
                disabled={isFull}
                onClick={() => onToggle(skill.slug)}
                className={`flex w-full items-center gap-3 border-2 border-[var(--retro-ink)] p-2.5 text-left transition-all ${
                  isSelected
                    ? "bg-[#4D3D8A]/35 shadow-[3px_3px_0_var(--retro-ink)]"
                    : isFull
                      ? "cursor-not-allowed bg-[var(--retro-surface-alt)]/50 opacity-45"
                      : "bg-[var(--retro-input)] hover:bg-[var(--retro-surface-alt)] hover:shadow-[2px_2px_0_var(--retro-ink)]"
                }`}
              >
                <SkillIcon skill={skill} size="sm" />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-retro truncate text-sm font-bold text-[var(--retro-text)]">
                      {skill.name}
                    </span>
                    {skill.unlock_level !== null && (
                      <span className="font-pixel shrink-0 text-[9px] text-[#38C6B8]">
                        LV.{skill.unlock_level}
                      </span>
                    )}
                  </div>
                  {desc && (
                    <p className="mt-0.5 line-clamp-2 text-[11px] leading-snug text-[var(--retro-text-muted)]">
                      {desc}
                    </p>
                  )}
                </div>
                <div
                  className={`flex h-5 w-5 shrink-0 items-center justify-center border-2 border-[var(--retro-ink)] ${
                    isSelected
                      ? "bg-[#E87A35] text-[#16132B]"
                      : "bg-[var(--retro-surface)]"
                  }`}
                >
                  {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                </div>
              </button>
            );
          })}

          {filtered.length === 0 && (
            <p className="col-span-full py-8 text-center text-xs font-medium text-[var(--retro-text-muted)]">
              Không tìm thấy kỹ năng khớp &ldquo;{query}&rdquo;.
            </p>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between border-t-2 border-[var(--retro-ink)] bg-[var(--retro-surface-alt)] px-3.5 py-2.5">
          <span className="text-xs font-medium text-[var(--retro-text-muted)]">
            Active: {ACTIVE_MIN_SLOTS}–{ACTIVE_MAX_SLOTS} · Passive: {PASSIVE_TARGET_SLOTS}
          </span>
          <button
            type="button"
            onClick={onClose}
            className="retro-btn-sm font-retro bg-[#23A39F] px-4 py-1.5 text-xs font-bold uppercase text-[#FAF3E0]"
          >
            Xong
          </button>
        </div>
      </div>
    </dialog>
  );
}

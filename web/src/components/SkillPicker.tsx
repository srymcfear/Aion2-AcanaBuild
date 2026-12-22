import { Check, Search, Zap, ShieldCheck } from "lucide-react";
import { useState } from "react";
import {
  ACTIVE_MAX_SLOTS,
  ACTIVE_MIN_SLOTS,
  PASSIVE_TARGET_SLOTS,
} from "../lib/skillCalc";
import type { Skill } from "../types/skills";
import { SkillIcon } from "./SkillIcon";

interface SkillPickerProps {
  activeSkills: Skill[];
  passiveSkills: Skill[];
  selectedActiveSlugs: string[];
  selectedPassiveSlugs: string[];
  onToggleActive: (slug: string) => void;
  onTogglePassive: (slug: string) => void;
}

export function SkillPicker({
  activeSkills,
  passiveSkills,
  selectedActiveSlugs,
  selectedPassiveSlugs,
  onToggleActive,
  onTogglePassive,
}: SkillPickerProps) {
  const [tab, setTab] = useState<"active" | "passive">("active");
  const [query, setQuery] = useState("");

  const skills = tab === "active" ? activeSkills : passiveSkills;
  const selectedSlugs = tab === "active" ? selectedActiveSlugs : selectedPassiveSlugs;
  const maxSlots = tab === "active" ? ACTIVE_MAX_SLOTS : PASSIVE_TARGET_SLOTS;
  const onToggle = tab === "active" ? onToggleActive : onTogglePassive;

  const filtered = skills.filter((s) =>
    s.name.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const activeOk =
    selectedActiveSlugs.length >= ACTIVE_MIN_SLOTS &&
    selectedActiveSlugs.length <= ACTIVE_MAX_SLOTS;
  const passiveOk = selectedPassiveSlugs.length === PASSIVE_TARGET_SLOTS;

  return (
    <aside className="flex flex-col rounded-2xl border border-slate-800/90 bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-sm font-semibold tracking-wide text-slate-200 uppercase">
          Select Skills
        </h2>
        <div className="flex items-center gap-2 text-xs">
          <span
            className={`rounded-md px-2 py-0.5 font-medium ${
              activeOk
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                : "bg-amber-500/15 text-amber-300 ring-1 ring-amber-500/30"
            }`}
          >
            Active {selectedActiveSlugs.length}/{ACTIVE_MAX_SLOTS}
          </span>
          <span
            className={`rounded-md px-2 py-0.5 font-medium ${
              passiveOk
                ? "bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-500/30"
                : "bg-sky-500/15 text-sky-300 ring-1 ring-sky-500/30"
            }`}
          >
            Passive {selectedPassiveSlugs.length}/{PASSIVE_TARGET_SLOTS}
          </span>
        </div>
      </div>

      {/* Category Switch */}
      <div className="mb-3 grid grid-cols-2 gap-1.5 rounded-xl bg-slate-950/80 p-1 ring-1 ring-slate-800">
        <button
          type="button"
          onClick={() => setTab("active")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
            tab === "active"
              ? "bg-amber-500/20 text-amber-200 ring-1 ring-amber-500/40"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <Zap className="h-3.5 w-3.5" />
          Active ({ACTIVE_MIN_SLOTS}–{ACTIVE_MAX_SLOTS})
        </button>
        <button
          type="button"
          onClick={() => setTab("passive")}
          className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition-all ${
            tab === "passive"
              ? "bg-sky-500/20 text-sky-200 ring-1 ring-sky-500/40"
              : "text-slate-400 hover:text-slate-200"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" />
          Passive ({PASSIVE_TARGET_SLOTS})
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Search ${tab} skills...`}
          className="w-full rounded-xl border border-slate-800 bg-slate-950/90 py-2 pr-3 pl-9 text-sm text-slate-100 placeholder:text-slate-500 focus:border-amber-500/60 focus:outline-none focus:ring-1 focus:ring-amber-500/40"
        />
      </div>

      {/* Skill List */}
      <div className="flex max-h-[540px] flex-col gap-2 overflow-y-auto pr-1">
        {filtered.map((skill) => {
          const isSelected = selectedSlugs.includes(skill.slug);
          const isFull = !isSelected && selectedSlugs.length >= maxSlots;

          return (
            <button
              key={skill.slug}
              type="button"
              disabled={isFull}
              onClick={() => onToggle(skill.slug)}
              title={skill.description ?? skill.name}
              className={`group flex w-full items-center gap-3 rounded-xl border p-2.5 text-left transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 ${
                isSelected
                  ? tab === "active"
                    ? "border-amber-500/60 bg-amber-500/10"
                    : "border-sky-500/60 bg-sky-500/10"
                  : isFull
                    ? "cursor-not-allowed border-slate-800/50 bg-slate-900/30 opacity-45"
                    : "border-slate-800/80 bg-slate-950/50 hover:border-slate-700 hover:bg-slate-800/60"
              }`}
            >
              <SkillIcon skill={skill} size="sm" />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-medium text-slate-100">
                    {skill.name}
                  </span>
                  {skill.unlock_level !== null && (
                    <span className="shrink-0 text-[11px] text-slate-400">
                      Lv.{skill.unlock_level}
                    </span>
                  )}
                </div>
                {skill.description && (
                  <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
                    {skill.description}
                  </p>
                )}
              </div>
              <div
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                  isSelected
                    ? tab === "active"
                      ? "border-amber-400 bg-amber-500 text-slate-950"
                      : "border-sky-400 bg-sky-500 text-slate-950"
                    : "border-slate-700 bg-slate-900"
                }`}
              >
                {isSelected && <Check className="h-3.5 w-3.5 stroke-[3]" />}
              </div>
            </button>
          );
        })}

        {filtered.length === 0 && (
          <p className="py-6 text-center text-sm text-slate-500">
            No {tab} skills match &ldquo;{query}&rdquo;.
          </p>
        )}
      </div>
    </aside>
  );
}

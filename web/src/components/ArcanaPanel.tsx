import { Minus, Plus, Sparkles, X } from "lucide-react";
import {
  ARCANA_SLOT_LABELS,
  ARCANA_SLOTS,
  getAllowedSkillsForArcanaSlot,
  sanitizePoints,
} from "../lib/skillCalc";
import type {
  ArcanaCard,
  ArcanaData,
  ArcanaSlot,
  EquippedArcanaSlot,
  Skill,
} from "../types/skills";

interface ArcanaPanelProps {
  arcanaData: ArcanaData;
  classSlug: string;
  classSkills: Skill[];
  loadout: Record<ArcanaSlot, EquippedArcanaSlot>;
  onChangeSlot: (slot: ArcanaSlot, next: EquippedArcanaSlot) => void;
}

const GRADE_BORDER: Record<string, string> = {
  Unique: "border-amber-400/70 shadow-amber-500/10",
  Epic: "border-violet-400/70 shadow-violet-500/10",
  Rare: "border-sky-400/70 shadow-sky-500/10",
  Common: "border-slate-600/80",
};

const GRADE_BADGE: Record<string, string> = {
  Unique: "bg-amber-500/20 text-amber-300 ring-amber-500/40",
  Epic: "bg-violet-500/20 text-violet-300 ring-violet-500/40",
  Rare: "bg-sky-500/20 text-sky-300 ring-sky-500/40",
  Common: "bg-slate-700/60 text-slate-300 ring-slate-600",
};

export function ArcanaPanel({
  arcanaData,
  classSlug,
  classSkills,
  loadout,
  onChangeSlot,
}: ArcanaPanelProps) {
  const equippedCount = ARCANA_SLOTS.filter((s) => loadout[s]?.cardId).length;

  return (
    <section
      aria-labelledby="arcana-panel-heading"
      className="rounded-2xl border border-violet-500/25 bg-slate-900/70 p-4 shadow-lg backdrop-blur-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-violet-400" />
          <h2
            id="arcana-panel-heading"
            className="text-sm font-semibold uppercase tracking-wider text-violet-200"
          >
            6 Arcana Cards ({equippedCount}/6)
          </h2>
        </div>
        <span className="text-xs text-slate-400">
          Chọn thẻ &amp; skill cộng điểm — tự động cộng vào ô Arcana (+) của skill
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {ARCANA_SLOTS.map((slot) => {
          const cards = arcanaData.cards_by_slot[slot] ?? [];
          const equipped = loadout[slot];
          const selectedCard: ArcanaCard | undefined = cards.find(
            (c) => c.id === equipped?.cardId,
          );
          const { skills: allowedSkills, isFilteredByMeta } =
            getAllowedSkillsForArcanaSlot(arcanaData, classSlug, slot, classSkills);

          const imgPath = selectedCard?.image.local_path
            ? `/${selectedCard.image.local_path}`
            : null;

          return (
            <div
              key={slot}
              className={`flex flex-col gap-2.5 rounded-xl border bg-slate-950/80 p-3 transition-all ${
                selectedCard
                  ? GRADE_BORDER[selectedCard.grade] ?? "border-slate-700"
                  : "border-slate-800/90"
              }`}
            >
              {/* Slot Header */}
              <div className="flex items-center justify-between gap-1">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  {ARCANA_SLOT_LABELS[slot]}
                </span>
                {selectedCard ? (
                  <div className="flex items-center gap-1">
                    <span
                      className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ring-1 ${
                        GRADE_BADGE[selectedCard.grade] ?? GRADE_BADGE.Common
                      }`}
                    >
                      {selectedCard.grade}
                    </span>
                    <button
                      type="button"
                      aria-label={`Clear ${ARCANA_SLOT_LABELS[slot]}`}
                      onClick={() =>
                        onChangeSlot(slot, {
                          slot,
                          cardId: null,
                          skillSlug: null,
                          points: 0,
                        })
                      }
                      className="rounded p-0.5 text-slate-500 hover:bg-slate-800 hover:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ) : (
                  <span className="text-[10px] text-slate-500">Empty</span>
                )}
              </div>

              {/* Full Card Image Showcase */}
              <div className="relative flex h-44 w-full items-center justify-center overflow-hidden rounded-xl border border-slate-800/90 bg-slate-900/70 p-1.5">
                {imgPath ? (
                  <img
                    src={imgPath}
                    alt={selectedCard?.name ?? slot}
                    className="h-full w-full object-contain drop-shadow-md"
                  />
                ) : (
                  <div className="flex flex-col items-center gap-1.5 text-slate-600">
                    <Sparkles className="h-6 w-6" />
                    <span className="text-[11px]">Chưa chọn thẻ</span>
                  </div>
                )}

                {selectedCard && equipped?.skillSlug && (
                  <span
                    className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-slate-400/60 bg-slate-950/90 px-2.5 py-0.5 text-xs font-extrabold text-white shadow-lg"
                    title="Điểm cộng skill từ thẻ Arcana"
                  >
                    +{equipped.points ?? 0}
                  </span>
                )}
              </div>

              {/* Card Selector & Set Info */}
              <div>
                <select
                  aria-label={`${ARCANA_SLOT_LABELS[slot]} card`}
                  value={equipped?.cardId ?? ""}
                  onChange={(e) => {
                    const nextCardId = e.target.value || null;
                    onChangeSlot(slot, {
                      slot,
                      cardId: nextCardId,
                      skillSlug: nextCardId ? equipped?.skillSlug ?? null : null,
                      points: nextCardId ? equipped?.points || 1 : 0,
                    });
                  }}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 focus:border-violet-400 focus:outline-none"
                >
                  <option value="">-- Chọn {ARCANA_SLOT_LABELS[slot]} --</option>
                  {cards.map((card) => (
                    <option key={card.id} value={card.id}>
                      {card.name} ({card.grade})
                    </option>
                  ))}
                </select>
                {selectedCard?.set && (
                  <p className="mt-1 truncate text-[10px] text-violet-300/90">
                    Set: {selectedCard.set}
                  </p>
                )}
              </div>

              {/* Skill Bonus Selector */}
              <div className="space-y-1.5 border-t border-slate-800/80 pt-2">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>Skill cộng điểm</span>
                  {isFilteredByMeta && (
                    <span className="text-violet-400" title="Filtered by metabot.gg class pool">
                      Pool ({allowedSkills.length})
                    </span>
                  )}
                </div>
                <select
                  aria-label={`${ARCANA_SLOT_LABELS[slot]} skill bonus`}
                  disabled={!selectedCard}
                  value={equipped?.skillSlug ?? ""}
                  onChange={(e) =>
                    onChangeSlot(slot, {
                      ...equipped,
                      slot,
                      skillSlug: e.target.value || null,
                      points: e.target.value ? equipped?.points || 1 : 0,
                    })
                  }
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus:border-violet-400 focus:outline-none"
                >
                  <option value="">-- Chọn Skill --</option>
                  {allowedSkills.map((skill) => (
                    <option key={skill.slug} value={skill.slug}>
                      {skill.name} ({skill.category})
                    </option>
                  ))}
                </select>

                {/* Points (+0..+4) */}
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[11px] font-medium text-violet-300">
                    Điểm (+)
                  </span>
                  <div className="flex items-center overflow-hidden rounded-lg border border-violet-500/35 bg-slate-900">
                    <button
                      type="button"
                      disabled={!selectedCard || !equipped?.skillSlug}
                      aria-label={`Decrease ${ARCANA_SLOT_LABELS[slot]} points`}
                      onClick={() =>
                        onChangeSlot(slot, {
                          ...equipped,
                          slot,
                          points: sanitizePoints((equipped?.points ?? 0) - 1, 4),
                        })
                      }
                      className="px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35"
                    >
                      <Minus className="h-3 w-3" />
                    </button>
                    <input
                      type="number"
                      min={0}
                      max={4}
                      disabled={!selectedCard || !equipped?.skillSlug}
                      value={equipped?.points ?? 0}
                      aria-label={`${ARCANA_SLOT_LABELS[slot]} bonus points`}
                      onChange={(e) =>
                        onChangeSlot(slot, {
                          ...equipped,
                          slot,
                          points: sanitizePoints(Number(e.target.value), 4),
                        })
                      }
                      className="w-9 bg-transparent py-0.5 text-center text-xs font-bold text-violet-200 disabled:opacity-35 focus:outline-none"
                    />
                    <button
                      type="button"
                      disabled={!selectedCard || !equipped?.skillSlug}
                      aria-label={`Increase ${ARCANA_SLOT_LABELS[slot]} points`}
                      onClick={() =>
                        onChangeSlot(slot, {
                          ...equipped,
                          slot,
                          points: sanitizePoints((equipped?.points ?? 0) + 1, 4),
                        })
                      }
                      className="px-2 py-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35"
                    >
                      <Plus className="h-3 w-3" />
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

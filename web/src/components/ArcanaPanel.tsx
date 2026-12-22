import { Minus, Plus, Sparkles, X } from "lucide-react";
import {
  ARCANA_SLOT_LABELS,
  ARCANA_SLOTS,
  createEmptyArcanaOptions,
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
      className="rounded-2xl border border-amber-500/25 bg-slate-900/70 p-4 shadow-lg backdrop-blur-sm"
    >
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h2
            id="arcana-panel-heading"
            className="text-sm font-semibold uppercase tracking-wider text-amber-200"
          >
            6 Unique Arcana Cards ({equippedCount}/6)
          </h2>
        </div>
        <span className="text-xs text-slate-400">
          Mỗi thẻ Unique có 4 slot skill — tự động cộng vào ô Arcana (Auto)
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        {ARCANA_SLOTS.map((slot) => {
          const uniqueCards = (arcanaData.cards_by_slot[slot] ?? []).filter(
            (c) => c.grade === "Unique",
          );
          const equipped = loadout[slot];
          const selectedCard: ArcanaCard | undefined = uniqueCards.find(
            (c) => c.id === equipped?.cardId,
          );
          const { skills: allowedSkills, isFilteredByMeta } =
            getAllowedSkillsForArcanaSlot(arcanaData, classSlug, slot, classSkills);

          const imgPath = selectedCard?.image.local_path
            ? `/${selectedCard.image.local_path}`
            : null;

          const totalCardPoints = (equipped?.options ?? []).reduce(
            (sum, o) => sum + (o.skillSlug ? sanitizePoints(o.points, 4) : 0),
            0,
          );

          const updateOption = (
            optIndex: number,
            patch: { skillSlug?: string | null; points?: number },
          ) => {
            const nextOptions = equipped.options.map((opt, idx) =>
              idx === optIndex ? { ...opt, ...patch } : opt,
            );
            onChangeSlot(slot, {
              ...equipped,
              slot,
              options: nextOptions,
            });
          };

          return (
            <div
              key={slot}
              className={`flex flex-col gap-2.5 rounded-xl border bg-slate-950/80 p-3 transition-all ${
                selectedCard
                  ? "border-amber-400/70 shadow-sm shadow-amber-500/10"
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
                    <span className="rounded bg-amber-500/20 px-1.5 py-0.5 text-[10px] font-semibold text-amber-300 ring-1 ring-amber-500/40">
                      Unique
                    </span>
                    <button
                      type="button"
                      aria-label={`Clear ${ARCANA_SLOT_LABELS[slot]}`}
                      onClick={() =>
                        onChangeSlot(slot, {
                          slot,
                          cardId: null,
                          options: createEmptyArcanaOptions(),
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

                {selectedCard && (
                  <span
                    className="absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full border border-slate-400/60 bg-slate-950/90 px-2.5 py-0.5 text-xs font-extrabold text-white shadow-lg"
                    title="Tổng điểm cộng từ 4 slot của thẻ"
                  >
                    +{totalCardPoints}
                  </span>
                )}
              </div>

              {/* Unique Card Selector */}
              <div>
                <select
                  aria-label={`${ARCANA_SLOT_LABELS[slot]} card`}
                  value={equipped?.cardId ?? ""}
                  onChange={(e) => {
                    const nextCardId = e.target.value || null;
                    onChangeSlot(slot, {
                      slot,
                      cardId: nextCardId,
                      options: nextCardId
                        ? equipped?.options ?? createEmptyArcanaOptions()
                        : createEmptyArcanaOptions(),
                    });
                  }}
                  className="w-full rounded-lg border border-slate-800 bg-slate-900 px-2 py-1.5 text-xs text-slate-100 focus:border-amber-400 focus:outline-none"
                >
                  <option value="">-- Chọn {ARCANA_SLOT_LABELS[slot]} --</option>
                  {uniqueCards.map((card) => (
                    <option key={card.id} value={card.id}>
                      {card.name}
                    </option>
                  ))}
                </select>
                {selectedCard?.set && (
                  <p className="mt-1 truncate text-[10px] text-amber-300/90">
                    Set: {selectedCard.set}
                  </p>
                )}
              </div>

              {/* 4 Skill Option Slots */}
              <div className="space-y-1.5 border-t border-slate-800/80 pt-2">
                <div className="flex items-center justify-between text-[10px] text-slate-400">
                  <span>4 Skill Options</span>
                  {isFilteredByMeta && (
                    <span className="text-violet-400" title="Filtered by metabot.gg class pool">
                      Pool ({allowedSkills.length})
                    </span>
                  )}
                </div>

                {(equipped?.options ?? createEmptyArcanaOptions()).map((opt, idx) => (
                  <div key={idx} className="flex items-center gap-1">
                    <select
                      aria-label={`${ARCANA_SLOT_LABELS[slot]} skill slot ${idx + 1}`}
                      disabled={!selectedCard}
                      value={opt.skillSlug ?? ""}
                      onChange={(e) => {
                        const slug = e.target.value || null;
                        updateOption(idx, {
                          skillSlug: slug,
                          points: slug ? opt.points || 1 : 0,
                        });
                      }}
                      className="min-w-0 flex-1 rounded-md border border-slate-800 bg-slate-900 px-1.5 py-1 text-[11px] text-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus:border-violet-400 focus:outline-none"
                    >
                      <option value="">#{idx + 1} Skill...</option>
                      {allowedSkills.map((skill) => (
                        <option key={skill.slug} value={skill.slug}>
                          {skill.name}
                        </option>
                      ))}
                    </select>

                    <div className="flex shrink-0 items-center overflow-hidden rounded-md border border-violet-500/35 bg-slate-900">
                      <button
                        type="button"
                        disabled={!selectedCard || !opt.skillSlug}
                        aria-label={`Decrease ${ARCANA_SLOT_LABELS[slot]} slot ${idx + 1}`}
                        onClick={() =>
                          updateOption(idx, {
                            points: sanitizePoints(opt.points - 1, 4),
                          })
                        }
                        className="px-1 py-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35"
                      >
                        <Minus className="h-2.5 w-2.5" />
                      </button>
                      <span className="w-5 text-center text-[11px] font-bold text-violet-200">
                        {opt.points}
                      </span>
                      <button
                        type="button"
                        disabled={!selectedCard || !opt.skillSlug}
                        aria-label={`Increase ${ARCANA_SLOT_LABELS[slot]} slot ${idx + 1}`}
                        onClick={() =>
                          updateOption(idx, {
                            points: sanitizePoints(opt.points + 1, 4),
                          })
                        }
                        className="px-1 py-1 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35"
                      >
                        <Plus className="h-2.5 w-2.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

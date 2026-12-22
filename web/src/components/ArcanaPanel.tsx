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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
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
              className={`relative flex h-[430px] flex-col justify-between overflow-hidden rounded-2xl border bg-slate-950 transition-all ${
                selectedCard
                  ? "border-amber-400/75 shadow-lg shadow-amber-500/10"
                  : "border-slate-800/90"
              }`}
            >
              {/* Full-Bleed Background Image */}
              {imgPath ? (
                <img
                  src={imgPath}
                  alt={selectedCard?.name ?? slot}
                  className="pointer-events-none absolute inset-0 h-full w-full object-contain object-top pt-2 transition-transform duration-300"
                />
              ) : (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-32 text-slate-600">
                  <Sparkles className="h-8 w-8 opacity-50" />
                  <span className="mt-1.5 text-xs font-medium">Chưa chọn thẻ</span>
                </div>
              )}

              {/* Subtle Top Header Overlay */}
              <div className="relative z-10 flex items-center justify-between bg-gradient-to-b from-slate-950/90 via-slate-950/50 to-transparent px-3 pt-2.5 pb-6">
                <div className="flex items-center gap-1.5">
                  <span className="rounded-md bg-slate-950/80 px-2 py-0.5 text-xs font-bold uppercase tracking-wider text-slate-100 ring-1 ring-white/10">
                    {ARCANA_SLOT_LABELS[slot]}
                  </span>
                  {selectedCard && (
                    <span className="rounded-md bg-amber-500/25 px-1.5 py-0.5 text-[10px] font-bold text-amber-200 ring-1 ring-amber-400/50">
                      Unique
                    </span>
                  )}
                </div>

                {selectedCard && (
                  <div className="flex items-center gap-1.5">
                    <span
                      className="rounded-full border border-amber-400/60 bg-slate-950/90 px-2 py-0.5 text-[11px] font-extrabold text-amber-300 shadow"
                      title="Tổng điểm cộng từ 4 slot của thẻ"
                    >
                      +{totalCardPoints}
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
                      className="rounded-md bg-slate-950/80 p-1 text-slate-400 ring-1 ring-white/10 hover:text-rose-400"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
              </div>

              {/* Bottom ~40% Info & Controls Overlay */}
              <div className="relative z-10 flex h-[43%] min-h-[182px] flex-col justify-between border-t border-white/10 bg-slate-950/85 p-2.5 backdrop-blur-md">
                {/* Card Selector + Set */}
                <div className="flex items-center gap-2">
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
                    className="min-w-0 flex-1 rounded-lg border border-slate-700/80 bg-slate-900/95 px-2 py-1 text-xs font-medium text-slate-100 focus:border-amber-400 focus:outline-none"
                  >
                    <option value="">-- Chọn {ARCANA_SLOT_LABELS[slot]} --</option>
                    {uniqueCards.map((card) => (
                      <option key={card.id} value={card.id}>
                        {card.name}
                      </option>
                    ))}
                  </select>
                  {isFilteredByMeta && (
                    <span
                      className="shrink-0 rounded bg-violet-500/20 px-1.5 py-0.5 text-[10px] font-medium text-violet-300 ring-1 ring-violet-500/30"
                      title="Filtered by metabot.gg class pool"
                    >
                      {allowedSkills.length} skills
                    </span>
                  )}
                </div>

                {/* 4 Skill Option Rows */}
                <div className="grid grid-cols-1 gap-1">
                  {(equipped?.options ?? createEmptyArcanaOptions()).map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-1.5">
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
                        className="min-w-0 flex-1 rounded-md border border-slate-800 bg-slate-900/90 px-2 py-0.5 text-[11px] text-slate-100 disabled:cursor-not-allowed disabled:opacity-40 focus:border-violet-400 focus:outline-none"
                      >
                        <option value="">#{idx + 1} Chọn skill...</option>
                        {allowedSkills.map((skill) => (
                          <option key={skill.slug} value={skill.slug}>
                            {skill.name}
                          </option>
                        ))}
                      </select>

                      <div className="flex shrink-0 items-center overflow-hidden rounded-md border border-violet-500/40 bg-slate-900/95">
                        <button
                          type="button"
                          disabled={!selectedCard || !opt.skillSlug}
                          aria-label={`Decrease ${ARCANA_SLOT_LABELS[slot]} slot ${idx + 1}`}
                          onClick={() =>
                            updateOption(idx, {
                              points: sanitizePoints(opt.points - 1, 4),
                            })
                          }
                          className="px-1.5 py-0.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35"
                        >
                          <Minus className="h-2.5 w-2.5" />
                        </button>
                        <span className="w-5 text-center text-[11px] font-bold text-violet-200">
                          +{opt.points}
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
                          className="px-1.5 py-0.5 text-slate-400 hover:bg-slate-800 hover:text-white disabled:opacity-35"
                        >
                          <Plus className="h-2.5 w-2.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

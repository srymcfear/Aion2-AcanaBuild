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
      className="rounded-2xl border border-amber-500/20 bg-slate-900/50 p-3.5 shadow-xl backdrop-blur-sm"
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h2
            id="arcana-panel-heading"
            className="font-arcana text-xs font-bold uppercase tracking-[0.14em] text-amber-200 sm:text-sm"
          >
            6 Unique Arcana Cards ({equippedCount}/6)
          </h2>
        </div>
        <span className="text-[11px] text-slate-400">
          4 slot skill / thẻ · tự động cộng vào Arcana (Auto)
        </span>
      </div>

      {/* 6 cards on 1 row on desktop */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {ARCANA_SLOTS.map((slot) => {
          const uniqueCards = (arcanaData.cards_by_slot[slot] ?? []).filter(
            (c) => c.grade === "Unique",
          );
          const equipped = loadout[slot];
          const selectedCard: ArcanaCard | undefined = uniqueCards.find(
            (c) => c.id === equipped?.cardId,
          );
          const { skills: allowedSkills } = getAllowedSkillsForArcanaSlot(
            arcanaData,
            classSlug,
            slot,
            classSkills,
          );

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

          const slotLabel = ARCANA_SLOT_LABELS[slot];

          return (
            <article
              key={slot}
              className={`arcana-card group relative flex h-[332px] flex-col justify-between overflow-hidden rounded-2xl bg-[#080a10] transition-all duration-300 ${
                selectedCard
                  ? "ring-1 ring-amber-400/70 shadow-[0_8px_24px_-8px_rgba(245,158,11,0.3)] hover:ring-amber-300 hover:shadow-[0_12px_32px_-8px_rgba(245,158,11,0.45)]"
                  : "ring-1 ring-slate-700/70 hover:ring-amber-500/40"
              }`}
            >
              {/* Full-bleed Background Artwork */}
              {imgPath ? (
                <img
                  src={imgPath}
                  alt={selectedCard?.name ?? slotLabel}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
              ) : (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_35%,rgba(245,158,11,0.09),transparent_62%)] pb-24">
                  <svg
                    aria-hidden="true"
                    width="44"
                    height="64"
                    viewBox="0 0 64 92"
                    className="text-amber-300/20"
                    fill="none"
                  >
                    <path
                      d="M32 4 L58 46 L32 88 L6 46 Z"
                      stroke="currentColor"
                      strokeWidth="1.4"
                    />
                    <path
                      d="M32 16 L49 46 L32 76 L15 46 Z"
                      stroke="currentColor"
                      strokeWidth="1"
                    />
                    <circle cx="32" cy="46" r="4" stroke="currentColor" strokeWidth="1.4" />
                  </svg>
                  <span className="font-arcana mt-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-amber-200/35">
                    {slotLabel}
                  </span>
                </div>
              )}

              {/* Ambient Vignette */}
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_30%,transparent_25%,rgba(6,8,14,0.72)_100%)]" />

              {/* Compact Ornate Tarot Frame */}
              <div className="pointer-events-none absolute inset-0 z-20">
                <div
                  className={`absolute inset-[4px] rounded-[12px] border ${
                    selectedCard ? "border-amber-300/30" : "border-slate-700/40"
                  }`}
                />

                {/* Top-center ornamental arch & diamond crest */}
                <svg
                  aria-hidden="true"
                  width="76"
                  height="22"
                  viewBox="0 0 112 32"
                  fill="none"
                  className={`absolute top-[4px] left-1/2 -translate-x-1/2 ${
                    selectedCard ? "text-amber-300/80" : "text-slate-600/55"
                  }`}
                >
                  <path
                    d="M4 2 C28 2 44 8 56 20 C68 8 84 2 108 2"
                    stroke="currentColor"
                    strokeWidth="1.4"
                  />
                  <path
                    d="M56 14 L61 21 L56 29 L51 21 Z"
                    fill="#090b12"
                    stroke="currentColor"
                    strokeWidth="1.3"
                  />
                  <circle cx="56" cy="21" r="1.8" fill="currentColor" />
                </svg>

                {selectedCard && (
                  <>
                    <span className="absolute top-[4px] left-[4px] h-3.5 w-3.5 rounded-tl-[12px] border-t-2 border-l-2 border-amber-300/75" />
                    <span className="absolute top-[4px] right-[4px] h-3.5 w-3.5 rounded-tr-[12px] border-t-2 border-r-2 border-amber-300/75" />
                    <span className="absolute bottom-[4px] left-[4px] h-3.5 w-3.5 rounded-bl-[12px] border-b-2 border-l-2 border-amber-300/55" />
                    <span className="absolute right-[4px] bottom-[4px] h-3.5 w-3.5 rounded-br-[12px] border-r-2 border-b-2 border-amber-300/55" />
                  </>
                )}
              </div>

              {/* Floating Top Header */}
              <div className="relative z-30 flex items-center justify-between px-2.5 pt-2.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-slate-950/65 px-2 py-0.5 text-[9px] font-semibold uppercase tracking-[0.12em] text-amber-200/90 ring-1 ring-amber-400/25 backdrop-blur-md">
                  {selectedCard && (
                    <span className="h-1 w-1 rounded-full bg-amber-400 shadow-[0_0_5px_rgba(251,191,36,0.9)]" />
                  )}
                  {slotLabel}
                </span>

                {selectedCard && (
                  <button
                    type="button"
                    aria-label={`Clear ${slotLabel}`}
                    onClick={() =>
                      onChangeSlot(slot, {
                        slot,
                        cardId: null,
                        options: createEmptyArcanaOptions(),
                      })
                    }
                    className="flex h-5 w-5 items-center justify-center rounded-full bg-slate-950/65 text-slate-300 ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-rose-500/20 hover:text-rose-300 hover:ring-rose-400/40"
                  >
                    <X className="h-3 w-3" />
                  </button>
                )}
              </div>

              {/* Seamless Bottom ~40% Compact Controls Overlay */}
              <div className="relative z-30 mt-auto flex flex-col px-2 pt-6 pb-2">
                {/* Feathered scrim & masked blur */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[196px]">
                  <div className="arcana-bottom-blur absolute inset-0" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07090f] via-[#090c14]/94 via-66% to-transparent" />
                </div>

                {/* Engraved Circular +X Medallion */}
                {selectedCard && (
                  <div
                    className="relative z-10 mx-auto -mt-3.5 mb-1 flex h-7 w-7 items-center justify-center rounded-full border border-amber-300/80 bg-[#090b12] text-[10px] font-extrabold text-amber-100 shadow-[0_0_12px_rgba(245,158,11,0.38)] ring-2 ring-[#090b12] tabular-nums"
                    title="Tổng điểm cộng từ 4 slot của thẻ"
                  >
                    +{totalCardPoints}
                  </div>
                )}

                {/* Compact Card Title Selector */}
                <div className="relative z-10 mb-1.5">
                  <select
                    aria-label={`${slotLabel} card`}
                    name={`arcana-card-${slot}`}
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
                    className={`arcana-select arcana-select-sm font-arcana w-full truncate border-b border-amber-400/30 bg-transparent pb-0.5 text-[11px] font-bold tracking-wide transition-colors hover:border-amber-300/70 focus:border-amber-300 focus:outline-none ${
                      selectedCard ? "text-amber-100" : "text-slate-300"
                    }`}
                  >
                    <option value="">Chọn {slotLabel}...</option>
                    {uniqueCards.map((card) => (
                      <option key={card.id} value={card.id}>
                        {card.name}
                      </option>
                    ))}
                  </select>
                  {selectedCard?.set && (
                    <p className="mt-0.5 truncate text-[9px] tracking-wide text-amber-200/60">
                      {selectedCard.set}
                    </p>
                  )}
                </div>

                {/* 4 Ultra-Compact Skill Option Rows */}
                <div className="relative z-10 space-y-1">
                  {(equipped?.options ?? createEmptyArcanaOptions()).map((opt, idx) => {
                    const hasSkill = Boolean(opt.skillSlug);
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-1 rounded-md bg-white/[0.045] px-1.5 py-0.5 ring-1 ring-white/[0.07] transition-colors hover:bg-white/[0.09] hover:ring-amber-400/25"
                      >
                        <span
                          aria-hidden="true"
                          className={`h-1 w-1 shrink-0 rotate-45 ${
                            hasSkill
                              ? "bg-amber-400 shadow-[0_0_5px_rgba(251,191,36,0.9)]"
                              : "bg-slate-600"
                          }`}
                        />

                        <select
                          aria-label={`${slotLabel} skill slot ${idx + 1}`}
                          name={`arcana-${slot}-skill-${idx + 1}`}
                          disabled={!selectedCard}
                          value={opt.skillSlug ?? ""}
                          onChange={(e) => {
                            const slug = e.target.value || null;
                            updateOption(idx, {
                              skillSlug: slug,
                              points: slug ? opt.points || 1 : 0,
                            });
                          }}
                          className="arcana-select arcana-select-sm min-w-0 flex-1 truncate bg-transparent text-[10px] font-medium text-slate-100 disabled:cursor-not-allowed disabled:text-slate-500 focus:outline-none"
                        >
                          <option value="">Slot {idx + 1}</option>
                          {allowedSkills.map((skill) => (
                            <option key={skill.slug} value={skill.slug}>
                              {skill.name}
                            </option>
                          ))}
                        </select>

                        <div className="flex shrink-0 items-center">
                          <button
                            type="button"
                            disabled={!selectedCard || !hasSkill}
                            aria-label={`Decrease ${slotLabel} slot ${idx + 1}`}
                            onClick={() =>
                              updateOption(idx, {
                                points: sanitizePoints(opt.points - 1, 4),
                              })
                            }
                            className="flex h-4 w-4 items-center justify-center rounded text-slate-400 transition-colors hover:bg-white/10 hover:text-amber-200 disabled:opacity-30"
                          >
                            <Minus className="h-2.5 w-2.5" />
                          </button>
                          <span
                            className={`w-4 text-center text-[10px] font-bold tabular-nums ${
                              opt.points > 0 ? "text-amber-300" : "text-slate-500"
                            }`}
                          >
                            +{opt.points}
                          </span>
                          <button
                            type="button"
                            disabled={!selectedCard || !hasSkill}
                            aria-label={`Increase ${slotLabel} slot ${idx + 1}`}
                            onClick={() =>
                              updateOption(idx, {
                                points: sanitizePoints(opt.points + 1, 4),
                              })
                            }
                            className="flex h-4 w-4 items-center justify-center rounded text-slate-400 transition-colors hover:bg-white/10 hover:text-amber-200 disabled:opacity-30"
                          >
                            <Plus className="h-2.5 w-2.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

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
      className="rounded-2xl border border-amber-500/20 bg-slate-900/50 p-5 shadow-xl backdrop-blur-sm"
    >
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Sparkles className="h-4 w-4 text-amber-400" />
          <h2
            id="arcana-panel-heading"
            className="font-arcana text-sm font-bold uppercase tracking-[0.14em] text-amber-200"
          >
            6 Unique Arcana Cards ({equippedCount}/6)
          </h2>
        </div>
        <span className="text-xs text-slate-400">
          Mỗi thẻ Unique có 4 slot skill — tự động cộng vào ô Arcana (Auto)
        </span>
      </div>

      <div className="mx-auto grid max-w-[1060px] grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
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

          const slotLabel = ARCANA_SLOT_LABELS[slot];

          return (
            <article
              key={slot}
              className={`arcana-card group relative flex h-[465px] flex-col justify-between overflow-hidden rounded-[20px] bg-[#080a10] transition-all duration-300 ${
                selectedCard
                  ? "ring-1 ring-amber-400/70 shadow-[0_10px_32px_-8px_rgba(245,158,11,0.28)] hover:ring-amber-300 hover:shadow-[0_14px_40px_-8px_rgba(245,158,11,0.42)]"
                  : "ring-1 ring-slate-700/70 hover:ring-amber-500/40"
              }`}
            >
              {/* Background Artwork Layer */}
              {imgPath ? (
                <img
                  src={imgPath}
                  alt={selectedCard?.name ?? slotLabel}
                  className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                />
              ) : (
                <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center bg-[radial-gradient(circle_at_50%_38%,rgba(245,158,11,0.09),transparent_62%)] pb-32">
                  <svg
                    aria-hidden="true"
                    width="64"
                    height="92"
                    viewBox="0 0 64 92"
                    className="text-amber-300/20"
                    fill="none"
                  >
                    <path
                      d="M32 4 L58 46 L32 88 L6 46 Z"
                      stroke="currentColor"
                      strokeWidth="1.2"
                    />
                    <path
                      d="M32 16 L49 46 L32 76 L15 46 Z"
                      stroke="currentColor"
                      strokeWidth="0.9"
                    />
                    <circle cx="32" cy="46" r="4" stroke="currentColor" strokeWidth="1.2" />
                    <path d="M32 0 V14 M32 78 V92" stroke="currentColor" strokeWidth="1" />
                  </svg>
                  <span className="font-arcana mt-3 text-xs font-semibold uppercase tracking-[0.22em] text-amber-200/35">
                    {slotLabel}
                  </span>
                </div>
              )}

              {/* Radial Ambient Vignette */}
              <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_35%,transparent_30%,rgba(6,8,14,0.72)_100%)]" />

              {/* Ornate Tarot Frame Overlay */}
              <div className="pointer-events-none absolute inset-0 z-20">
                <div
                  className={`absolute inset-[6px] rounded-[15px] border ${
                    selectedCard ? "border-amber-300/30" : "border-slate-700/40"
                  }`}
                />

                {/* Top-center ornamental arch & pendant diamond crest */}
                <svg
                  aria-hidden="true"
                  width="112"
                  height="32"
                  viewBox="0 0 112 32"
                  fill="none"
                  className={`absolute top-[5px] left-1/2 -translate-x-1/2 ${
                    selectedCard ? "text-amber-300/80" : "text-slate-600/60"
                  }`}
                >
                  <path
                    d="M4 2 C28 2 44 8 56 20 C68 8 84 2 108 2"
                    stroke="currentColor"
                    strokeWidth="1.2"
                  />
                  <path
                    d="M22 2 C36 2 47 7 56 15 C65 7 76 2 90 2"
                    stroke="currentColor"
                    strokeWidth="0.75"
                    strokeOpacity="0.65"
                  />
                  <path
                    d="M56 14 L61 21 L56 29 L51 21 Z"
                    fill="#090b12"
                    stroke="currentColor"
                    strokeWidth="1.15"
                  />
                  <circle cx="56" cy="21" r="1.8" fill="currentColor" />
                </svg>

                {/* Subtle corner L-filigree accents */}
                {selectedCard && (
                  <>
                    <span className="absolute top-[5px] left-[5px] h-5 w-5 rounded-tl-[15px] border-t-2 border-l-2 border-amber-300/75" />
                    <span className="absolute top-[5px] right-[5px] h-5 w-5 rounded-tr-[15px] border-t-2 border-r-2 border-amber-300/75" />
                    <span className="absolute bottom-[5px] left-[5px] h-5 w-5 rounded-bl-[15px] border-b-2 border-l-2 border-amber-300/60" />
                    <span className="absolute right-[5px] bottom-[5px] h-5 w-5 rounded-br-[15px] border-r-2 border-b-2 border-amber-300/60" />
                  </>
                )}
              </div>

              {/* Floating Top Header */}
              <div className="relative z-30 flex items-center justify-between px-4 pt-3.5">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-950/65 px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-amber-200/90 ring-1 ring-amber-400/25 backdrop-blur-md">
                  {selectedCard && (
                    <span className="h-1.5 w-1.5 rounded-full bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.9)]" />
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
                    className="flex h-6 w-6 items-center justify-center rounded-full bg-slate-950/65 text-slate-300 ring-1 ring-white/15 backdrop-blur-md transition-colors hover:bg-rose-500/20 hover:text-rose-300 hover:ring-rose-400/40"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>

              {/* Seamless Bottom ~40% Controls Overlay */}
              <div className="relative z-30 mt-auto flex flex-col px-3.5 pt-10 pb-3.5">
                {/* Feathered scrim & masked blur */}
                <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[255px]">
                  <div className="arcana-bottom-blur absolute inset-0" />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07090f] via-[#090c14]/92 via-62% to-transparent" />
                </div>

                {/* Engraved Circular +X Medallion */}
                {selectedCard && (
                  <div
                    className="relative z-10 mx-auto -mt-5 mb-2 flex h-10 w-10 items-center justify-center rounded-full border-2 border-amber-300/75 bg-[#090b12] text-xs font-extrabold tracking-tight text-amber-100 shadow-[0_0_18px_rgba(245,158,11,0.35)] ring-2 ring-[#090b12] tabular-nums"
                    title="Tổng điểm cộng từ 4 slot của thẻ"
                  >
                    +{totalCardPoints}
                  </div>
                )}

                {/* Card Title Selector */}
                <div className="relative z-10">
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
                    className={`arcana-select font-arcana w-full border-b border-amber-400/30 bg-transparent pb-1 text-sm font-bold tracking-wide transition-colors hover:border-amber-300/70 focus:border-amber-300 focus:outline-none ${
                      selectedCard ? "text-amber-100" : "text-slate-300"
                    }`}
                  >
                    <option value="">-- Chọn {slotLabel} --</option>
                    {uniqueCards.map((card) => (
                      <option key={card.id} value={card.id}>
                        {card.name}
                      </option>
                    ))}
                  </select>

                  <div className="mt-1 mb-2 flex min-h-[15px] items-center justify-between gap-2 text-[10px]">
                    <span className="truncate tracking-wide text-amber-200/65">
                      {selectedCard?.set ? selectedCard.set : ""}
                    </span>
                    {isFilteredByMeta && (
                      <span
                        className="shrink-0 text-slate-400"
                        title="Filtered by metabot.gg class pool"
                      >
                        {allowedSkills.length} skills
                      </span>
                    )}
                  </div>
                </div>

                {/* 4 Slim Skill Option Rows */}
                <div className="relative z-10 space-y-1">
                  {(equipped?.options ?? createEmptyArcanaOptions()).map((opt, idx) => {
                    const hasSkill = Boolean(opt.skillSlug);
                    return (
                      <div
                        key={idx}
                        className="flex items-center gap-1.5 rounded-lg bg-white/[0.045] px-2 py-1 ring-1 ring-white/[0.07] transition-colors hover:bg-white/[0.08] hover:ring-amber-400/25"
                      >
                        <span
                          aria-hidden="true"
                          className={`h-1.5 w-1.5 shrink-0 rotate-45 ${
                            hasSkill
                              ? "bg-amber-400 shadow-[0_0_6px_rgba(251,191,36,0.8)]"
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
                          className="arcana-select min-w-0 flex-1 truncate bg-transparent text-[11px] font-medium text-slate-100 disabled:cursor-not-allowed disabled:text-slate-500 focus:outline-none"
                        >
                          <option value="">Slot {idx + 1}</option>
                          {allowedSkills.map((skill) => (
                            <option key={skill.slug} value={skill.slug}>
                              {skill.name}
                            </option>
                          ))}
                        </select>

                        <div className="flex shrink-0 items-center gap-0.5">
                          <button
                            type="button"
                            disabled={!selectedCard || !hasSkill}
                            aria-label={`Decrease ${slotLabel} slot ${idx + 1}`}
                            onClick={() =>
                              updateOption(idx, {
                                points: sanitizePoints(opt.points - 1, 4),
                              })
                            }
                            className="flex h-5 w-5 items-center justify-center rounded text-slate-400 transition-colors hover:bg-white/10 hover:text-amber-200 disabled:opacity-30"
                          >
                            <Minus className="h-2.5 w-2.5" />
                          </button>
                          <span
                            className={`w-5 text-center text-[11px] font-bold tabular-nums ${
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
                            className="flex h-5 w-5 items-center justify-center rounded text-slate-400 transition-colors hover:bg-white/10 hover:text-amber-200 disabled:opacity-30"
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

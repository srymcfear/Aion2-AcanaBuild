import { Minus, Plus, X } from "lucide-react";
import { assetUrl } from "../lib/assetUrl";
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
    <section aria-labelledby="arcana-panel-heading">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <h2
            id="arcana-panel-heading"
            className="font-retro text-base font-bold uppercase tracking-wide text-[var(--retro-text)]"
          >
            Arcana
          </h2>
          <span className="font-pixel border-2 border-[var(--retro-ink)] bg-[#4D3D8A] px-2 py-0.5 text-[10px] text-[#FAF3E0] shadow-[2px_2px_0_var(--retro-ink)]">
            {equippedCount}/6
          </span>
        </div>
        <span className="font-pixel text-[9px] text-[var(--retro-text-muted)]">
          UNIQUE · 4 SLOTS
        </span>
      </div>

      <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 md:grid-cols-3 xl:gap-3">
        {ARCANA_SLOTS.map((slot) => {
          const uniqueCards = (arcanaData.cards_by_slot[slot] ?? []).filter(
            (c) => c.grade === "Unique",
          );
          const equipped = loadout[slot] ?? {
            slot,
            cardId: null,
            options: createEmptyArcanaOptions(),
          };
          const options = equipped.options?.length
            ? equipped.options
            : createEmptyArcanaOptions();
          const selectedCard: ArcanaCard | undefined = uniqueCards.find(
            (c) => c.id === equipped.cardId,
          );
          const { skills: allowedSkills } = getAllowedSkillsForArcanaSlot(
            arcanaData,
            classSlug,
            slot,
            classSkills,
          );

          const imgPath = selectedCard?.image.local_path
            ? assetUrl(selectedCard.image.local_path)
            : null;

          const totalCardPoints = options.reduce(
            (sum, o) => sum + (o.skillSlug ? sanitizePoints(o.points, 4) : 0),
            0,
          );

          const updateOption = (
            optIndex: number,
            patch: { skillSlug?: string | null; points?: number },
          ) => {
            const nextOptions = options.map((opt, idx) =>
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
              className="arcana-card retro-window flex flex-col overflow-hidden"
            >
              <div className="flex items-center justify-between border-b-2 border-[var(--retro-ink)] bg-[#4D3D8A] px-2.5 py-1 text-[#FAF3E0]">
                <span className="font-pixel truncate text-[10px] tracking-wider">
                  {slotLabel}
                </span>

                <div className="flex items-center gap-1.5">
                  {selectedCard && (
                    <span
                      className="font-pixel border border-[var(--retro-ink)] bg-[#E87A35] px-1.5 py-0.5 text-[9px] leading-none text-[#16132B]"
                      title="Tổng điểm cộng từ 4 slot"
                    >
                      +{totalCardPoints}
                    </span>
                  )}
                  {selectedCard ? (
                    <button
                      type="button"
                      aria-label={`Bỏ chọn ${slotLabel}`}
                      onClick={() =>
                        onChangeSlot(slot, {
                          slot,
                          cardId: null,
                          options: createEmptyArcanaOptions(),
                        })
                      }
                      className="flex h-6 w-6 items-center justify-center border border-[var(--retro-ink)] bg-[#FAF3E0] text-[#16132B] hover:bg-[#E87A35] xl:h-4 xl:w-4"
                    >
                      <X className="h-3.5 w-3.5 stroke-[3] xl:h-2.5 xl:w-2.5" />
                    </button>
                  ) : (
                    <span
                      aria-hidden="true"
                      className="h-3.5 w-3.5 border border-[var(--retro-ink)] bg-[#FAF3E0]/85"
                    />
                  )}
                </div>
              </div>

              <div className="arcana-card-body group relative flex h-[350px] flex-col justify-end overflow-hidden bg-[#131129] xl:h-[clamp(225px,calc((100dvh-195px)/2),350px)]">
                {imgPath ? (
                  <img
                    src={imgPath}
                    alt={selectedCard?.name ?? slotLabel}
                    className="pointer-events-none absolute inset-0 h-full w-full object-cover object-center transition-transform duration-300 group-hover:scale-[1.03]"
                  />
                ) : (
                  <div className="retro-grid-bg pointer-events-none absolute inset-0 flex flex-col items-center justify-center pb-32">
                    <div className="border-2 border-[#4D3D8A] bg-[#131129]/85 px-3 py-1.5">
                      <span className="font-pixel text-[10px] text-[#38C6B8]">
                        {slotLabel}
                      </span>
                    </div>
                  </div>
                )}

                <div className="arcana-card-overlay relative z-10 flex flex-col px-2.5 pt-8 pb-2.5">
                  <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[195px]">
                    <div className="arcana-bottom-blur absolute inset-0" />
                    <div className="absolute inset-0 bg-gradient-to-t from-[#100d24]/82 via-[#131129]/58 via-68% to-transparent" />
                  </div>

                  <div className="relative z-10 mb-1.5">
                    <select
                      aria-label={`Chọn thẻ ${slotLabel}`}
                      name={`arcana-card-${slot}`}
                      value={equipped.cardId ?? ""}
                      onChange={(e) => {
                        const nextCardId = e.target.value || null;
                        onChangeSlot(slot, {
                          slot,
                          cardId: nextCardId,
                          options: nextCardId ? options : createEmptyArcanaOptions(),
                        });
                      }}
                      className={`arcana-select font-retro w-full truncate border-b-2 border-[#E87A35]/80 bg-transparent pb-0.5 text-xs font-bold tracking-wide drop-shadow-[0_1px_2px_rgba(0,0,0,0.9)] focus:border-[#38C6B8] focus:outline-none ${
                        selectedCard ? "text-[#FAF3E0]" : "text-[#F4E7CC]/85"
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
                      <p className="mt-0.5 truncate text-[10px] font-semibold text-[#38C6B8] drop-shadow-[0_1px_2px_rgba(0,0,0,0.95)]">
                        {selectedCard.set}
                      </p>
                    )}
                  </div>

                  <div className="relative z-10 space-y-1">
                    {options.map((opt, idx) => {
                      const hasSkill = Boolean(opt.skillSlug);
                      return (
                        <div
                          key={idx}
                          className="flex items-center gap-1 border border-white/20 bg-[#131129]/60 px-2 py-1 backdrop-blur-[2px] transition-colors hover:border-[#E87A35]/80 hover:bg-[#131129]/80 xl:px-1.5 xl:py-0.5"
                        >
                          <span
                            aria-hidden="true"
                            className={`h-1.5 w-1.5 shrink-0 ${
                              hasSkill ? "bg-[#E87A35]" : "bg-[#6b5cb0]"
                            }`}
                          />

                          <select
                            aria-label={`${slotLabel} slot ${idx + 1}`}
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
                            className="arcana-select min-w-0 flex-1 truncate bg-transparent text-xs font-semibold text-[#FAF3E0] drop-shadow-[0_1px_1px_rgba(0,0,0,0.9)] disabled:cursor-not-allowed disabled:text-slate-400/70 focus:outline-none xl:text-[11px]"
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
                              aria-label={`Giảm điểm ${slotLabel} slot ${idx + 1}`}
                              onClick={() =>
                                updateOption(idx, {
                                  points: sanitizePoints(opt.points - 1, 4),
                                })
                              }
                              className="flex h-7 w-7 items-center justify-center text-[#FAF3E0] hover:bg-[#4D3D8A] disabled:opacity-30 xl:h-4 xl:w-4"
                            >
                              <Minus className="h-3.5 w-3.5 xl:h-2.5 xl:w-2.5" />
                            </button>
                            <span
                              className={`w-6 text-center text-xs font-bold tabular-nums xl:w-5 xl:text-[10px] ${
                                opt.points > 0 ? "text-[#E87A35]" : "text-slate-300/70"
                              }`}
                            >
                              +{opt.points}
                            </span>
                            <button
                              type="button"
                              disabled={!selectedCard || !hasSkill}
                              aria-label={`Tăng điểm ${slotLabel} slot ${idx + 1}`}
                              onClick={() =>
                                updateOption(idx, {
                                  points: sanitizePoints(opt.points + 1, 4),
                                })
                              }
                              className="flex h-7 w-7 items-center justify-center text-[#FAF3E0] hover:bg-[#4D3D8A] disabled:opacity-30 xl:h-4 xl:w-4"
                            >
                              <Plus className="h-3.5 w-3.5 xl:h-2.5 xl:w-2.5" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}

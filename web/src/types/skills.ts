export type SkillCategory = "active" | "stigma" | "passive";

export interface SkillImage {
  id: string | null;
  url: string | null;
  local_path: string | null;
}

export interface Skill {
  name: string;
  slug: string;
  category: SkillCategory;
  url: string;
  unlock_level: number | null;
  max_level: number | null;
  cooldown: string | null;
  range: string | null;
  mp: string | null;
  description: string | null;
  specializations_count: number | null;
  daevanion_nodes_count: number | null;
  image: SkillImage;
}

export interface ClassCounts {
  active: number;
  stigma: number;
  passive: number;
  total: number;
}

export interface ClassData {
  class: string;
  class_name: string;
  source_url: string;
  counts: ClassCounts;
  skills: {
    active: Skill[];
    stigma: Skill[];
    passive: Skill[];
  };
}

export interface ClassSummary {
  class: string;
  class_name: string;
  file: string;
  counts: ClassCounts;
}

export interface ClassesIndex {
  source: string;
  total_classes: number;
  total_skills: number;
  classes: ClassSummary[];
}

export interface SkillPointAllocation {
  base: number;
  daevanion: number;
  gear: number;
  arcana: number;
}

export type ArcanaSlot =
  | "bell"
  | "chalice"
  | "compass"
  | "mirror"
  | "parchment"
  | "scales";

export interface ArcanaCard {
  id: string;
  slot: ArcanaSlot;
  name: string;
  grade: string;
  item_level: number | null;
  main_stats: string | null;
  set: string | null;
  skill_options: number;
  image: SkillImage;
}

export interface ArcanaData {
  source: string;
  slots: ArcanaSlot[];
  total_cards: number;
  cards_by_slot: Record<ArcanaSlot, ArcanaCard[]>;
  skill_pools_by_class: Record<string, Partial<Record<ArcanaSlot, string[]>>>;
}

export interface ArcanaSkillOptionSlot {
  skillSlug: string | null;
  points: number;
}

export interface EquippedArcanaSlot {
  slot: ArcanaSlot;
  cardId: string | null;
  options: ArcanaSkillOptionSlot[];
}

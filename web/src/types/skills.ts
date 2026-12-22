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

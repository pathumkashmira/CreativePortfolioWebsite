import type { Work } from "./content";
import { isPrestige } from "./prestigeCampaign.ts";

/**
 * Public presentation layer for project entries.
 * Kept as a thin pass-through after the campaign spotlight was retired.
 */
export function publicProjectPresentation(work: Work): Work {
  return work;
}

export const isPrestigeProject = (work: Work) => isPrestige(work);

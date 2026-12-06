/** Academic entries share the legacy CMS works array, but are not commercial projects. */
export function isAcademicWork(work: { category?: string } | null | undefined): boolean {
  return typeof work?.category === "string" && work.category.trim().toLowerCase() === "academic";
}

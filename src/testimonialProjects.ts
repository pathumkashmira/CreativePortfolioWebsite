import type { Testimonial, Work } from "./content";

// Transcribed from the owner-supplied Fiverr review screenshot. Owner approves publication.
export const prestigeReviewDraft: Testimonial = {
  name: "dragon679", role: "Fiverr client", country: "",
  project: "PRESTIGE — Eau de Parfum", projectSlug: "prestige-eau-de-parfum",
  quote: "Excellent experience! Very professional, creative, and talented seller. The delivery was impressively fast without compromising quality. Communication was smooth, and the attention to detail was outstanding. Highly recommended for anyone looking for high quality product animation and creative visual content.",
  rating: "", photo: "", sourceLabel: "Fiverr review", sourceUrl: "", visible: false,
};
export function hasPrestigeReview(entries: Testimonial[]): boolean {
  return entries.some(e => e.quote.trim() === prestigeReviewDraft.quote ||
    (e.projectSlug === prestigeReviewDraft.projectSlug && e.name.trim().toLowerCase() === prestigeReviewDraft.name));
}
export function projectTestimonials(entries: Testimonial[] | undefined, work: Pick<Work,"slug"|"title">): Testimonial[] {
  const slug=work.slug?.trim(), title=work.title.trim().toLowerCase();
  return (Array.isArray(entries)?entries:[]).filter(e => {
    if(!e || e.visible!==true || !e.name?.trim() || !e.quote?.trim())return false;
    const linked=e.projectSlug?.trim();
    return linked?!!slug&&linked===slug:!!title&&e.project?.trim().toLowerCase()===title;
  });
}

/** Local built-in project covers have pre-generated WebP variants.
 *  Do not rewrite remote CMS URLs, other files, or the original stored image path.
 */
function builtInStem(src: string | undefined): string | undefined {
  return src?.match(/^\/works\/([1-6])\.(?:png|webp)$/)?.[1];
}
export function optimizedCover(src?: string): string | undefined {
  const stem = builtInStem(src);
  return stem ? `/works/${stem}.webp` : src;
}
export function coverImageProps(src: string, sizes = "(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw") {
  const stem = builtInStem(src);
  return stem ? {
    src: `/works/${stem}.webp`,
    srcSet: `/works/${stem}-640.webp 640w, /works/${stem}.webp 1280w`,
    sizes,
    decoding: "async" as const,
  } : { src, decoding: "async" as const };
}

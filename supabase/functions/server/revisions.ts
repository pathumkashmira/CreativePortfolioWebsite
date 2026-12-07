// Private, bounded publication history. Never expose snapshots on public routes.
export type Revision = { id: string; at: string; base: string | null; content: Record<string, unknown> };
export const REVISION_LIMIT = 5;
const BYTE_LIMIT = 2_400_000;
const size = (v: unknown) => new TextEncoder().encode(JSON.stringify(v)).length;
export function revisionHistory(value: unknown): Revision[] {
  if (!Array.isArray(value)) return [];
  return value.filter((r): r is Revision => !!r && typeof r.id === 'string' && typeof r.at === 'string' && (r.base === null || typeof r.base === 'string') && !!r.content && typeof r.content === 'object' && !Array.isArray(r.content)).slice(0, REVISION_LIMIT);
}
export function appendRevision(value: unknown, prior: unknown, at: string, base: string | null, id: string): Revision[] {
  const history = revisionHistory(value);
  const candidates = prior && typeof prior === 'object' && !Array.isArray(prior)
    ? [{ id, at, base, content: prior as Record<string, unknown> }, ...history] : history;
  const kept: Revision[] = [];
  for (const item of candidates.slice(0, REVISION_LIMIT)) {
    if (size([...kept, item]) > BYTE_LIMIT) break;
    kept.push(item);
  }
  return kept;
}
export function revisionSummaries(value: unknown) {
  return revisionHistory(value).map(({id, at, base, content}) => ({ id, at, base, bytes: size(content) }));
}

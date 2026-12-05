/** Model order is based on the successfully loaded shapes, not wall-clock modulo. */
export function nextShape<T>(current: T, loaded: readonly T[], fallback: readonly T[]): T {
  const sequence = loaded.length ? loaded : fallback;
  if (!sequence.length) return current;
  return sequence[(sequence.indexOf(current) + 1) % sequence.length];
}
export const clamp01 = (value: number) => Math.max(0, Math.min(1, value));
export function morphProgress(elapsed: number, duration: number) {
  const f = clamp01(elapsed / Math.max(duration, 0.001));
  return f * f * (3 - 2 * f);
}
export function palettePosition(progress: number, count: number) {
  const p = clamp01(progress) * Math.max(0, count - 1);
  const index = Math.floor(p);
  return { index, next: Math.min(index + 1, Math.max(0, count - 1)), mix: p - index };
}

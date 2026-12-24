/** True when ruled segments together cover `lo`..`hi` along the horizontal or vertical at `at` (PDF points). */
export function hasRule(paths: number[][], at: number, lo: number, hi: number): boolean {
  const segments = paths.flatMap((c) => c.flatMap((_, i) => (i % 2 === 0 && i + 3 < c.length ? [[c.slice(i, i + 2), c.slice(i + 2, i + 4)]] : [])));
  return ([0, 1] as const).some((fixed) => {
    const along = 1 - fixed;
    const spans = segments
      .filter((ends) => ends.every((p) => Math.abs(p[fixed]! - at) <= 1.6))
      .map(([a, b]) => [Math.min(a![along]!, b![along]!), Math.max(a![along]!, b![along]!)] as const)
      .sort((p, q) => p[0] - q[0]);
    return spans.reduce((x, [from, to]) => (from <= x + 3 ? Math.max(x, to) : x), lo) >= hi - 3;
  });
}

const COMMON_THREATS = ['fire', 'water', 'grass', 'electric', 'ice', 'fighting'];

/**
 * Checks whether a team lacks types that resist common offensive types.
 *
 * @param teamTypes - Flat list of types on the team
 * @returns Warning message or null if coverage looks OK
 */
export function weaknessGapWarning(teamTypes: string[]): string | null {
  const normalized = new Set(teamTypes.map((t) => t.toLowerCase()));
  const missing = COMMON_THREATS.filter((threat) => {
    const counters: Record<string, string[]> = {
      fire: ['water', 'rock', 'ground'],
      water: ['grass', 'electric'],
      grass: ['fire', 'ice', 'poison', 'flying', 'bug'],
      electric: ['ground'],
      ice: ['fire', 'fighting', 'rock', 'steel'],
      fighting: ['psychic', 'flying', 'fairy'],
    };
    const resist = counters[threat] ?? [];
    return !resist.some((t) => normalized.has(t));
  });
  if (missing.length === 0) return null;
  return `Advisory: no obvious counter-types for: ${missing.join(', ')}. Consider adding coverage.`;
}

/**
 * Builds type distribution counts for charts.
 *
 * @param types - List of type names (duplicates allowed)
 * @returns Labels and values for pie chart
 */
export function typeDistribution(types: string[]): { labels: string[]; values: number[] } {
  const counts = new Map<string, number>();
  types.forEach((t) => counts.set(t, (counts.get(t) ?? 0) + 1));
  return {
    labels: [...counts.keys()],
    values: [...counts.values()],
  };
}

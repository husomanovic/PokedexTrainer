/** Type name → badge background color for UI. */
export const TYPE_COLORS: Record<string, string> = {
  normal: '#a8a878',
  fire: '#f08030',
  water: '#6890f0',
  grass: '#78c850',
  electric: '#f8d030',
  ice: '#98d8d8',
  fighting: '#c03028',
  poison: '#a040a0',
  ground: '#e0c068',
  flying: '#a890f0',
  psychic: '#f85888',
  bug: '#a8b820',
  rock: '#b8a038',
  ghost: '#705898',
  dragon: '#7038f8',
  dark: '#705848',
  steel: '#b8b8d0',
  fairy: '#ee99ac',
};

/**
 * Returns a CSS color for a Pokémon type badge.
 *
 * @param typeName - Display type name
 * @returns Hex color string
 */
export function typeColor(typeName: string): string {
  const key = typeName.toLowerCase().replace(/\s/g, '-');
  return TYPE_COLORS[key] ?? '#94a3b8';
}

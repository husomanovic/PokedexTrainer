import { PokemonListItem, PokemonTableRow } from '../models';

const STAT_ALIASES: Record<string, string[]> = {
  hp: ['hp'],
  attack: ['attack'],
  defense: ['defense'],
  'special-attack': ['special-attack', 'sp. atk', 'sp atk'],
  'special-defense': ['special-defense', 'sp. def', 'sp def'],
  speed: ['speed'],
};

/**
 * Reads a single base stat value from a Pokémon by stat key.
 *
 * @param pokemon - Cached Pokémon row
 * @param key - Stat key (hp, attack, etc.)
 * @returns Base stat value or 0 if missing
 */
export function getStatValue(pokemon: PokemonListItem, key: string): number {
  const aliases = STAT_ALIASES[key] ?? [key];
  const found = pokemon.stats.find(
    (s) =>
      aliases.includes(s.key) ||
      aliases.includes(s.name.toLowerCase()) ||
      s.key === key
  );
  return found?.base_stat ?? 0;
}

/**
 * Sums all base stats for a Pokémon.
 *
 * @param pokemon - Pokémon with stats array
 * @returns Total base stat sum
 */
export function getTotalStats(pokemon: PokemonListItem): number {
  return pokemon.stats.reduce((sum, s) => sum + s.base_stat, 0);
}

/**
 * Maps a list item into a table row with fixed stat columns.
 *
 * @param pokemon - Source Pokémon
 * @returns Row ready for the Pokédex table
 */
export function toTableRow(pokemon: PokemonListItem): PokemonTableRow {
  const hp = getStatValue(pokemon, 'hp');
  const attack = getStatValue(pokemon, 'attack');
  const defense = getStatValue(pokemon, 'defense');
  const spAtk = getStatValue(pokemon, 'special-attack');
  const spDef = getStatValue(pokemon, 'special-defense');
  const speed = getStatValue(pokemon, 'speed');
  return {
    ...pokemon,
    hp,
    attack,
    defense,
    spAtk,
    spDef,
    speed,
    total: hp + attack + defense + spAtk + spDef + speed,
  };
}

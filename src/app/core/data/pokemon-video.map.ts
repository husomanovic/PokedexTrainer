/** Static map of Pokémon IDs to YouTube embed IDs (strategy / official clips). */
export const POKEMON_VIDEO_IDS: Record<number, string> = {
  25: '4EKA5F2tPX0',
  6: '7bU-zCFzB4I',
  1: '8Vv4fbjl05I',
  150: '8Vv4fbjl05I',
  384: '4EKA5F2tPX0',
};

export const FALLBACK_VIDEO_ID = '8Vv4fbjl05I';

/**
 * Resolves a YouTube video id for a Pokémon.
 *
 * @param pokemonId - National dex id
 * @returns YouTube video id string
 */
export function getVideoIdForPokemon(pokemonId: number): string | null {
  return POKEMON_VIDEO_IDS[pokemonId] ?? null;
}

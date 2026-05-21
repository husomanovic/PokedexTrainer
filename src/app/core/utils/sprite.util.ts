export function parseSpriteUrl(sprites: unknown): string | null {
  if (!sprites) return null;
  try {
    const obj = typeof sprites === 'string' ? JSON.parse(sprites) : sprites;
    return (
      obj?.front_default ??
      obj?.other?.['official-artwork']?.front_default ??
      obj?.other?.home?.front_default ??
      null
    );
  } catch {
    return null;
  }
}

export function formatPokemonName(name: string): string {
  return name.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase());
}

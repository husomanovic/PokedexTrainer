import { PokemonListItem } from '../models';
import { getStatValue, getTotalStats, toTableRow } from './pokemon-stats.util';

describe('pokemon-stats.util', () => {
  const sample: PokemonListItem = {
    id: 25,
    name: 'Pikachu',
    height: 4,
    weight: 60,
    types: ['Electric'],
    spriteUrl: null,
    stats: [
      { key: 'hp', name: 'hp', base_stat: 35 },
      { key: 'attack', name: 'attack', base_stat: 55 },
      { key: 'defense', name: 'defense', base_stat: 40 },
      { key: 'special-attack', name: 'special-attack', base_stat: 50 },
      { key: 'special-defense', name: 'special-defense', base_stat: 50 },
      { key: 'speed', name: 'speed', base_stat: 90 },
    ],
  };

  it('getStatValue returns base stat for known key', () => {
    expect(getStatValue(sample, 'speed')).toBe(90);
  });

  it('getTotalStats sums all base stats', () => {
    expect(getTotalStats(sample)).toBe(320);
  });

  it('toTableRow maps stat columns and total', () => {
    const row = toTableRow(sample);
    expect(row.hp).toBe(35);
    expect(row.speed).toBe(90);
    expect(row.total).toBe(320);
  });
});

import { Battle } from '../models';

export interface WinRate {
  wins: number;
  losses: number;
  ratio: number;
  label: string;
}

/**
 * Computes win/loss counts and display label from battle history.
 *
 * @param battles - Battle rows for one trainer
 * @returns Win rate summary for charts and UI
 */
export function computeWinRate(battles: Battle[]): WinRate {
  const wins = battles.filter((b) => b.result === 'win').length;
  const losses = battles.filter((b) => b.result === 'loss').length;
  const total = wins + losses;
  const ratio = total ? wins / total : 0;
  return {
    wins,
    losses,
    ratio,
    label: `${(ratio * 100).toFixed(0)}% wins`,
  };
}

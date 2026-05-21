import { Injectable, inject } from '@angular/core';
import { combineLatest, distinctUntilChanged, map, Observable, shareReplay } from 'rxjs';
import { computeWinRate, WinRate } from '../core/utils/win-rate.util';
import { Battle } from '../core/models';
import { TrainerStore } from './trainer.store';

export type { WinRate };

export interface MonthlyBattleStats {
  month: string;
  wins: number;
  losses: number;
}

/**
 * Derived trainer/team/battle observables (win rate, monthly chart data).
 */
@Injectable({ providedIn: 'root' })
export class TrainerSelectors {
  private readonly store = inject(TrainerStore);

  readonly state$ = this.store.stateChanges$;

  readonly teams$ = this.state$.pipe(
    map((s) => s.teams),
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b))
  );

  readonly battles$ = this.state$.pipe(
    map((s) => s.battles),
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b))
  );

  readonly trainer$ = this.state$.pipe(
    map((s) => s.trainer),
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b))
  );

  /** Win / loss counts and ratio for the current trainer. */
  readonly winRate$: Observable<WinRate> = this.battles$.pipe(
    map((battles) => computeWinRate(battles)),
    shareReplay(1)
  );

  /** Grouped wins/losses per month for bar chart. */
  readonly battlesPerMonth$: Observable<MonthlyBattleStats[]> = this.battles$.pipe(
    map((battles) => groupBattlesByMonth(battles)),
    shareReplay(1)
  );

  /** Simple team stats: count and average team size. */
  readonly teamStats$ = combineLatest([this.teams$, this.battles$]).pipe(
    map(([teams, battles]) => ({
      teamCount: teams.length,
      avgSize:
        teams.length === 0
          ? 0
          : teams.reduce((s, t) => s + t.pokemon_ids.length, 0) / teams.length,
      battleCount: battles.length,
    })),
    shareReplay(1)
  );

  /** Full battle history sorted by date descending. */
  readonly battleHistory$: Observable<Battle[]> = this.battles$.pipe(
    map((b) => [...b].sort((x, y) => y.date.localeCompare(x.date))),
    shareReplay(1)
  );
}

/**
 * Aggregates battles into monthly win/loss buckets.
 *
 * @param battles - Raw battle list
 * @returns Monthly stats for charts
 */
function groupBattlesByMonth(battles: Battle[]): MonthlyBattleStats[] {
  const mapMonth = new Map<string, { wins: number; losses: number }>();
  battles.forEach((b) => {
    const month = b.date.slice(0, 7);
    const cur = mapMonth.get(month) ?? { wins: 0, losses: 0 };
    if (b.result === 'win') cur.wins++;
    else cur.losses++;
    mapMonth.set(month, cur);
  });
  return [...mapMonth.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, v]) => ({ month, wins: v.wins, losses: v.losses }));
}

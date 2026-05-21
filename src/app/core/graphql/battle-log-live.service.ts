import { Injectable, inject } from '@angular/core';
import { interval, Observable, scan, startWith, switchMap, map } from 'rxjs';
import { BattleLog } from '../models';
import { LocalGraphqlService } from './local.service';

/**
 * Simulated live battle log feed.
 *
 * We use RxJS interval(5000) + switchMap to POLL allBattleLogs instead of a true
 * GraphQL WebSocket subscription because json-graphql-server only exposes a plain
 * HTTP GraphQL endpoint — it does not run a subscription transport (graphql-ws) in
 * this assignment setup.
 */
@Injectable({ providedIn: 'root' })
export class BattleLogLiveService {
  private readonly local = inject(LocalGraphqlService);
  private readonly seenIds = new Set<number>();
  private initialized = false;

  getLiveFeed(): Observable<BattleLog[]> {
    return interval(5000).pipe(
      startWith(0),
      switchMap(() => this.local.getBattleLogs()),
      map((logs) => {
        if (!this.initialized) {
          logs.forEach((l) => this.seenIds.add(Number(l.id)));
          this.initialized = true;
          return [];
        }
        const fresh = logs.filter((l) => !this.seenIds.has(Number(l.id)));
        fresh.forEach((l) => this.seenIds.add(Number(l.id)));
        return fresh;
      }),
      scan(
        (feed, newEntries) => [...newEntries, ...feed].slice(0, 40),
        [] as BattleLog[]
      )
    );
  }

  reset(): void {
    this.seenIds.clear();
    this.initialized = false;
  }
}

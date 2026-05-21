import { Injectable, inject } from '@angular/core';
import {
  combineLatest,
  debounceTime,
  distinctUntilChanged,
  map,
  Observable,
  of,
  shareReplay,
  switchMap,
} from 'rxjs';
import { toTableRow } from '../core/utils/pokemon-stats.util';
import { PokemonTableRow } from '../core/models';
import { PokeApiGraphqlService } from '../core/graphql/pokeapi.service';
import { PokemonStore } from './pokemon.store';

/**
 * Derived observables from PokemonStore (filter, sort, search, type effectiveness).
 */
@Injectable({ providedIn: 'root' })
export class PokemonSelectors {
  private readonly store = inject(PokemonStore);
  private readonly api = inject(PokeApiGraphqlService);

  readonly state$ = this.store.stateChanges$;

  /** All cached list rows as table rows. */
  readonly tableRows$: Observable<PokemonTableRow[]> = this.state$.pipe(
    map((s) => Object.values(s.cache).map((p) => toTableRow(p))),
    distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b))
  );

  /** Debounced search → filter cache or API name search; re-runs when cache grows. */
  readonly searchResults$: Observable<PokemonTableRow[]> = combineLatest([
    this.state$.pipe(
      map((s) => s.searchTerm),
      debounceTime(300),
      distinctUntilChanged()
    ),
    this.state$.pipe(
      map((s) => Object.keys(s.cache).length),
      distinctUntilChanged()
    ),
  ]).pipe(
    switchMap(([term]) => {
      const snap = this.store.getSnapshot();
      const trimmed = term.trim().toLowerCase();
      if (!trimmed) {
        return of(Object.values(snap.cache).map((p) => toTableRow(p)));
      }
      const cached = Object.values(snap.cache).filter((p) =>
        p.name.toLowerCase().includes(trimmed)
      );
      if (cached.length > 0) {
        return of(cached.map((p) => toTableRow(p)));
      }
      return this.api.searchByName(trimmed, 20).pipe(
        map((list) => {
          this.store.upsertCache(list);
          return list.map((p) => toTableRow(p));
        })
      );
    }),
    shareReplay(1)
  );

  /** Filtered + sorted table data for Pokédex. */
  readonly filteredSortedRows$: Observable<PokemonTableRow[]> = combineLatest([
    this.searchResults$,
    this.state$.pipe(
      map((s) => ({
        typeFilter: s.typeFilter,
        totalMin: s.totalMin,
        totalMax: s.totalMax,
        sortKey: s.sortKey,
        sortDir: s.sortDir,
      })),
      distinctUntilChanged((a, b) => JSON.stringify(a) === JSON.stringify(b))
    ),
  ]).pipe(
    map(([rows, cfg]) => {
      let list = rows.filter((r) => {
        const typeOk =
          !cfg.typeFilter ||
          r.types.some((t) => t.toLowerCase() === cfg.typeFilter.toLowerCase());
        const totalOk = r.total >= cfg.totalMin && r.total <= cfg.totalMax;
        return typeOk && totalOk;
      });
      list = [...list].sort((a, b) => {
        const key = cfg.sortKey as keyof PokemonTableRow;
        const av = a[key] as number | string;
        const bv = b[key] as number | string;
        if (av < bv) return cfg.sortDir === 'asc' ? -1 : 1;
        if (av > bv) return cfg.sortDir === 'asc' ? 1 : -1;
        return 0;
      });
      return list;
    }),
    shareReplay(1)
  );

  /** Expensive type effectiveness data — shared across subscribers. */
  readonly typeEffectiveness$ = this.api.getTypeMatchups().pipe(
    map((types) =>
      types.map((t) => ({
        type: t.name,
        superEffective: t.relations.filter((r) => r.factor >= 200).map((r) => r.target),
        weakTo: t.relations.filter((r) => r.factor <= 50).map((r) => r.target),
      }))
    ),
    shareReplay(1)
  );
}

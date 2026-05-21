import { Injectable, inject } from '@angular/core';
import { BehaviorSubject } from 'rxjs';
import { PokemonListItem } from '../core/models';
import { PokeApiGraphqlService } from '../core/graphql/pokeapi.service';
import { POKEMON_PAGE_SIZE, POKEMON_PRELOAD_MAX } from '../core/constants';

export interface PokemonStoreState {
  list: PokemonListItem[];
  cache: Record<number, PokemonListItem>;
  offset: number;
  searchTerm: string;
  sortKey: string;
  sortDir: 'asc' | 'desc';
  typeFilter: string;
  totalMin: number;
  totalMax: number;
  loading: boolean;
}

const INITIAL: PokemonStoreState = {
  list: [],
  cache: {},
  offset: 0,
  searchTerm: '',
  sortKey: 'id',
  sortDir: 'asc',
  typeFilter: '',
  totalMin: 0,
  totalMax: 999,
  loading: false,
};

/**
 * BehaviorSubject-based store for Pokémon list and cache.
 */
@Injectable({ providedIn: 'root' })
export class PokemonStore {
  private readonly api = inject(PokeApiGraphqlService);

  private readonly state$ = new BehaviorSubject<PokemonStoreState>(INITIAL);

  readonly stateChanges$ = this.state$.asObservable();

  /**
   * Returns current snapshot synchronously.
   *
   * @returns Current state object
   */
  getSnapshot(): PokemonStoreState {
    return this.state$.getValue();
  }

  /**
   * Gets one Pokémon from the in-memory cache.
   *
   * @param id - Pokémon id
   * @returns Cached item or undefined
   */
  getCachedById(id: number): PokemonListItem | undefined {
    return this.state$.getValue().cache[id];
  }

  /**
   * Updates the search term used by selectors.
   *
   * @param term - User search text
   */
  setSearchTerm(term: string): void {
    this.patch({ searchTerm: term });
  }

  /**
   * Updates table sort settings.
   *
   * @param key - Column key
   * @param dir - Sort direction
   */
  setSort(key: string, dir: 'asc' | 'desc'): void {
    this.patch({ sortKey: key, sortDir: dir });
  }

  /**
   * Updates type and total stat filters for the table.
   *
   * @param typeFilter - Type name or empty
   * @param totalMin - Minimum total stats
   * @param totalMax - Maximum total stats
   */
  setFilters(typeFilter: string, totalMin: number, totalMax: number): void {
    this.patch({ typeFilter, totalMin, totalMax });
  }

  /**
   * Fetches a page from PokéAPI and merges into cache.
   *
   * @param offset - Pagination offset
   */
  loadPage(offset = this.getSnapshot().offset): void {
    this.patch({ loading: true });
    this.api.getPokemonList(POKEMON_PAGE_SIZE, offset).subscribe({
      next: (list) => {
        const cache = { ...this.getSnapshot().cache };
        list.forEach((p) => (cache[p.id] = p));
        this.patch({ list, cache, offset, loading: false });
      },
      error: () => this.patch({ loading: false }),
    });
  }

  /**
   * Loads all Pokémon into cache (paginated requests until dex end).
   * Used on /pokedex so an empty search shows the full list.
   */
  preloadAll(): void {
    this.patch({ loading: true });
    const loadNext = (offset: number) => {
      if (offset >= POKEMON_PRELOAD_MAX) {
        this.patch({ loading: false });
        return;
      }
      this.api.getPokemonList(POKEMON_PAGE_SIZE, offset).subscribe({
        next: (list) => {
          const cache = { ...this.getSnapshot().cache };
          list.forEach((p) => (cache[p.id] = p));
          const merged = [...this.getSnapshot().list];
          list.forEach((p) => {
            if (!merged.find((m) => m.id === p.id)) merged.push(p);
          });
          this.patch({ list: merged, cache });
          if (list.length < POKEMON_PAGE_SIZE) {
            this.patch({ loading: false });
          } else {
            loadNext(offset + POKEMON_PAGE_SIZE);
          }
        },
        error: () => this.patch({ loading: false }),
      });
    };
    loadNext(0);
  }

  /**
   * Loads more pages into cache (for search / table).
   *
   * @param count - Number of pages to load
   */
  preloadPages(count = 3): void {
    this.patch({ loading: true });
    let loaded = 0;
    const loadNext = (offset: number) => {
      this.api.getPokemonList(POKEMON_PAGE_SIZE, offset).subscribe({
        next: (list) => {
          const cache = { ...this.getSnapshot().cache };
          list.forEach((p) => (cache[p.id] = p));
          const merged = [...this.getSnapshot().list];
          list.forEach((p) => {
            if (!merged.find((m) => m.id === p.id)) merged.push(p);
          });
          this.patch({ list: merged, cache });
          loaded++;
          if (loaded < count) {
            loadNext(offset + POKEMON_PAGE_SIZE);
          } else {
            this.patch({ loading: false });
          }
        },
        error: () => this.patch({ loading: false }),
      });
    };
    loadNext(0);
  }

  /**
   * Merges items into cache (e.g. after typeahead fetch).
   *
   * @param items - Pokémon to cache
   */
  upsertCache(items: PokemonListItem[]): void {
    const cache = { ...this.getSnapshot().cache };
    items.forEach((p) => (cache[p.id] = p));
    this.patch({ cache });
  }

  /**
   * Patches partial state into the BehaviorSubject.
   *
   * @param partial - Fields to merge
   */
  private patch(partial: Partial<PokemonStoreState>): void {
    this.state$.next({ ...this.getSnapshot(), ...partial });
  }
}

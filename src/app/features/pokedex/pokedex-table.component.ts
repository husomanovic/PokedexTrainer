import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { map } from 'rxjs';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { PokemonTableRow } from '../../core/models';
import { AppUiState } from '../../state/app-ui.state';
import { PokemonStore } from '../../state/pokemon.store';
import { PokemonSelectors } from '../../state/pokemon.selectors';
import { PokemonDetailPanelComponent } from '../../shared/pokemon-detail-panel/pokemon-detail-panel.component';
import { TypeBadgeComponent } from '../../shared/type-badge/type-badge.component';

/**
 * Sortable, filterable Pokédex table with pagination and detail side panel.
 */
@Component({
  selector: 'app-pokedex-table',
  standalone: true,
  imports: [FormsModule, TypeBadgeComponent, PokemonDetailPanelComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pokedex-table.component.html',
  styleUrl: './pokedex-table.component.scss',
})
export class PokedexTableComponent implements OnInit {
  private readonly store = inject(PokemonStore);
  private readonly selectors = inject(PokemonSelectors);
  private readonly ui = inject(AppUiState);
  private readonly destroyRef = inject(DestroyRef);

  readonly rows = toSignal(this.selectors.filteredSortedRows$, { initialValue: [] as PokemonTableRow[] });
  readonly loading = toSignal(this.store.stateChanges$.pipe(map((s) => s.loading)), {
    initialValue: false,
  });

  readonly pageSize = signal(10);
  readonly pageIndex = signal(0);
  readonly selectedIds = signal<Set<number>>(new Set());
  readonly sortKey = signal('id');
  readonly sortDir = signal<'asc' | 'desc'>('asc');

  readonly nameFilter = signal('');
  readonly typeFilter = signal('');
  readonly totalMin = signal(0);
  readonly totalMax = signal(700);

  readonly selectedId = this.ui.selectedPokemonId;

  readonly pageSizes = [10, 25, 50];

  /**
   * Preloads cache and wires search to store.
   */
  ngOnInit(): void {
    this.store.setSearchTerm('');
    this.nameFilter.set('');
    this.store.preloadAll();
    this.selectors.searchResults$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe();
  }

  /**
   * Returns paginated slice of current filtered rows.
   *
   * @returns Rows for current page
   */
  pagedRows(): PokemonTableRow[] {
    const all = this.rows();
    const start = this.pageIndex() * this.pageSize();
    return all.slice(start, start + this.pageSize());
  }

  /**
   * Total number of pages for pagination controls.
   *
   * @returns Page count
   */
  totalPages(): number {
    return Math.max(1, Math.ceil(this.rows().length / this.pageSize()));
  }

  /**
   * Updates name search on the store (debounced in selectors).
   *
   * @param value - Search text
   */
  onSearchChange(value: string): void {
    this.nameFilter.set(value);
    this.store.setSearchTerm(value);
    this.pageIndex.set(0);
  }

  /**
   * Applies type and total stat filters.
   */
  applyFilters(): void {
    this.store.setFilters(this.typeFilter(), this.totalMin(), this.totalMax());
    this.pageIndex.set(0);
  }

  /**
   * Sorts by column header click.
   *
   * @param key - Column property key
   */
  sortBy(key: string): void {
    if (this.sortKey() === key) {
      const dir = this.sortDir() === 'asc' ? 'desc' : 'asc';
      this.sortDir.set(dir);
      this.store.setSort(key, dir);
    } else {
      this.sortKey.set(key);
      this.sortDir.set('asc');
      this.store.setSort(key, 'asc');
    }
  }

  /**
   * Opens detail panel for a row.
   *
   * @param row - Clicked Pokémon row
   */
  openDetail(row: PokemonTableRow): void {
    this.ui.selectPokemon(row.id);
  }

  /**
   * Closes the side panel.
   */
  closePanel(): void {
    this.ui.selectPokemon(null);
  }

  /**
   * Toggles multi-select for bulk add.
   *
   * @param id - Pokémon id
   * @param checked - Checkbox state
   */
  toggleSelect(id: number, checked: boolean): void {
    const next = new Set(this.selectedIds());
    if (checked) next.add(id);
    else next.delete(id);
    this.selectedIds.set(next);
  }

  /**
   * Adds selected Pokémon ids to team builder via UI state.
   */
  bulkAddToTeam(): void {
    const cache = this.store.getSnapshot().cache;
    const picked = [...this.selectedIds()]
      .map((id) => cache[id])
      .filter(Boolean);
    this.ui.selectedTeamPokemon.set([
      ...this.ui.selectedTeamPokemon(),
      ...picked.filter((p) => !this.ui.selectedTeamPokemon().some((x) => x.id === p.id)),
    ].slice(0, 6));
  }

  /**
   * Changes page size and resets to first page.
   *
   * @param size - Rows per page
   */
  setPageSize(size: number): void {
    this.pageSize.set(size);
    this.pageIndex.set(0);
  }

  /**
   * Goes to previous page.
   */
  prevPage(): void {
    this.pageIndex.update((p) => Math.max(0, p - 1));
  }

  /**
   * Goes to next page.
   */
  nextPage(): void {
    this.pageIndex.update((p) => Math.min(this.totalPages() - 1, p + 1));
  }
}

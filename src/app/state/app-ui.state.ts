import { isPlatformBrowser } from '@angular/common';
import { computed, effect, inject, Injectable, PLATFORM_ID, signal } from '@angular/core';
import { TRAINER_ID } from '../core/constants';
import { PokemonListItem } from '../core/models';
import { getTotalStats } from '../core/utils/pokemon-stats.util';
import { typeDistribution } from '../core/utils/type-coverage.util';

const TRAINER_STORAGE_KEY = 'pokedex-trainer-id';

/**
 * UI state using Angular signals (selected Pokémon, tabs, loading flags, trainer id).
 * Does not inject data stores — avoids circular DI with PokemonStore / TrainerStore.
 */
@Injectable({ providedIn: 'root' })
export class AppUiState {
  private readonly platformId = inject(PLATFORM_ID);

  readonly selectedPokemonId = signal<number | null>(null);
  readonly activeTab = signal<string>('pokedex');
  readonly sidebarOpen = signal(true);
  readonly currentTrainerId = signal(TRAINER_ID);

  readonly selectedTeamPokemon = signal<PokemonListItem[]>([]);

  readonly teamTotalBaseStats = computed(() =>
    this.selectedTeamPokemon().reduce((sum, p) => sum + getTotalStats(p), 0)
  );

  readonly teamTypeList = computed(() =>
    this.selectedTeamPokemon().flatMap((p) => p.types)
  );

  readonly typeCoverageSummary = computed(() => {
    const { labels, values } = typeDistribution(this.teamTypeList());
    if (!labels.length) return 'No types selected';
    return labels.map((l, i) => `${l}×${values[i]}`).join(', ');
  });

  constructor() {
    if (isPlatformBrowser(this.platformId)) {
      const saved = localStorage.getItem(TRAINER_STORAGE_KEY);
      if (saved) {
        const id = parseInt(saved, 10);
        if (!isNaN(id)) this.currentTrainerId.set(id);
      }
    }

    effect(() => {
      if (isPlatformBrowser(this.platformId)) {
        localStorage.setItem(TRAINER_STORAGE_KEY, String(this.currentTrainerId()));
      }
    });

    effect(() => {
      const id = this.selectedPokemonId();
      if (id != null) {
        console.info('[analytics] Pokémon viewed:', id);
      }
    });
  }

  /**
   * Opens or closes the detail side panel.
   *
   * @param open - Whether sidebar is visible
   */
  setSidebarOpen(open: boolean): void {
    this.sidebarOpen.set(open);
  }

  /**
   * Selects a Pokémon for charts and detail panel.
   *
   * @param id - Pokémon id or null to clear
   */
  selectPokemon(id: number | null): void {
    this.selectedPokemonId.set(id);
    if (id != null) this.sidebarOpen.set(true);
  }
}

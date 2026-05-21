import { ChangeDetectionStrategy, Component, inject, OnInit } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { toSignal } from '@angular/core/rxjs-interop';
import { AppUiState } from '../../state/app-ui.state';
import { TrainerStore } from '../../state/trainer.store';
import { TrainerSelectors } from '../../state/trainer.selectors';

/**
 * Main dashboard layout with navigation and collapsible sidebar.
 */
@Component({
  selector: 'app-dashboard-shell',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard-shell.component.html',
  styleUrl: './dashboard-shell.component.scss',
})
export class DashboardShellComponent implements OnInit {
  private readonly ui = inject(AppUiState);
  private readonly trainerStore = inject(TrainerStore);
  private readonly trainerSelectors = inject(TrainerSelectors);

  readonly sidebarOpen = this.ui.sidebarOpen;
  readonly activeTab = this.ui.activeTab;
  readonly trainerId = this.ui.currentTrainerId;
  readonly selectedPokemonId = this.ui.selectedPokemonId;
  readonly winRate = toSignal(this.trainerSelectors.winRate$, {
    initialValue: { wins: 0, losses: 0, ratio: 0, label: '—' },
  });

  /**
   * Loads trainer data so win rate and sidebar stats are populated.
   */
  ngOnInit(): void {
    this.trainerStore.loadAll();
  }

  /**
   * Updates active tab signal when nav link is used.
   *
   * @param tab - Route tab id
   */
  setTab(tab: string): void {
    this.ui.activeTab.set(tab);
  }

  /**
   * Toggles the left trainer sidebar visibility.
   */
  toggleSidebar(): void {
    this.ui.sidebarOpen.update((v) => !v);
  }
}

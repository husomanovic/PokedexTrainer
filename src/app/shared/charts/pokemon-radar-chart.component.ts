import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  effect,
  inject,
  input,
  PLATFORM_ID,
} from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { PokemonStat } from '../../core/models';

/**
 * Radar chart for a Pokémon's six base stats (browser only).
 */
@Component({
  selector: 'app-pokemon-radar-chart',
  standalone: true,
  imports: [BaseChartDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pokemon-radar-chart.component.html',
  styleUrl: './chart-placeholder.scss',
})
export class PokemonRadarChartComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly stats = input<PokemonStat[]>([]);
  readonly isBrowser = isPlatformBrowser(this.platformId);

  chartData: ChartConfiguration<'radar'>['data'] = {
    labels: ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'],
    datasets: [{ data: [0, 0, 0, 0, 0, 0], label: 'Base stats' }],
  };

  chartOptions: ChartConfiguration<'radar'>['options'] = {
    responsive: true,
    animation: { duration: 600 },
    scales: { r: { beginAtZero: true, max: 255 } },
  };

  constructor() {
    effect(() => {
      const order = ['hp', 'attack', 'defense', 'special-attack', 'special-defense', 'speed'];
      const values = order.map((key) => {
        const s = this.stats().find((x) => x.key === key);
        return s?.base_stat ?? 0;
      });
      this.chartData = {
        labels: ['HP', 'Atk', 'Def', 'SpA', 'SpD', 'Spe'],
        datasets: [
          {
            data: values,
            label: 'Base stats',
            backgroundColor: 'rgba(59, 130, 246, 0.35)',
            borderColor: '#3b82f6',
          },
        ],
      };
    });
  }
}

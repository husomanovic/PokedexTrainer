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
import { MonthlyBattleStats } from '../../state/trainer.selectors';

/**
 * Grouped bar chart: wins vs losses per month (browser only).
 */
@Component({
  selector: 'app-battle-bar-chart',
  standalone: true,
  imports: [BaseChartDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './battle-bar-chart.component.html',
  styleUrl: './chart-placeholder.scss',
})
export class BattleBarChartComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly monthly = input<MonthlyBattleStats[]>([]);
  readonly isBrowser = isPlatformBrowser(this.platformId);

  chartData: ChartConfiguration<'bar'>['data'] = { labels: [], datasets: [] };
  chartOptions: ChartConfiguration<'bar'>['options'] = {
    responsive: true,
    animation: { duration: 700 },
    scales: { x: { stacked: false }, y: { beginAtZero: true } },
  };

  constructor() {
    effect(() => {
      const rows = this.monthly();
      this.chartData = {
        labels: rows.map((r) => r.month),
        datasets: [
          { label: 'Wins', data: rows.map((r) => r.wins), backgroundColor: '#22c55e' },
          { label: 'Losses', data: rows.map((r) => r.losses), backgroundColor: '#ef4444' },
        ],
      };
    });
  }
}

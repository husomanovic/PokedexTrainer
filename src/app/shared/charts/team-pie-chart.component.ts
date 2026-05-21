import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  PLATFORM_ID,
} from '@angular/core';
import { BaseChartDirective } from 'ng2-charts';
import { ChartConfiguration } from 'chart.js';
import { typeDistribution } from '../../core/utils/type-coverage.util';
import { typeColor } from '../../core/utils/type-colors.util';

/**
 * Doughnut chart showing type distribution on a team (browser only — Chart.js needs canvas).
 */
@Component({
  selector: 'app-team-pie-chart',
  standalone: true,
  imports: [BaseChartDirective],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './team-pie-chart.component.html',
  styleUrl: './chart-placeholder.scss',
})
export class TeamPieChartComponent {
  private readonly platformId = inject(PLATFORM_ID);

  readonly types = input<string[]>([]);
  readonly isBrowser = isPlatformBrowser(this.platformId);

  private dist = computed(() => typeDistribution(this.types()));

  chartData: ChartConfiguration<'doughnut'>['data'] = { labels: [], datasets: [] };
  chartOptions: ChartConfiguration<'doughnut'>['options'] = {
    responsive: true,
    animation: { duration: 600 },
  };

  constructor() {
    effect(() => {
      const { labels, values } = this.dist();
      this.chartData = {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: labels.map((l) => typeColor(l)),
          },
        ],
      };
    });
  }
}

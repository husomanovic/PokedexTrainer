import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { DatePipe } from '@angular/common';
import { Subscription } from 'rxjs';
import { TRAINER_ID } from '../../core/constants';
import { BattleLogLiveService } from '../../core/graphql/battle-log-live.service';
import { LocalGraphqlService } from '../../core/graphql/local.service';
import { TrainerStore } from '../../state/trainer.store';
import { TrainerSelectors } from '../../state/trainer.selectors';
import { BattleBarChartComponent } from '../../shared/charts/battle-bar-chart.component';

/**
 * Battle history, logging, monthly chart, and simulated live log feed.
 */
@Component({
  selector: 'app-battles',
  standalone: true,
  imports: [FormsModule, DatePipe, BattleBarChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './battles.component.html',
  styleUrl: './battles.component.scss',
})
export class BattlesComponent implements OnInit, OnDestroy {
  private readonly local = inject(LocalGraphqlService);
  private readonly liveFeed = inject(BattleLogLiveService);
  private readonly store = inject(TrainerStore);
  private readonly selectors = inject(TrainerSelectors);
  private readonly destroyRef = inject(DestroyRef);

  readonly battles = toSignal(this.selectors.battleHistory$, { initialValue: [] });
  readonly monthly = toSignal(this.selectors.battlesPerMonth$, { initialValue: [] });
  readonly winRate = toSignal(this.selectors.winRate$, {
    initialValue: { wins: 0, losses: 0, ratio: 0, label: '0% wins' },
  });
  readonly teams = toSignal(this.selectors.teams$, { initialValue: [] });

  readonly feed = signal<import('../../core/models').BattleLog[]>([]);
  readonly message = signal<string | null>(null);

  opponent = '';
  result: 'win' | 'loss' = 'win';
  teamId = 1;
  scoreTrainer = 3;
  scoreOpponent = 1;
  date = new Date().toISOString().slice(0, 10);

  private sub?: Subscription;

  /**
   * Loads trainer battles and starts live log polling.
   */
  ngOnInit(): void {
    this.store.loadAll();
    this.sub = this.liveFeed
      .getLiveFeed()
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((entries) => this.feed.set(entries));
  }

  /**
   * Stops live feed and resets seen ids.
   */
  ngOnDestroy(): void {
    this.sub?.unsubscribe();
    this.liveFeed.reset();
  }

  /**
   * Logs a new battle via GraphQL mutation.
   */
  logBattle(): void {
    const battle = {
      trainer_id: TRAINER_ID,
      opponent_name: this.opponent.trim(),
      team_id: this.teamId,
      result: this.result,
      date: this.date,
      score_trainer: this.scoreTrainer,
      score_opponent: this.scoreOpponent,
    };
    if (!battle.opponent_name) {
      this.message.set('Opponent name required.');
      return;
    }
    this.local.createBattle(battle).subscribe({
      next: (created) => {
        this.message.set(`Battle logged vs ${created.opponent_name}`);
        this.store.loadAll();
        this.local
          .createBattleLog({
            battle_id: Number(created.id),
            timestamp: new Date().toISOString(),
            message: `Battle vs ${created.opponent_name} ended (${this.result}).`,
            severity: this.result === 'win' ? 'success' : 'danger',
          })
          .subscribe();
        this.opponent = '';
      },
      error: () => this.message.set('Failed to log battle.'),
    });
  }

  /**
   * Inserts a test log line for the live feed demo.
   */
  simulateLogLine(): void {
    const battleId = this.battles()[0]?.id ?? 1;
    this.local
      .createBattleLog({
        battle_id: battleId,
        timestamp: new Date().toISOString(),
        message: `Simulated event at ${new Date().toLocaleTimeString()}`,
        severity: 'info',
      })
      .subscribe({
        next: () => this.message.set('Log line added — appears on next poll (≤5s).'),
      });
  }
}

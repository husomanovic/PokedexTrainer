import { TestBed } from '@angular/core/testing';
import { firstValueFrom } from 'rxjs';
import { Battle } from '../core/models';
import { provideMockGraphql } from '../testing/test-providers';
import { TrainerSelectors } from './trainer.selectors';
import { TrainerStore } from './trainer.store';

describe('TrainerSelectors', () => {
  let selectors: TrainerSelectors;
  let store: TrainerStore;

  const battle = (id: number, result: 'win' | 'loss'): Battle => ({
    id,
    trainer_id: 1,
    opponent_name: 'Rival',
    team_id: 1,
    result,
    date: '2024-06-01',
    score_trainer: 3,
    score_opponent: 1,
  });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideMockGraphql() });
    store = TestBed.inject(TrainerStore);
    selectors = TestBed.inject(TrainerSelectors);
  });

  it('winRate$ computes wins, losses, and label', async () => {
    store.setBattles([battle(1, 'win'), battle(2, 'win'), battle(3, 'loss')]);
    const rate = await firstValueFrom(selectors.winRate$);
    expect(rate.wins).toBe(2);
    expect(rate.losses).toBe(1);
    expect(rate.label).toBe('67% wins');
  });
});

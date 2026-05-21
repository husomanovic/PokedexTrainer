import { TestBed } from '@angular/core/testing';
import { provideMockGraphql } from '../testing/test-providers';
import { TrainerStore } from './trainer.store';
import { Team } from '../core/models';

describe('TrainerStore', () => {
  let store: TrainerStore;

  const team = (id: number, name: string): Team => ({
    id,
    trainer_id: 1,
    name,
    pokemon_ids: [1, 2],
    created_at: '2024-01-01T00:00:00Z',
  });

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: provideMockGraphql() });
    store = TestBed.inject(TrainerStore);
    store.setTeams([team(1, 'Kanto Starters'), team(2, 'Johto Squad')]);
  });

  it('isTeamNameTaken is case-insensitive', () => {
    expect(store.isTeamNameTaken('kanto starters')).toBeTrue();
    expect(store.isTeamNameTaken('Unique Name')).toBeFalse();
  });

  it('isTeamNameTaken ignores the team being edited', () => {
    expect(store.isTeamNameTaken('Kanto Starters', 1)).toBeFalse();
    expect(store.isTeamNameTaken('Johto Squad', 1)).toBeTrue();
  });

  it('setTrainer updates trainer in snapshot', () => {
    store.setTrainer({
      id: 1,
      name: 'Ash',
      badge_count: 8,
      region: 'Kanto',
      avatar_url: '',
      rank: 'Champion',
    });
    expect(store.getSnapshot().trainer?.name).toBe('Ash');
  });
});

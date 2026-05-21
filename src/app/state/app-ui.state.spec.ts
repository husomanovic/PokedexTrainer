import { TestBed } from '@angular/core/testing';
import { PLATFORM_ID } from '@angular/core';
import { AppUiState } from './app-ui.state';
import { PokemonListItem } from '../core/models';

describe('AppUiState (signals)', () => {
  let ui: AppUiState;

  const pokemon = (id: number, types: string[]): PokemonListItem => ({
    id,
    name: `Mon${id}`,
    height: 1,
    weight: 1,
    types,
    spriteUrl: null,
    stats: [{ key: 'hp', name: 'hp', base_stat: 50 }],
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [{ provide: PLATFORM_ID, useValue: 'browser' }],
    });
    ui = TestBed.inject(AppUiState);
  });

  it('teamTotalBaseStats computed sums selected team', () => {
    ui.selectedTeamPokemon.set([pokemon(1, ['Fire']), pokemon(2, ['Water'])]);
    expect(ui.teamTotalBaseStats()).toBe(100);
  });

  it('selectPokemon sets selectedPokemonId signal', () => {
    ui.selectPokemon(25);
    expect(ui.selectedPokemonId()).toBe(25);
    ui.selectPokemon(null);
    expect(ui.selectedPokemonId()).toBeNull();
  });

  it('typeCoverageSummary lists type counts', () => {
    ui.selectedTeamPokemon.set([pokemon(1, ['Fire', 'Flying'])]);
    expect(ui.typeCoverageSummary()).toContain('Fire');
  });
});

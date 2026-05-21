import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  model,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { FormArray, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { debounceTime, distinctUntilChanged, of, switchMap } from 'rxjs';
import { uniqueTeamNameValidator } from '../../core/validators/team-name.validator';
import { TRAINER_ID } from '../../core/constants';
import { HELD_ITEMS } from '../../core/data/held-items';
import { PokemonListItem } from '../../core/models';
import { PokeApiGraphqlService } from '../../core/graphql/pokeapi.service';
import { weaknessGapWarning } from '../../core/utils/type-coverage.util';
import { AppUiState } from '../../state/app-ui.state';
import { PokemonStore } from '../../state/pokemon.store';
import { TrainerStore } from '../../state/trainer.store';
import { TrainerSelectors } from '../../state/trainer.selectors';
import { TeamPieChartComponent } from '../../shared/charts/team-pie-chart.component';
import { TypeBadgeComponent } from '../../shared/type-badge/type-badge.component';

/**
 * Advanced team builder with autocomplete, dynamic members, and competitive mode.
 */
@Component({
  selector: 'app-team-builder',
  standalone: true,
  imports: [ReactiveFormsModule, TypeBadgeComponent, TeamPieChartComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './team-builder.component.html',
  styleUrl: './team-builder.component.scss',
})
export class TeamBuilderComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly api = inject(PokeApiGraphqlService);
  private readonly store = inject(TrainerStore);
  private readonly pokemonStore = inject(PokemonStore);
  readonly ui = inject(AppUiState);
  private readonly destroyRef = inject(DestroyRef);
  private readonly trainerSelectors = inject(TrainerSelectors);

  readonly teams = toSignal(this.trainerSelectors.teams$, { initialValue: [] });
  readonly teamTotalStats = this.ui.teamTotalBaseStats;
  readonly heldItems = HELD_ITEMS;
  readonly typeaheadResults = signal<PokemonListItem[]>([]);
  readonly advisory = signal<string | null>(null);
  readonly saveMessage = signal<string | null>(null);
  readonly competitive = model(false);

  form!: FormGroup;
  typeaheadControl!: FormControl;

  /**
   * Builds reactive form and loads trainer teams.
   */
  ngOnInit(): void {
    this.typeaheadControl = this.fb.control('');
    this.store.loadAll();
    this.form = this.fb.group({
      name: [
        '',
        [Validators.required, Validators.minLength(3), Validators.maxLength(30)],
        [uniqueTeamNameValidator((name) => this.store.isTeamNameTaken(name))],
      ],
      members: this.fb.array([], [Validators.minLength(1), Validators.maxLength(6)]),
      competitive: [false],
      tier: ['OU'],
    });

    this.typeaheadControl.valueChanges
      .pipe(
        debounceTime(300),
        distinctUntilChanged(),
        switchMap((term) => {
          const t = (term ?? '').trim();
          if (t.length < 2) return of([]);
          const cached = Object.values(this.pokemonStore.getSnapshot().cache).filter((p) =>
            p.name.toLowerCase().includes(t.toLowerCase())
          );
          if (cached.length) return of(cached.slice(0, 8));
          return this.api.searchByName(t, 8);
        }),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe((list) => {
        this.typeaheadResults.set(list);
        list.forEach((p) => this.pokemonStore.upsertCache([p]));
      });

    const fromTable = this.ui.selectedTeamPokemon();
    fromTable.forEach((p) => this.addMember(p));
  }

  /**
   * Returns the members FormArray.
   *
   * @returns Pokémon member controls
   */
  members(): FormArray {
    return this.form.get('members') as FormArray;
  }

  /**
   * Adds a Pokémon chip to the team (max 6).
   *
   * @param pokemon - Selected Pokémon
   */
  addMember(pokemon: PokemonListItem): void {
    if (this.members().length >= 6) return;
    if (this.members().controls.some((c) => c.value.pokemonId === pokemon.id)) return;

    const group = this.fb.group({
      pokemonId: [pokemon.id],
      name: [pokemon.name],
      types: [pokemon.types],
      spriteUrl: [pokemon.spriteUrl],
      nickname: [''],
      heldItem: ['None'],
      evHp: [0],
      evAtk: [0],
      evDef: [0],
      evSpa: [0],
      evSpd: [0],
      evSpe: [0],
    });
    this.members().push(group);
    this.syncUiTeam();
    this.updateAdvisory();
    this.typeaheadControl.setValue('');
    this.typeaheadResults.set([]);
  }

  /**
   * Removes member at index.
   *
   * @param index - FormArray index
   */
  removeMember(index: number): void {
    this.members().removeAt(index);
    this.syncUiTeam();
    this.updateAdvisory();
  }

  /**
   * Toggles competitive mode extra fields.
   *
   * @param on - Whether competitive mode is enabled
   */
  setCompetitive(on: boolean): void {
    this.competitive.set(on);
    this.form.patchValue({ competitive: on });
  }

  /** Reads competitive model in template bindings. */
  competitiveOn(): boolean {
    return this.competitive();
  }

  /**
   * Validates EV sum per member when competitive mode is on.
   *
   * @param index - Member index
   * @returns Error message or null
   */
  evSumError(index: number): string | null {
    if (!this.competitiveOn()) return null;
    const g = this.members().at(index).value;
    const sum =
      (g.evHp || 0) +
      (g.evAtk || 0) +
      (g.evDef || 0) +
      (g.evSpa || 0) +
      (g.evSpd || 0) +
      (g.evSpe || 0);
    return sum !== 510 ? `EVs must sum to 510 (current ${sum})` : null;
  }

  /**
   * Submits team with optimistic store update.
   */
  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      const reasons: string[] = [];
      const name = this.form.get('name');
      if (name?.hasError('required')) reasons.push('enter a team name');
      if (name?.hasError('minlength')) reasons.push('team name must be at least 3 characters');
      if (name?.hasError('teamNameTaken')) reasons.push('that team name already exists');
      if (this.members().hasError('minlength')) reasons.push('add at least one Pokémon');
      this.saveMessage.set(
        reasons.length
          ? `Cannot save: ${reasons.join('; ')}.`
          : 'Cannot save: fix the highlighted form errors.'
      );
      return;
    }
    const ids = this.members().controls.map((c) => c.value.pokemonId as number);
    const payload = {
      trainer_id: TRAINER_ID,
      name: this.form.value.name as string,
      pokemon_ids: ids,
      created_at: new Date().toISOString(),
    };
    this.store.createTeamOptimistic(payload).subscribe({
      next: () => this.saveMessage.set('Team saved (optimistic → confirmed).'),
      error: () =>
        this.saveMessage.set(
          'Save failed — is mock GraphQL running? (npm run mock:graphql). UI rolled back.'
        ),
    });
  }

  /**
   * Type list for pie chart from current members.
   *
   * @returns Flat type names
   */
  chartTypes(): string[] {
    return this.members().controls.flatMap((c) => (c.value.types as string[]) ?? []);
  }

  /**
   * Syncs selected Pokémon into AppUiState for computed stats.
   */
  private syncUiTeam(): void {
    const list = this.members().controls.map((c) => {
      const id = c.value.pokemonId as number;
      return this.pokemonStore.getCachedById(id);
    }).filter(Boolean) as PokemonListItem[];
    this.ui.selectedTeamPokemon.set(list);
  }

  /**
   * Updates cross-field weakness advisory banner.
   */
  private updateAdvisory(): void {
    const types = this.chartTypes();
    this.advisory.set(weaknessGapWarning(types));
  }
}

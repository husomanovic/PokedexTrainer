import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { PokemonSelectors } from '../../../state/pokemon.selectors';

/**
 * Type matchup viewer using shareReplay-backed selector data.
 */
@Component({
  selector: 'app-types-matchup',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './types-matchup.component.html',
  styleUrl: './types-matchup.component.scss',
})
export class TypesMatchupComponent implements OnInit {
  private readonly selectors = inject(PokemonSelectors);
  private readonly destroyRef = inject(DestroyRef);

  readonly effectiveness = toSignal(this.selectors.typeEffectiveness$, { initialValue: [] });
  readonly selectedName = signal<string | null>(null);

  /**
   * Subscribes to type effectiveness stream (cached with shareReplay).
   */
  ngOnInit(): void {
    this.selectors.typeEffectiveness$
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((rows) => {
        if (rows.length && !this.selectedName()) {
          this.selectedName.set(rows[0].type);
        }
      });
  }

  /**
   * Selects a type to show relations for.
   *
   * @param name - Type display name
   */
  pickType(name: string): void {
    this.selectedName.set(name);
  }

  /**
   * Returns selected type row from effectiveness list.
   *
   * @returns Selected type data or undefined
   */
  selectedRow() {
    const name = this.selectedName();
    return this.effectiveness().find((r) => r.type === name);
  }
}

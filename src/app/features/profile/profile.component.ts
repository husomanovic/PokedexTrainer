import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  inject,
  OnInit,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { TRAINER_ID } from '../../core/constants';
import { Trainer } from '../../core/models';
import { LocalGraphqlService } from '../../core/graphql/local.service';
import { AppUiState } from '../../state/app-ui.state';
import { TrainerStore } from '../../state/trainer.store';
import { TrainerSelectors } from '../../state/trainer.selectors';

/**
 * Trainer profile editor backed by the trainer store.
 */
@Component({
  selector: 'app-profile',
  standalone: true,
  imports: [ReactiveFormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './profile.component.html',
  styleUrl: './profile.component.scss',
})
export class ProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly local = inject(LocalGraphqlService);
  private readonly store = inject(TrainerStore);
  private readonly selectors = inject(TrainerSelectors);
  private readonly destroyRef = inject(DestroyRef);

  readonly ui = inject(AppUiState);
  readonly message = signal<string | null>(null);
  readonly saving = signal(false);
  /** Avatar URL for template (OnPush-safe; form patch alone does not refresh the view). */
  readonly avatarUrl = signal('');

  readonly form = this.fb.nonNullable.group({
    name: ['', [Validators.required]],
    region: [''],
    rank: [''],
    badge_count: [0, [Validators.min(0)]],
    avatar_url: [''],
  });

  /**
   * Loads trainer and patches the reactive form when data arrives.
   */
  ngOnInit(): void {
    const trainerId = this.ui.currentTrainerId();
    this.store.loadAll(trainerId);

    this.selectors.trainer$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((t) => {
      if (t) {
        const url = (t.avatar_url ?? '').trim();
        this.avatarUrl.set(url);
        this.form.patchValue({
          name: t.name,
          region: t.region,
          rank: t.rank,
          badge_count: t.badge_count,
          avatar_url: url,
        });
      }
    });

    this.form.controls.avatar_url.valueChanges
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((url) => this.avatarUrl.set((url ?? '').trim()));
  }

  /**
   * Submits updateTrainer mutation with current form values.
   */
  save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      this.message.set('Please fix form errors before saving.');
      return;
    }

    const v = this.form.getRawValue();
    const payload: Trainer = {
      id: this.ui.currentTrainerId() || TRAINER_ID,
      name: v.name.trim(),
      region: v.region.trim(),
      rank: v.rank.trim(),
      badge_count: Number(v.badge_count),
      avatar_url: v.avatar_url.trim(),
    };

    this.saving.set(true);
    this.message.set(null);

    this.local.updateTrainer(payload).subscribe({
      next: (updated) => {
        this.store.setTrainer(updated);
        const url = (updated.avatar_url ?? '').trim();
        this.avatarUrl.set(url);
        this.form.patchValue({
          name: updated.name,
          region: updated.region,
          rank: updated.rank,
          badge_count: updated.badge_count,
          avatar_url: url,
        });
        this.message.set('Profile updated successfully.');
        this.saving.set(false);
      },
      error: () => {
        this.message.set(
          'Save failed. Start mock server: npm run mock:graphql (port 4000).'
        );
        this.saving.set(false);
      },
    });
  }
}

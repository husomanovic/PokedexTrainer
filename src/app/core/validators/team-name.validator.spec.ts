import { FormControl } from '@angular/forms';
import { fakeAsync, tick } from '@angular/core/testing';
import { uniqueTeamNameValidator } from './team-name.validator';

describe('uniqueTeamNameValidator', () => {
  it('returns teamNameTaken when name already exists', fakeAsync(() => {
    const control = new FormControl('Kanto Starters', {
      asyncValidators: [uniqueTeamNameValidator((name) => name.toLowerCase() === 'kanto starters')],
    });

    let errors: Record<string, boolean> | null = null;
    control.statusChanges.subscribe(() => {
      errors = control.errors as Record<string, boolean> | null;
    });

    tick(500);
    expect(control.hasError('teamNameTaken')).toBeTrue();
  }));

  it('returns null when name is available', fakeAsync(() => {
    const control = new FormControl('New Squad', {
      asyncValidators: [uniqueTeamNameValidator(() => false)],
    });

    tick(500);
    expect(control.errors).toBeNull();
  }));
});

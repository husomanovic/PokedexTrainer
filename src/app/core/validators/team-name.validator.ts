import { AbstractControl, AsyncValidatorFn, ValidationErrors } from '@angular/forms';
import { debounceTime, distinctUntilChanged, map, Observable, of } from 'rxjs';

/**
 * Async validator: team name must not already exist for the trainer.
 *
 * @param isTaken - Returns true when the name is already used
 * @returns AsyncValidatorFn for reactive form controls
 */
export function uniqueTeamNameValidator(
  isTaken: (name: string) => boolean
): AsyncValidatorFn {
  return (control: AbstractControl): Observable<ValidationErrors | null> =>
    of(control.value).pipe(
      debounceTime(400),
      distinctUntilChanged(),
      map((name) => (isTaken(String(name ?? '').trim()) ? { teamNameTaken: true } : null))
    );
}

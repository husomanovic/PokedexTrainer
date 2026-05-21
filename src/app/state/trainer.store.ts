import { Injectable, inject } from '@angular/core';
import { BehaviorSubject, catchError, Observable, tap, throwError } from 'rxjs';
import { TRAINER_ID } from '../core/constants';
import { Battle, BattleLog, Team, Trainer } from '../core/models';
import { LocalGraphqlService } from '../core/graphql/local.service';

export interface TrainerStoreState {
  trainer: Trainer | null;
  teams: Team[];
  battles: Battle[];
  battleLogs: BattleLog[];
  loading: boolean;
}

const INITIAL: TrainerStoreState = {
  trainer: null,
  teams: [],
  battles: [],
  battleLogs: [],
  loading: false,
};

/**
 * BehaviorSubject store for trainer, teams, battles, and logs.
 */
@Injectable({ providedIn: 'root' })
export class TrainerStore {
  private readonly api = inject(LocalGraphqlService);

  private readonly state$ = new BehaviorSubject<TrainerStoreState>(INITIAL);

  readonly stateChanges$ = this.state$.asObservable();

  /**
   * Returns the current trainer store snapshot.
   *
   * @returns Current state
   */
  getSnapshot(): TrainerStoreState {
    return this.state$.getValue();
  }

  /**
   * Loads trainer profile, teams, and battles from local GraphQL.
   *
   * @param trainerId - Trainer id to load
   */
  loadAll(trainerId = TRAINER_ID): void {
    this.patch({ loading: true });
    this.api.getTrainer(trainerId).subscribe({
      next: (trainer) => {
        this.patch({ trainer, loading: false });
      },
      error: () => this.patch({ loading: false }),
    });
    this.api.getTeams(trainerId).subscribe({
      next: (teams) => this.patch({ teams }),
    });
    this.api.getBattles(trainerId).subscribe({
      next: (battles) => this.patch({ battles }),
    });
    this.api.getBattleLogs().subscribe({
      next: (battleLogs) => this.patch({ battleLogs }),
    });
  }

  /**
   * Creates a team with optimistic UI update; rolls back on error.
   *
   * @param team - Team payload without id
   * @returns Observable that completes when server confirms
   */
  createTeamOptimistic(team: Omit<Team, 'id'>): Observable<Team> {
    const tempId = -Date.now();
    const optimistic: Team = { ...team, id: tempId };
    const previous = this.getSnapshot().teams;
    this.patch({ teams: [...previous, optimistic] });

    return this.api.createTeam(team).pipe(
      tap((created) => {
        const teams = this.getSnapshot().teams.map((t) =>
          t.id === tempId ? created : t
        );
        this.patch({ teams });
      }),
      catchError((err) => {
        this.patch({ teams: previous });
        return throwError(() => err);
      })
    );
  }

  /**
   * Updates trainer profile in store after mutation.
   *
   * @param trainer - Updated trainer
   */
  setTrainer(trainer: Trainer): void {
    this.patch({ trainer });
  }

  /**
   * Replaces teams array in store.
   *
   * @param teams - Full teams list
   */
  setTeams(teams: Team[]): void {
    this.patch({ teams });
  }

  /**
   * Replaces battles in store.
   *
   * @param battles - Battle history
   */
  setBattles(battles: Battle[]): void {
    this.patch({ battles });
  }

  /**
   * Checks if a team name already exists (for async validator).
   *
   * @param name - Proposed team name
   * @param excludeId - Team id to ignore when editing
   * @returns true if name is taken
   */
  isTeamNameTaken(name: string, excludeId?: number): boolean {
    const lower = name.trim().toLowerCase();
    return this.getSnapshot().teams.some(
      (t) => t.name.toLowerCase() === lower && t.id !== excludeId
    );
  }

  /**
   * Merges partial state into BehaviorSubject.
   *
   * @param partial - Fields to update
   */
  private patch(partial: Partial<TrainerStoreState>): void {
    this.state$.next({ ...this.getSnapshot(), ...partial });
  }
}

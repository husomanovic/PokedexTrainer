import { Injectable, inject } from '@angular/core';
import { DocumentNode } from 'graphql';
import { Apollo } from 'apollo-angular';
import { map, Observable } from 'rxjs';
import { TRAINER_ID } from '../constants';
import { Battle, BattleLog, Team, Trainer } from '../models';
import {
  CREATE_BATTLE,
  CREATE_BATTLE_LOG,
  CREATE_TEAM,
  DELETE_TEAM,
  GET_BATTLES,
  GET_BATTLE_LOGS,
  GET_TEAMS,
  GET_TRAINER,
  UPDATE_TEAM,
  UPDATE_TRAINER,
} from './local.operations';

/**
 * GraphQL client for the local json-graphql-server mock API.
 */
@Injectable({ providedIn: 'root' })
export class LocalGraphqlService {
  private readonly apollo = inject(Apollo).use('local');

  /**
   * Fetches one trainer by id from the local server.
   *
   * @param id - Trainer primary key
   * @returns Observable of trainer or null
   */
  getTrainer(id = TRAINER_ID): Observable<Trainer | null> {
    return this.apollo
      .query<{ Trainer: Trainer }>({
        query: GET_TRAINER,
        variables: { id: String(id) },
        fetchPolicy: 'network-only',
      })
      .pipe(map((r) => (r.data?.Trainer ? this.normalizeTrainer(r.data.Trainer) : null)));
  }

  /**
   * Fetches all teams for a trainer.
   *
   * @param trainerId - Trainer id filter
   * @returns Observable of team array
   */
  getTeams(trainerId = TRAINER_ID): Observable<Team[]> {
    return this.apollo
      .query<{ allTeams: Team[] }>({
        query: GET_TEAMS,
        variables: { trainerId: String(trainerId) },
        fetchPolicy: 'network-only',
      })
      .pipe(map((r) => (r.data?.allTeams ?? []).map((t) => this.normalizeTeam(t))));
  }

  /**
   * Fetches battle history for a trainer.
   *
   * @param trainerId - Trainer id filter
   * @returns Observable of battles
   */
  getBattles(trainerId = TRAINER_ID): Observable<Battle[]> {
    return this.apollo
      .query<{ allBattles: Battle[] }>({
        query: GET_BATTLES,
        variables: { trainerId: String(trainerId) },
        fetchPolicy: 'network-only',
      })
      .pipe(map((r) => (r.data?.allBattles ?? []).map((b) => this.normalizeBattle(b))));
  }

  /**
   * Fetches all battle log lines (for polling live feed).
   *
   * @returns Observable of log entries
   */
  getBattleLogs(): Observable<BattleLog[]> {
    return this.apollo
      .query<{ allBattleLogs: BattleLog[] }>({
        query: GET_BATTLE_LOGS,
        fetchPolicy: 'network-only',
      })
      .pipe(map((r) => (r.data?.allBattleLogs ?? []).map((l) => this.normalizeBattleLog(l))));
  }

  /**
   * Creates a new team via local GraphQL mutation.
   *
   * @param team - Team without id
   * @returns Observable of created team
   */
  createTeam(team: Omit<Team, 'id'>): Observable<Team> {
    return this.mutateEntity<Team>(CREATE_TEAM, 'createTeam', team).pipe(
      map((t) => this.normalizeTeam(t))
    );
  }

  /**
   * Updates an existing team.
   *
   * @param team - Full team with id
   * @returns Observable of updated team
   */
  updateTeam(team: Team): Observable<Team> {
    return this.mutateEntity<Team>(UPDATE_TEAM, 'updateTeam', team).pipe(
      map((t) => this.normalizeTeam(t))
    );
  }

  /**
   * Deletes a team by id.
   *
   * @param id - Team id
   * @returns Observable with deleted id
   */
  deleteTeam(id: number): Observable<{ id: number }> {
    return this.apollo
      .mutate<{ deleteTeam: { id: number } }>({
        mutation: DELETE_TEAM,
        variables: { id: String(id) },
      })
      .pipe(map((r) => r.data!.deleteTeam));
  }

  /**
   * Logs a new battle result.
   *
   * @param battle - Battle without id
   * @returns Observable of created battle
   */
  createBattle(battle: Omit<Battle, 'id'>): Observable<Battle> {
    return this.mutateEntity<Battle>(CREATE_BATTLE, 'createBattle', battle).pipe(
      map((b) => this.normalizeBattle(b))
    );
  }

  /**
   * Updates trainer profile fields.
   *
   * @param trainer - Trainer record with id
   * @returns Observable of updated trainer
   */
  updateTrainer(trainer: Trainer): Observable<Trainer> {
    return this.mutateEntity<Trainer>(UPDATE_TRAINER, 'updateTrainer', trainer).pipe(
      map((t) => this.normalizeTrainer(t))
    );
  }

  /**
   * Appends a line to the battle log.
   *
   * @param entry - Log entry without id
   * @returns Observable of created log row
   */
  createBattleLog(entry: Omit<BattleLog, 'id'>): Observable<BattleLog> {
    return this.mutateEntity<BattleLog>(CREATE_BATTLE_LOG, 'createBattleLog', entry).pipe(
      map((l) => this.normalizeBattleLog(l))
    );
  }

  /**
   * Runs a json-graphql-server v3 mutation (flat field args, not JSON `data`).
   *
   * @param mutation - GraphQL mutation document
   * @param field - Response field name
   * @param payload - Entity fields; `id` and `*_id` keys are sent as GraphQL IDs
   * @returns Observable of mutation result
   */
  private mutateEntity<T>(
    mutation: DocumentNode,
    field: string,
    payload: object
  ): Observable<T> {
    const variables: Record<string, unknown> = {};
    const record = payload as Record<string, unknown>;
    for (const [key, value] of Object.entries(record)) {
      if (value === undefined) continue;
      if (key === 'id' || key.endsWith('_id')) {
        variables[key] = String(value);
      } else {
        variables[key] = value;
      }
    }
    return this.apollo
      .mutate<Record<string, T>>({
        mutation,
        variables,
      })
      .pipe(map((r) => r.data![field]));
  }

  private normalizeTrainer(t: Trainer): Trainer {
    return { ...t, id: Number(t.id) };
  }

  private normalizeTeam(t: Team): Team {
    return {
      ...t,
      id: Number(t.id),
      trainer_id: Number(t.trainer_id),
      pokemon_ids: (t.pokemon_ids ?? []).map((id) => Number(id)),
    };
  }

  private normalizeBattle(b: Battle): Battle {
    return {
      ...b,
      id: Number(b.id),
      trainer_id: Number(b.trainer_id),
      team_id: Number(b.team_id),
    };
  }

  private normalizeBattleLog(l: BattleLog): BattleLog {
    return { ...l, id: Number(l.id), battle_id: Number(l.battle_id) };
  }
}

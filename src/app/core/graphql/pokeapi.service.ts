import { Injectable, inject } from '@angular/core';
import { DocumentNode } from 'graphql';
import { Apollo } from 'apollo-angular';
import { delay, map, Observable, retry, timer } from 'rxjs';
import { PokemonDetail, PokemonListItem, TypeMatchup } from '../models';
import { formatPokemonName, parseSpriteUrl } from '../utils/sprite.util';
import {
  GET_ABILITIES,
  GET_POKEMON_BY_ID,
  GET_POKEMON_LIST,
  GET_TYPES,
  SEARCH_POKEMON_BY_NAME,
} from './pokeapi.operations';

/**
 * GraphQL client for the public PokéAPI endpoint with retry logic.
 */
@Injectable({ providedIn: 'root' })
export class PokeApiGraphqlService {
  private readonly apollo = inject(Apollo).use('pokeapi');

  /**
   * Fetches paginated Pokémon from the PokéAPI GraphQL endpoint.
   * Results should be cached in the store to avoid redundant network calls.
   *
   * @param limit - Number of Pokémon to fetch per page
   * @param offset - Starting index for pagination
   * @returns Observable of Pokémon list items
   */
  getPokemonList(limit: number, offset: number): Observable<PokemonListItem[]> {
    return this.queryWithRetry<{ pokemon_v2_pokemon: Record<string, unknown>[] }>(
      GET_POKEMON_LIST,
      { limit, offset }
    ).pipe(map((r) => (r.pokemon_v2_pokemon ?? []).map((p) => this.mapListItem(p))));
  }

  /**
   * Searches Pokémon by name pattern (typeahead / debounced search).
   *
   * @param term - Search text (ilike pattern without %)
   * @param limit - Max results
   * @returns Observable of matching Pokémon
   */
  searchByName(term: string, limit = 20): Observable<PokemonListItem[]> {
    return this.queryWithRetry<{ pokemon_v2_pokemon: Record<string, unknown>[] }>(
      SEARCH_POKEMON_BY_NAME,
      { pattern: `%${term}%`, limit }
    ).pipe(map((r) => (r.pokemon_v2_pokemon ?? []).map((p) => this.mapListItem(p))));
  }

  /**
   * Fetches a single Pokémon by national dex id.
   *
   * @param id - Pokémon id
   * @returns Observable of detail or null
   */
  getPokemonById(id: number): Observable<PokemonDetail | null> {
    return this.queryWithRetry<{ pokemon_v2_pokemon: Record<string, unknown>[] }>(
      GET_POKEMON_BY_ID,
      { id }
    ).pipe(
      map((r) => {
        const raw = r.pokemon_v2_pokemon?.[0];
        if (!raw) return null;
        return this.mapDetail(raw);
      })
    );
  }

  /**
   * Loads abilities for one Pokémon.
   *
   * @param pokemonId - Pokémon id
   * @returns Observable of ability rows
   */
  getAbilities(pokemonId: number): Observable<PokemonDetail['abilities']> {
    return this.queryWithRetry<{ pokemon_v2_pokemonability: Record<string, unknown>[] }>(
      GET_ABILITIES,
      { pokemonId }
    ).pipe(
      map((r) =>
        (r.pokemon_v2_pokemonability ?? []).map((row) => {
          const ability = row['pokemon_v2_ability'] as Record<string, unknown>;
          const texts =
            (ability?.['pokemon_v2_abilityeffecttexts'] as Record<string, unknown>[]) ?? [];
          const text = texts[0];
          return {
            name: formatPokemonName(String(ability?.['name'] ?? '')),
            effect: String(text?.['short_effect'] ?? text?.['effect'] ?? '—'),
            is_hidden: Boolean(row['is_hidden']),
          };
        })
      )
    );
  }

  /**
   * Fetches all types with damage relations for matchup analysis.
   *
   * @returns Observable of type matchup data
   */
  getTypeMatchups(): Observable<TypeMatchup[]> {
    return this.queryWithRetry<{ pokemon_v2_type: Record<string, unknown>[] }>(GET_TYPES).pipe(
      map((r) =>
        (r.pokemon_v2_type ?? []).map((t) => ({
          id: Number(t['id']),
          name: formatPokemonName(String(t['name'])),
          relations: (
            (t['pokemon_v2_typeefficacies'] as Record<string, unknown>[]) ?? []
          ).map((e) => ({
            target: formatPokemonName(
              String(
                (e['pokemonV2TypeByTargetTypeId'] as Record<string, unknown>)?.['name'] ?? ''
              )
            ),
            factor: Number(e['damage_factor']),
          })),
        }))
      )
    );
  }

  /**
   * Runs a GraphQL query with retry(3) and increasing delay.
   *
   * @param query - Document node
   * @param variables - Query variables
   * @returns Observable of the data payload
   */
  private queryWithRetry<T>(
    query: DocumentNode,
    variables?: Record<string, unknown>
  ): Observable<T> {
    return this.apollo
      .query<T>({ query, variables, fetchPolicy: 'network-only' })
      .pipe(
        map((r) => {
          if (r.error) {
            throw r.error;
          }
          return r.data as T;
        }),
        retry({
          count: 3,
          delay: (_err, retryCount) => timer(retryCount * 1000),
        })
      );
  }

  /**
   * Maps raw API row to list item with stat keys preserved.
   *
   * @param p - Raw GraphQL row
   * @returns Normalized list item
   */
  private mapListItem(p: Record<string, unknown>): PokemonListItem {
    return {
      id: Number(p['id']),
      name: formatPokemonName(String(p['name'])),
      height: Number(p['height']),
      weight: Number(p['weight']),
      types: ((p['pokemon_v2_pokemontypes'] as Record<string, unknown>[]) ?? []).map((t) =>
        formatPokemonName(
          String((t['pokemon_v2_type'] as Record<string, unknown>)?.['name'] ?? '')
        )
      ),
      stats: ((p['pokemon_v2_pokemonstats'] as Record<string, unknown>[]) ?? []).map((s) => {
        const key = String((s['pokemon_v2_stat'] as Record<string, unknown>)?.['name'] ?? '');
        return {
          key,
          name: formatPokemonName(key),
          base_stat: Number(s['base_stat']),
        };
      }),
      spriteUrl: parseSpriteUrl(
        (p['pokemon_v2_pokemonsprites'] as Record<string, unknown>[])?.[0]?.['sprites']
      ),
    };
  }

  /**
   * Maps raw API row to detail shape including moves and evolution.
   *
   * @param p - Raw GraphQL row
   * @returns Pokémon detail
   */
  private mapDetail(p: Record<string, unknown>): PokemonDetail {
    const species = (p['pokemon_v2_pokemonspecies'] as Record<string, unknown>[])?.[0];
    const chain = species?.['pokemon_v2_evolutionchain'] as Record<string, unknown>;
    const evoSpecies = (chain?.['pokemon_v2_pokemonspecies'] as Record<string, unknown>[]) ?? [];

    return {
      ...this.mapListItem(p),
      abilities: [],
      moves: ((p['pokemon_v2_pokemonmoves'] as Record<string, unknown>[]) ?? []).map((m) => ({
        name: formatPokemonName(
          String((m['pokemon_v2_move'] as Record<string, unknown>)?.['name'] ?? '')
        ),
        level: m['level'] != null ? Number(m['level']) : null,
      })),
      evolutionChain: evoSpecies.map((s) => ({
        id: Number(s['id']),
        name: formatPokemonName(String(s['name'])),
      })),
    };
  }
}

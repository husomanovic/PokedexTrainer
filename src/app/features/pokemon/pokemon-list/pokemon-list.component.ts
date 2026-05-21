import { LowerCasePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { POKEMON_PAGE_SIZE } from '../../../core/constants';
import { PokemonListItem } from '../../../core/models';
import { PokeApiGraphqlService } from '../../../core/graphql/pokeapi.service';

@Component({
  selector: 'app-pokemon-list',
  standalone: true,
  imports: [RouterLink, LowerCasePipe],
  templateUrl: './pokemon-list.component.html',
  styleUrl: './pokemon-list.component.scss',
})
export class PokemonListComponent implements OnInit {
  private readonly pokeApi = inject(PokeApiGraphqlService);

  readonly pageSize = POKEMON_PAGE_SIZE;
  offset = signal(0);
  loading = signal(false);
  error = signal<string | null>(null);
  pokemon = signal<PokemonListItem[]>([]);

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.pokeApi.getPokemonList(this.pageSize, this.offset()).subscribe({
      next: (list) => {
        this.pokemon.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load Pokémon from PokéAPI GraphQL.');
        this.loading.set(false);
      },
    });
  }

  nextPage(): void {
    this.offset.update((o) => o + this.pageSize);
    this.load();
  }

  prevPage(): void {
    this.offset.update((o) => Math.max(0, o - this.pageSize));
    this.load();
  }
}

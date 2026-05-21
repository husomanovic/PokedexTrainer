import { LowerCasePipe } from '@angular/common';
import { Component, inject, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PokemonDetail } from '../../../core/models';
import { PokeApiGraphqlService } from '../../../core/graphql/pokeapi.service';

@Component({
  selector: 'app-pokemon-detail',
  standalone: true,
  imports: [RouterLink, LowerCasePipe],
  templateUrl: './pokemon-detail.component.html',
  styleUrl: './pokemon-detail.component.scss',
})
export class PokemonDetailComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly pokeApi = inject(PokeApiGraphqlService);

  pokemon = signal<PokemonDetail | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    forkJoin({
      detail: this.pokeApi.getPokemonById(id),
      abilities: this.pokeApi.getAbilities(id),
    }).subscribe({
      next: ({ detail, abilities }) => {
        if (!detail) {
          this.error.set('Pokémon not found.');
        } else {
          this.pokemon.set({ ...detail, abilities });
        }
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Failed to load Pokémon details.');
        this.loading.set(false);
      },
    });
  }
}

import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  input,
  output,
  PLATFORM_ID,
  signal,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { catchError, forkJoin, of } from 'rxjs';
import { PokemonDetail, PokemonListItem } from '../../core/models';
import { getVideoIdForPokemon } from '../../core/data/pokemon-video.map';
import { PokeApiGraphqlService } from '../../core/graphql/pokeapi.service';
import { PokemonStore } from '../../state/pokemon.store';
import { PokemonRadarChartComponent } from '../charts/pokemon-radar-chart.component';
import { TypeBadgeComponent } from '../type-badge/type-badge.component';

/**
 * Slide-in detail panel with stats chart, video, and cry audio.
 */
@Component({
  selector: 'app-pokemon-detail-panel',
  standalone: true,
  imports: [PokemonRadarChartComponent, TypeBadgeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './pokemon-detail-panel.component.html',
  styleUrl: './pokemon-detail-panel.component.scss',
})
export class PokemonDetailPanelComponent {
  private readonly api = inject(PokeApiGraphqlService);
  private readonly store = inject(PokemonStore);
  private readonly sanitizer = inject(DomSanitizer);
  private readonly destroyRef = inject(DestroyRef);
  private readonly platformId = inject(PLATFORM_ID);

  readonly pokemonId = input.required<number>();
  readonly closed = output<void>();

  readonly detail = signal<PokemonDetail | null>(null);
  readonly loading = signal(false);
  readonly error = signal<string | null>(null);
  readonly videoPlaying = signal(false);
  readonly cryPlaying = signal(false);

  safeVideoUrl: SafeResourceUrl | null = null;
  cryUrl = '';

  constructor() {
    effect(() => {
      const id = this.pokemonId();
      this.load(id);
    });
  }

  /**
   * Fetches Pokémon detail; shows cache first, then full API data in browser.
   *
   * @param id - Pokémon id
   */
  load(id: number): void {
    this.error.set(null);
    this.loading.set(true);
    this.detail.set(null);

    const cached = this.store.getCachedById(id);
    if (cached) {
      this.showFromListItem(cached);
      this.loading.set(false);
    }

    if (!isPlatformBrowser(this.platformId)) {
      return;
    }

    forkJoin({
      detail: this.api.getPokemonById(id).pipe(catchError(() => of(null))),
      abilities: this.api.getAbilities(id).pipe(catchError(() => of([]))),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ detail, abilities }) => {
          if (detail) {
            this.detail.set({ ...detail, abilities });
            this.setupMedia(id, detail.spriteUrl);
          } else if (!cached) {
            this.error.set('Could not load Pokémon from PokéAPI. Check console/network.');
          }
          this.loading.set(false);
        },
        error: () => {
          this.error.set('Network error while loading Pokémon.');
          this.loading.set(false);
        },
      });
  }

  /**
   * Maps cached list row into minimal detail for instant preview.
   *
   * @param item - Cached Pokémon from store
   */
  private showFromListItem(item: PokemonListItem): void {
    this.detail.set({
      ...item,
      abilities: [],
      moves: [],
      evolutionChain: [],
    });
    this.setupMedia(item.id, item.spriteUrl);
  }

  /**
   * Builds sanitized YouTube URL and cry audio path.
   *
   * @param id - Pokémon id
   * @param sprite - Fallback artwork url
   */
  private setupMedia(id: number, sprite: string | null): void {
    const videoId = getVideoIdForPokemon(id);
    if (videoId) {
      const url = `https://www.youtube.com/embed/${videoId}?enablejsapi=1`;
      this.safeVideoUrl = this.sanitizer.bypassSecurityTrustResourceUrl(url);
    } else {
      this.safeVideoUrl = null;
    }
    this.cryUrl = `https://raw.githubusercontent.com/PokeAPI/cries/main/cries/pokemon/latest/${id}.ogg`;
  }

  /**
   * Emits close event to parent.
   */
  close(): void {
    this.closed.emit();
  }

  /**
   * Toggles overlay play state for video section.
   */
  toggleVideo(): void {
    this.videoPlaying.update((v) => !v);
  }

  /**
   * Plays Pokémon cry from PokeAPI cries repo.
   *
   * @param audio - HTML audio element reference
   */
  playCry(audio: HTMLAudioElement): void {
    audio.play();
    this.cryPlaying.set(true);
  }

  /**
   * Returns whether a mapped YouTube video exists.
   *
   * @returns true if embed URL is available
   */
  hasVideo(): boolean {
    return this.safeVideoUrl != null;
  }

  /**
   * Fallback artwork when no video is mapped.
   *
   * @returns Sprite url or empty
   */
  artwork(): string | null {
    return this.detail()?.spriteUrl ?? null;
  }
}

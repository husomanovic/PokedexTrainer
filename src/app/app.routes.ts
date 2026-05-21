import { Routes } from '@angular/router';
import { DashboardShellComponent } from './layout/dashboard-shell/dashboard-shell.component';

export const routes: Routes = [
  {
    path: '',
    component: DashboardShellComponent,
    children: [
      { path: '', redirectTo: 'pokedex', pathMatch: 'full' },
      {
        path: 'pokedex',
        loadComponent: () =>
          import('./features/pokedex/pokedex-table.component').then((m) => m.PokedexTableComponent),
      },
      { path: 'pokemon', redirectTo: 'pokedex', pathMatch: 'full' },
      {
        path: 'pokemon/:id',
        redirectTo: 'pokedex',
        pathMatch: 'full',
      },
      {
        path: 'types',
        loadComponent: () =>
          import('./features/types/types-matchup/types-matchup.component').then(
            (m) => m.TypesMatchupComponent
          ),
      },
      {
        path: 'teams',
        loadComponent: () =>
          import('./features/team-builder/team-builder.component').then((m) => m.TeamBuilderComponent),
      },
      {
        path: 'battles',
        loadComponent: () =>
          import('./features/battles/battles.component').then((m) => m.BattlesComponent),
      },
      {
        path: 'profile',
        loadComponent: () =>
          import('./features/profile/profile.component').then((m) => m.ProfileComponent),
      },
    ],
  },
];

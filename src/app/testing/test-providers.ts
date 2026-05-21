import { Provider } from '@angular/core';
import { Apollo } from 'apollo-angular';
import { of } from 'rxjs';
import { LocalGraphqlService } from '../core/graphql/local.service';

/** Mocks Apollo + local GraphQL for store/selector unit tests. */
export function provideMockGraphql(): Provider[] {
  return [
    {
      provide: Apollo,
      useValue: {
        use: () => ({
          query: () => of({ data: {} }),
          mutate: () => of({ data: {} }),
        }),
      },
    },
    {
      provide: LocalGraphqlService,
      useValue: {
        getTrainer: () => of(null),
        getTeams: () => of([]),
        getBattles: () => of([]),
        getBattleLogs: () => of([]),
        createTeam: () => of(null),
        updateTeam: () => of(null),
        deleteTeam: () => of({ id: 0 }),
        createBattle: () => of(null),
        updateTrainer: () => of(null),
        createBattleLog: () => of(null),
      },
    },
  ];
}

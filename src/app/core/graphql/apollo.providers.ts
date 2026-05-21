import { HttpLink } from 'apollo-angular/http';
import { InMemoryCache } from '@apollo/client/core';
import { APOLLO_NAMED_OPTIONS, Apollo } from 'apollo-angular';
import { LOCAL_GRAPHQL_URL, POKEAPI_GRAPHQL_URL } from '../constants';

/**
 * Registers named Apollo clients (local + pokeapi).
 * Named options must use APOLLO_NAMED_OPTIONS — not APOLLO_OPTIONS.
 */
export function provideGraphqlClients() {
  return [
    HttpLink,
    {
      provide: APOLLO_NAMED_OPTIONS,
      useFactory: (httpLink: HttpLink) => ({
        local: {
          cache: new InMemoryCache(),
          link: httpLink.create({ uri: LOCAL_GRAPHQL_URL }),
        },
        pokeapi: {
          cache: new InMemoryCache(),
          link: httpLink.create({ uri: POKEAPI_GRAPHQL_URL }),
        },
      }),
      deps: [HttpLink],
    },
    Apollo,
  ];
}

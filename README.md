# Pokédex Trainer Dashboard

Angular 19 SPA for a trainer dashboard: PokéAPI GraphQL (Pokémon data) + local mock GraphQL (trainer, teams, battles, logs).

## Prerequisites

- **Node.js** 18+ (tested on 22.x)
- **npm** 9+
- Two terminals for the app and mock API

## Setup & run

```bash
git clone https://github.com/husomanovic/PokedexTrainer
cd PokedexTrainer
npm install
```

**Terminal 1 — mock GraphQL** (required for profile, teams, battles):

```bash
npm run mock:graphql
```

→ http://localhost:4000/ (GraphiQL)

**Terminal 2 — Angular app:**

```bash
npm start
```

→ http://localhost:4200/

> Restart the mock server after editing `db.js`. Use collection key `battleLogs` (not `battle_log`) — json-graphql-server v3 fails on `battle_log` + `battle_id` relations.

### Other scripts

| Script            | Purpose                                  |
| ----------------- | ---------------------------------------- |
| `npm run build`   | Production build                         |
| `npm test`        | Unit tests (watch mode)                  |
| `npm run test:ci` | Unit tests (single run, headless Chrome) |

## Architecture

```mermaid
flowchart TB
  subgraph UI["Angular 19 (standalone, OnPush)"]
    Pokedex["/pokedex"]
    Teams["/teams"]
    Battles["/battles"]
    Profile["/profile"]
    Types["/types"]
    Shell["dashboard-shell"]
  end

  subgraph State["State layer"]
    PS["PokemonStore\nBehaviorSubject"]
    TS["TrainerStore\nBehaviorSubject"]
    UI["AppUiState\nsignals + computed"]
    SelP["PokemonSelectors"]
    SelT["TrainerSelectors"]
  end

  subgraph GraphQL["Apollo (named clients)"]
    Poke["pokeapi → beta.pokeapi.co"]
    Local["local → localhost:4000"]
  end

  subgraph Data["Data sources"]
    API["PokéAPI GraphQL"]
    Mock["json-graphql-server\ndb.js"]
  end

  Shell --> Pokedex & Teams & Battles & Profile & Types
  Pokedex --> PS & SelP & UI
  Teams --> TS & SelT & UI
  Battles --> TS & SelT
  Profile --> TS
  Types --> Poke

  PS & SelP --> Poke
  TS & SelT --> Local
  Poke --> API
  Local --> Mock

  Live["BattleLogLiveService\ninterval 5s poll"] --> Local
  Live --> Battles
```

### Folder map

| Path                            | Role                                                       |
| ------------------------------- | ---------------------------------------------------------- |
| `src/app/core/graphql/`         | Apollo providers, PokéAPI + local services, operations     |
| `src/app/state/`                | `PokemonStore`, `TrainerStore`, selectors                  |
| `src/app/state/app-ui.state.ts` | Signals: selection, sidebar, team stats                    |
| `src/app/features/`             | Route components (pokedex, teams, battles, profile, types) |
| `src/app/shared/`               | Charts, detail panel, type badges                          |
| `db.js`                         | Mock data: trainers, teams, battles, battleLogs            |

### GraphQL endpoints

| Client    | URL                                      | Used for                           |
| --------- | ---------------------------------------- | ---------------------------------- |
| `pokeapi` | `https://beta.pokeapi.co/graphql/v1beta` | List, detail, search, types        |
| `local`   | `http://localhost:4000/`                 | Trainer CRUD, teams, battles, logs |

Local mutations use **json-graphql-server v3** flat field args (`id`, `name`, …), not `data: String`.

**Live battle log:** `BattleLogLiveService` polls `allBattleLogs` every 5s (no WebSocket) — see `src/app/core/graphql/battle-log-live.service.ts`.

## Routes

| Route      | Features                                                                                                             |
| ---------- | -------------------------------------------------------------------------------------------------------------------- |
| `/pokedex` | Sortable/filterable table, pagination, full dex preload when search is empty, detail panel (video, cry, radar chart) |
| `/types`   | Type effectiveness from PokéAPI (`shareReplay`)                                                                      |
| `/teams`   | Team builder: reactive form, autocomplete, competitive EV mode, pie chart                                            |
| `/battles` | Win rate, monthly bar chart, log battle, live log polling                                                            |
| `/profile` | Trainer profile via `updateTrainer` mutation                                                                         |

Legacy `/pokemon` redirects to `/pokedex`.

## Unit tests (≥5)

| Category         | File                                                                    |
| ---------------- | ----------------------------------------------------------------------- |
| Store method     | `src/app/state/trainer.store.spec.ts` — `isTeamNameTaken`, `setTrainer` |
| Selector         | `src/app/state/trainer.selectors.spec.ts` — `winRate$`                  |
| Component signal | `src/app/features/profile/profile.component.spec.ts` — `avatarUrl`      |
| Form validator   | `src/app/core/validators/team-name.validator.spec.ts`                   |
| Utility          | `src/app/core/utils/pokemon-stats.util.spec.ts` — `toTableRow`, stats   |

Additional: `src/app/state/app-ui.state.spec.ts` (computed signals).

```bash
npm run test:ci
```

## Screenshots

Add PNG captures to `docs/screenshots/` (see [docs/screenshots/README.md](docs/screenshots/README.md)).

| Screenshot                                           | Route      |
| ---------------------------------------------------- | ---------- |
| ![Pokédex placeholder](docs/screenshots/pokedex.svg) | `/pokedex` |
| `teams.png`                                          | `/teams`   |
| `battles.png`                                        | `/battles` |
| `profile.png`                                        | `/profile` |
| `types.png`                                          | `/types`   |

Replace SVG/PNG placeholders with real app screenshots before submission.

## Assignment tasks & bonus

### Core tasks (1–8)

| #               | Status  | Notes                                                               |
| --------------- | ------- | ------------------------------------------------------------------- |
| 1 GraphQL       | Done    | Dual Apollo clients, PokéAPI + local, live log polling              |
| 2 RxJS stores   | Done    | BehaviorSubject stores, debounced selectors, optimistic team create |
| 3 Signals       | Done    | `AppUiState`, `toSignal`, effects (localStorage, analytics)         |
| 4 Charts        | Done    | Radar, bar, doughnut (`ng2-charts`, browser-only for SSR)           |
| 5 Team builder  | Done    | Reactive form, FormArray, async unique name validator               |
| 6 Pokédex table | Done    | Sort, filter, pagination, multi-select                              |
| 7 Video panel   | Done    | YouTube + cry + radar in detail panel                               |
| 8 JSDoc         | Partial | Services, stores, main features documented                          |

### Bonus / extra attempted

- Optimistic UI for team creation with rollback on error
- Live battle log via RxJS polling (documented why not WebSocket)
- Full Pokédex preload on `/pokedex` when search is empty (~1025 Pokémon)
- Type coverage advisory on team builder (non-blocking tip)
- SSR-safe charts (`isPlatformBrowser` guards)
- Profile reactive forms + avatar signal (OnPush-safe)

## Git commit convention

Use [Conventional Commits](https://www.conventionalcommits.org/):

```
feat(pokedex): preload full dex when search is empty
fix(graphql): align local mutations with json-graphql-server v3
test(store): add TrainerStore isTeamNameTaken specs
docs: add architecture diagram and setup to README
```

Suggested history when publishing:

1. `chore: initial Angular 19 project scaffold`
2. `feat(graphql): add dual Apollo clients and mock server`
3. `feat(state): add stores, selectors, and AppUiState signals`
4. `feat(ui): add pokedex, teams, battles, profile, types routes`
5. `fix(graphql): normalize IDs and v3 mutation args`
6. `test: add store, selector, validator, utility, and component specs`
7. `docs: expand README with architecture and deliverables`

## License

Educational / assignment project.

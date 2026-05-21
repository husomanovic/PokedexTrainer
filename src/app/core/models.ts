export interface PokemonStat {
  key: string;
  name: string;
  base_stat: number;
}

export interface PokemonListItem {
  id: number;
  name: string;
  height: number;
  weight: number;
  types: string[];
  stats: PokemonStat[];
  spriteUrl: string | null;
}

export interface PokemonDetail extends PokemonListItem {
  abilities: { name: string; effect: string; is_hidden: boolean }[];
  moves: { name: string; level: number | null }[];
  evolutionChain: { id: number; name: string }[];
}

export interface PokemonTableRow extends PokemonListItem {
  hp: number;
  attack: number;
  defense: number;
  spAtk: number;
  spDef: number;
  speed: number;
  total: number;
}

export interface TypeMatchup {
  id: number;
  name: string;
  relations: { target: string; factor: number }[];
}

export interface Trainer {
  id: number;
  name: string;
  badge_count: number;
  region: string;
  avatar_url: string;
  rank: string;
}

export interface Team {
  id: number;
  trainer_id: number;
  name: string;
  pokemon_ids: number[];
  created_at: string;
}

export interface Battle {
  id: number;
  trainer_id: number;
  opponent_name: string;
  team_id: number;
  result: string;
  date: string;
  score_trainer: number;
  score_opponent: number;
}

export interface BattleLog {
  id: number;
  battle_id: number;
  timestamp: string;
  message: string;
  severity: string;
}

export interface TeamBuilderMember {
  pokemonId: number;
  name: string;
  types: string[];
  spriteUrl: string | null;
  nickname: string;
  heldItem: string;
  evHp: number;
  evAtk: number;
  evDef: number;
  evSpa: number;
  evSpd: number;
  evSpe: number;
}

export interface TypeEffectivenessRow {
  attackingType: string;
  defendingType: string;
  factor: number;
}

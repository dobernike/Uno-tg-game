export interface CardData {
  color: 'red' | 'blue' | 'green' | 'yellow' | 'wild';
  type: 'number' | 'skip' | 'reverse' | 'draw_two' | 'wild' | 'wild_draw_four';
  value?: number;
}

export interface PlayerInfo {
  id: string;
  name: string;
  card_count: number;
}

export interface GameState {
  game_id: string;
  phase: 'lobby' | 'playing' | 'finished';
  players: PlayerInfo[];
  top_card: CardData | null;
  current_color: string | null;
  direction: number;
  current_player_id: string | null;
  winner_id: string | null;
  deck_size: number;
  // Personal fields — only present for the connected player
  my_hand?: CardData[];
  is_my_turn?: boolean;
  playable_indices?: number[];
}

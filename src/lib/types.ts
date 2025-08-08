export type Player = {
  id: string;
  name: string;
  color: string;
  isOnline?: boolean;
};

export type GameSettings = {
  gridSize: number;
  players: (Omit<Player, 'id' | 'isOnline'> & { id?: string | null, isOnline?: boolean})[];
};

export type GameState = 'setup' | 'playing' | 'finished';

export type LineId = `h-${number}-${number}` | `v-${number}-${number}`;
export type Lines = Record<LineId, Player['id']>;

export type SquareId = `sq-${number}-${number}`;
export type Squares = Record<SquareId, Player['id']>;

export type Scores = Record<Player['id'], number>;

export type Game = {
    settings: {
        gridSize: number;
        players: Player[];
    };
    lines: Lines;
    squares: Squares;
    scores: Scores;
    currentPlayerIndex: number;
    gameState: GameState;
    lastUpdated: number;
}

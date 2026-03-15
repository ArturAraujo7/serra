export type Suit = 'OUROS' | 'ESPADAS' | 'COPAS' | 'PAUS';
export type Rank = '3' | '4' | '5' | '6' | '7' | 'J' | 'Q' | 'K' | 'A';

export interface Card {
  id: string; // e.g. '3-OUROS'
  rank: Rank;
  suit: Suit;
}

export type GameMode = '1v1' | '2v2' | '4v4';
export type Team = 'A' | 'B';

export interface Player {
  id: string;
  name: string;
  hand: Card[];
  team: Team;
  seatIndex: number;
}

export interface TrumpInfo {
  suit: Suit;
  card: Card;
}

export interface SerraState {
  playerInSerra: Player | null;
  rodadasAttempted: number; // 0, 1, 2 (up to 3 rodadas)
  rodadasWon: number; // to check if escaped
  isSerraded: boolean;
  isSerraEscaped: boolean;
}

export interface MãoResult {
  winner: Player;
  cardsWon: Card[];
  points: number;
}

export type GamePhase = 'WAITING' | 'DEALING' | 'CHOOSING_TRUMP' | 'PLAYING' | 'RODADA_END' | 'GAME_OVER';

export interface PlayedCard {
  card: Card;
  player: Player;
}

export interface GameState {
  mode: GameMode;
  players: Player[];
  deck: Card[];
  table: PlayedCard[]; // cards currently on the table for the current Mão
  trumpInfo: TrumpInfo | null;
  serraState: SerraState;
  currentTurn: number; // seatIndex of the current player
  scores: Record<Team, number>; // Accumulated scores in the current RODADA
  rodadasPlayed: number; // To track Partida progress (up to 3 rodadas for the serra player)
  phase: GamePhase;
  wonCards: Record<Team, Card[]>; // Cards captured in the current RODADA
  turnExpiresAt: number | null; // Timestamp (ms) when current turn expires
  isTrumpCollected: boolean;
}

// Omit the exact hand for other players, and just send the card count to prevent cheating
export interface PlayerView extends Omit<Player, 'hand'> {
  hand: Card[]; 
  handCount: number; 
}

export interface PlayerGameView extends Omit<GameState, 'players' | 'deck'> {
  players: PlayerView[];
  deckCount: number; 
}

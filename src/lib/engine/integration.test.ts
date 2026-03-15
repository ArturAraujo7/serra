import { GameEngine } from './gameEngine';
import { Card, GameState, Player, Team } from './types';

const makeCard = (rank: any, suit: any, index: number = 0): Card => ({ id: `${rank}-${suit}-${index}`, rank, suit });

describe('GameEngine Integration - Turn Order', () => {
  const p1: Player = { id: 'p1', name: 'Player 1', team: 'A', seatIndex: 0, hand: [] };
  const p2: Player = { id: 'p2', name: 'Player 2', team: 'B', seatIndex: 1, hand: [] };
  const players = [p1, p2];

  it('o vencedor da vaza começa a próxima vaza', () => {
    // Simula estado inicial onde P1 tem carta mais forte e P2 também tem cartas.
    // Trunfo é COPAS.
    // P1 tem {A-COPAS, 3-OUROS}
    // P2 has {K-COPAS, 7-OUROS}
    
    const customP1 = { ...p1, hand: [makeCard('A', 'COPAS', 1), makeCard('J', 'OUROS', 1)] };
    const customP2 = { ...p2, hand: [makeCard('J', 'COPAS', 1), makeCard('K', 'OUROS', 1)] };

    const state: GameState = {
      mode: '1v1',
      isTrumpCollected: true,
      players: [customP1, customP2],
      deck: [makeCard('3', 'OUROS', 2), makeCard('4', 'OUROS', 2)], // para reposição
      table: [],
      wonCards: { A: [], B: [] },
      trumpInfo: { suit: 'COPAS', card: makeCard('7', 'COPAS', 1) },
      serraState: { rodadasAttempted: 0, rodadasWon: 0, isSerraded: false, isSerraEscaped: false, playerInSerra: customP1 },
      currentTurn: 0, // p1 começa
      scores: { A: 0, B: 0 },
      rodadasPlayed: 0,
      phase: 'PLAYING',
      turnExpiresAt: Date.now() + 45000,
    };

    // --- MÃO 1 ---
    // P1 joga J OUROS (strength 50)
    const s1Result = GameEngine.playCard(state, 'p1', makeCard('J', 'OUROS', 1));
    const s1 = s1Result.newState;
    expect(s1.currentTurn).toBe(1);

    // P2 joga K OUROS (strength 70)
    const s2Result = GameEngine.playCard(s1, 'p2', makeCard('K', 'OUROS', 1));
    const s2 = s2Result.newState;

    // Mão 1 acabou. P2 ganhou (seatIndex 1).
    expect(s2.table.length).toBe(0);
    expect(s2.currentTurn).toBe(1); // P2 deve começar a MÃO 2
    expect(s2.players[1].hand.length).toBe(2); // reabastecido

    // --- MÃO 2 ---
    // P2 joga J COPAS (strength 50)
    const s3Result = GameEngine.playCard(s2, 'p2', s2.players[1].hand.find(c => c.rank === 'J' && c.suit === 'COPAS')!);
    const s3 = s3Result.newState;
    
    // P1 joga A COPAS (strength 1000 - Ás de Trunfo)
    const s4Result = GameEngine.playCard(s3, 'p1', s3.players[0].hand.find(c => c.rank === 'A' && c.suit === 'COPAS')!);
    const s4 = s4Result.newState;

    // Mão 2 acabou. P1 ganhou (seatIndex 0).
    expect(s4.table.length).toBe(0);
    expect(s4.currentTurn).toBe(0); // P1 deve começar a MÃO 3
  });
});

import { canSwapThree, getReplenishOrder, replenishHands, swapThreeForTrump } from './distribution';
import { Card, GameState, Player } from './types';

// Utils para os testes
const mockCard = (id: string, rank: any, suit: any): Card => ({ id, rank, suit });
const mockPlayer = (id: string, seatIndex: number, handSize = 0, hand: Card[] = []): Player => {
  const finalHand = hand.length > 0 ? hand : Array.from({ length: handSize }, (_, i) => mockCard(`c-${i}`, '4', 'COPAS'));
  return {
    id,
    name: `Player ${id}`,
    seatIndex,
    team: 'A',
    hand: finalHand,
  };
};

describe('Distribution Logic Engine', () => {
  describe('getReplenishOrder', () => {
    it('deve retornar a ordem correta iniciando pelo vencedor', () => {
      // Jogadores organizados em index: 0, 1, 2, 3
      const players = [
        mockPlayer('p0', 0),
        mockPlayer('p1', 1),
        mockPlayer('p2', 2),
        mockPlayer('p3', 3),
      ];

      // Se o vencedor for P1 (index 1), a ordem deve ser p1 -> p2 -> p3 -> p0
      const order = getReplenishOrder('p1', players);
      expect(order.map(p => p.id)).toEqual(['p1', 'p2', 'p3', 'p0']);
    });
  });

  describe('replenishHands', () => {
    it('distribui igualmente enquanto houver cartas', () => {
      const p1 = mockPlayer('p1', 0, 3); // 3 cartas
      const p2 = mockPlayer('p2', 1, 2); // 2 cartas (jogou as mesmas mas sofreu p/ pegar?) Testando logica generica
      
      const deck = [mockCard('A', 'A', 'PAUS'), mockCard('B', 'K', 'PAUS'), mockCard('C', 'Q', 'PAUS')];
      
      // Neste caso p1 precisaria de 1, p2 precisaria de 2. Total = 3, o deck tem 3.
      // E a ordem sendo P1 (0) primeiro: P1 puxa 1 (fica c/ 4). Deck = 2.
      // P2 puxa 1 (fica c/ 3). Deck = 1.
      // Ciclo repete, P1 full, pula. P2 puxa 1 (fica com 4). Deck = 0.
      
      const state: GameState = {
        mode: '1v1',
        isTrumpCollected: false,
        deck,
        table: [],
        wonCards: { A: [], B: [] },
        players: [p1, p2],
        trumpInfo: null,
        serraState: { rodadasAttempted: 0, rodadasWon: 0, isSerraded: false, isSerraEscaped: false, playerInSerra: null },
        currentTurn: 0,
        scores: { A: 0, B: 0 },
        phase: 'PLAYING',
        rodadasPlayed: 0,
        turnExpiresAt: 0,
      };

      const newState = replenishHands(state, 'p1');

      expect(newState.players[0].hand.length).toBe(4);
      expect(newState.players[1].hand.length).toBe(4);
      expect(newState.deck.length).toBe(0);
    });

    it('distribui o que dá quando o monte for menor do que o necessário (monte vazio prematuro)', () => {
      // Ambos tem 3. Deck tem 1. Vencedor P2
      const p1 = mockPlayer('p1', 0, 3);
      const p2 = mockPlayer('p2', 1, 3);
      
      const deck = [mockCard('LAST', '7', 'COPAS')];
      
      const state: GameState = {
        mode: '1v1',
        isTrumpCollected: false,
        deck,
        table: [],
        wonCards: { A: [], B: [] },
        players: [p1, p2],
        trumpInfo: null,
        serraState: { rodadasAttempted: 0, rodadasWon: 0, isSerraded: false, isSerraEscaped: false, playerInSerra: null },
        currentTurn: 0,
        scores: { A: 0, B: 0 },
        phase: 'PLAYING',
        rodadasPlayed: 0,
        turnExpiresAt: 0,
      };

      const newState = replenishHands(state, 'p2'); // P2 ganha e puxa 1
      
      // O jogador 2 deve ter ganho a carta extra por ser vencedor (e o primeiro na order de puxar)
      expect(newState.players[0].hand.length).toBe(3); // Continuou com 3
      expect(newState.players[1].hand.length).toBe(4); // Foi pra 4
      expect(newState.deck.length).toBe(0);
    });
  });

  describe('canSwapThree e swapThreeForTrump', () => {
    it('pode trocar caso tenha o 3 no 1v1', () => {
      const p1 = mockPlayer('p1', 0, 0, [mockCard('3-ESPADAS', '3', 'ESPADAS')]);
      expect(canSwapThree(p1, 'ESPADAS', '1v1')).toBe(true);
    });

    it('NÃO pode trocar caso tenha o 3 no 4v4', () => {
      const p1 = mockPlayer('p1', 0, 0, [mockCard('3-ESPADAS', '3', 'ESPADAS')]);
      expect(canSwapThree(p1, 'ESPADAS', '4v4')).toBe(false);
    });

    it('executa a troca e atualiza a mesa corretamente', () => {
      const p1 = mockPlayer('p1', 0, 0, [mockCard('3-COPAS', '3', 'COPAS')]);
      
      const state: GameState = {
        mode: '1v1',
        isTrumpCollected: false,
        deck: [],
        table: [],
        wonCards: { A: [], B: [] },
        players: [p1],
        trumpInfo: { suit: 'COPAS', card: mockCard('K-COPAS', 'K', 'COPAS') },
        serraState: { rodadasAttempted: 0, rodadasWon: 0, isSerraded: false, isSerraEscaped: false, playerInSerra: null },
        currentTurn: 0,
        scores: { A: 0, B: 0 },
        phase: 'PLAYING',
        rodadasPlayed: 0,
        turnExpiresAt: 0,
      };

      const newState = swapThreeForTrump('p1', state, '1v1');

      // O player p1 deve agora ter o 'K-COPAS'
      expect(newState.players[0].hand[0].rank).toBe('K');
      
      // A mesa deve ter o '3-COPAS' como trunfo
      expect(newState.trumpInfo?.card.rank).toBe('3');
      expect(newState.trumpInfo?.suit).toBe('COPAS');
    });

    it('dispara erro se tentar fazer troca inválida (não ter o 3 na mão)', () => {
        const p1 = mockPlayer('p1', 0, 0, [mockCard('4-COPAS', '4', 'COPAS')]);
        const state: GameState = {
          mode: '1v1',
          isTrumpCollected: false,
          table: [],
          wonCards: { A: [], B: [] },
          deck: [],
          players: [p1],
          trumpInfo: { suit: 'COPAS', card: mockCard('K-COPAS', 'K', 'COPAS') },
          serraState: { rodadasAttempted: 0, rodadasWon: 0, isSerraded: false, isSerraEscaped: false, playerInSerra: null },
          currentTurn: 0,
          scores: { A: 0, B: 0 },
          phase: 'PLAYING',
          rodadasPlayed: 0,
          turnExpiresAt: 0,
        };
  
        expect(() => swapThreeForTrump('p1', state, '1v1')).toThrow();
    });
  });
});

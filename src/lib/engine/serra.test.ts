import { getNextSerraPlayer, initSerra, isSerraResolved, updateSerraAfterRodada } from './serra';
import { Player, SerraState } from './types';

const mockPlayer = (id: string, seatIndex: number, team: 'A' | 'B'): Player => ({
  id,
  name: `Player ${id}`,
  hand: [],
  team,
  seatIndex,
});

describe('Serra Penalty Engine', () => {
  describe('initSerra', () => {
    it('deve inicializar com o jogador à direita do dealer', () => {
      // Index 0, 1, 2, 3 -> P0, P1, P2, P3. Equipes intercaladas.
      const players = [
        mockPlayer('p0', 0, 'A'),
        mockPlayer('p1', 1, 'B'),
        mockPlayer('p2', 2, 'A'),
        mockPlayer('p3', 3, 'B'),
      ];

      // Se P2 traçou/embaralhou (dealerIndex = 2), P3 pega o serra.
      const state = initSerra(players, 2);
      expect(state.playerInSerra?.id).toBe('p3');
      expect(state.rodadasAttempted).toBe(0);
      expect(state.isSerraded).toBe(false);
      expect(state.isSerraEscaped).toBe(false);

      // Se P3 traçou, P0 pega o serra
      const state2 = initSerra(players, 3);
      expect(state2.playerInSerra?.id).toBe('p0');
    });

    it('deve dar throw se players insuficientes', () => {
      expect(() => initSerra([mockPlayer('p0', 0, 'A')], 0)).toThrow();
    });
  });

  describe('updateSerraAfterRodada', () => {
    let mockState: SerraState;
    const pSerra = mockPlayer('p1', 1, 'B');

    beforeEach(() => {
      mockState = {
        playerInSerra: pSerra,
        rodadasAttempted: 0,
        rodadasWon: 0,
        isSerraded: false,
        isSerraEscaped: false,
      };
    });

    it('o jogador deve escapar se ganhar na primeira mão', () => {
      const newState = updateSerraAfterRodada(mockState, 'B', [pSerra]);
      expect(newState.isSerraEscaped).toBe(true);
      expect(newState.rodadasAttempted).toBe(0); // Nem conta a falha
      expect(newState.isSerraded).toBe(false);
    });

    it('o jogador deve sofrer punição e incrementar a mão se perder', () => {
      const stateApós1Derrota = updateSerraAfterRodada(mockState, 'A', [pSerra]);
      expect(stateApós1Derrota.rodadasAttempted).toBe(1);
      expect(stateApós1Derrota.isSerraEscaped).toBe(false);
      expect(stateApós1Derrota.isSerraded).toBe(false);

      const stateApós2Derrotas = updateSerraAfterRodada(stateApós1Derrota, 'A', [pSerra]);
      expect(stateApós2Derrotas.rodadasAttempted).toBe(2);

      // Na terceira derrota, pUM!Serrado.
      const stateApós3Derrotas = updateSerraAfterRodada(stateApós2Derrotas, 'A', [pSerra]);
      expect(stateApós3Derrotas.rodadasAttempted).toBe(3);
      expect(stateApós3Derrotas.isSerraded).toBe(true);
    });

    it('jogador sobrevive se vencer na última chance', () => {
      const chance2 = {
        ...mockState,
        rodadasAttempted: 2,
      };

      const newState = updateSerraAfterRodada(chance2, 'B', [pSerra]);
      expect(newState.isSerraEscaped).toBe(true);
      expect(newState.isSerraded).toBe(false);
    });
  });

  describe('getNextSerraPlayer', () => {
    it('deve passar o Serra para o companheiro do lado direito', () => {
      // No Serra clássico de 4 jogadores, o parceiro senta à frente. Indice + 2.
      const players = [
        mockPlayer('p0', 0, 'A'), // P0
        mockPlayer('p1', 1, 'B'), // <-- pSerra original (isSerraded)
        mockPlayer('p2', 2, 'A'),
        mockPlayer('p3', 3, 'B'), // <-- Proximo da Equipe B
      ];

      const pSerraOriginal = players[1];
      const nextPlayer = getNextSerraPlayer(pSerraOriginal, players);
      expect(nextPlayer?.id).toBe('p3');
    });

    it('deve retornar null no modo 1v1', () => {
      const players = [
        mockPlayer('p0', 0, 'A'),
        mockPlayer('p1', 1, 'B'), // Caiu
      ];
      
      const nextPlayer = getNextSerraPlayer(players[1], players);
      expect(nextPlayer).toBeNull();
    });
  });

  describe('isSerraResolved', () => {
    it('retorna true caso serrado ou escapado', () => {
      expect(isSerraResolved({ playerInSerra: mockPlayer('p', 0, 'A'), rodadasAttempted: 0, rodadasWon: 0, isSerraded: false, isSerraEscaped: false })).toBe(false);
      expect(isSerraResolved({ playerInSerra: mockPlayer('p', 0, 'A'), rodadasAttempted: 3, rodadasWon: 0, isSerraded: true, isSerraEscaped: false })).toBe(true);
      expect(isSerraResolved({ playerInSerra: mockPlayer('p', 0, 'A'), rodadasAttempted: 0, rodadasWon: 1, isSerraded: false, isSerraEscaped: true })).toBe(true);
      
      // Sem serra no jogo é dado como resolvido também.
      expect(isSerraResolved({ playerInSerra: null, rodadasAttempted: 0, rodadasWon: 0, isSerraded: false, isSerraEscaped: false })).toBe(true);
    });
  });
});

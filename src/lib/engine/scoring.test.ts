import {
  calculateHandPoints,
  calculateRoundScore,
  checkGameOver,
  getCardPoints,
  getTotalPossiblePoints,
} from './scoring';
import { Card, GameState, Player, Team } from './types';

const makeCard = (rank: any, suit: any): Card => ({ id: `${rank}-${suit}`, rank, suit });

describe('Scoring Logic Engine', () => {
  describe('getCardPoints', () => {
    it('deve retornar os valores corretos para cada Rank que pontua', () => {
      expect(getCardPoints(makeCard('J', 'COPAS'))).toBe(3);
      expect(getCardPoints(makeCard('Q', 'OUROS'))).toBe(2);
      expect(getCardPoints(makeCard('K', 'ESPADAS'))).toBe(4);
      expect(getCardPoints(makeCard('7', 'PAUS'))).toBe(10);
      expect(getCardPoints(makeCard('A', 'COPAS'))).toBe(11);
    });

    it('deve retornar 0 para ranks neutros', () => {
      expect(getCardPoints(makeCard('3', 'COPAS'))).toBe(0);
      expect(getCardPoints(makeCard('4', 'OUROS'))).toBe(0);
      expect(getCardPoints(makeCard('5', 'ESPADAS'))).toBe(0);
      expect(getCardPoints(makeCard('6', 'PAUS'))).toBe(0);
    });
  });

  describe('calculateHandPoints', () => {
    it('deve somar o valor correto de uma lista de cartas ganhas', () => {
      const cards = [
        makeCard('J', 'COPAS'), // 3
        makeCard('7', 'OUROS'), // 10
        makeCard('4', 'PAUS'), // 0
        makeCard('A', 'ESPADAS'), // 11
      ];
      expect(calculateHandPoints(cards)).toBe(24);
    });

    it('deve retornar 0 para listas sem pontuação ou vazias', () => {
      expect(calculateHandPoints([makeCard('4', 'PAUS'), makeCard('5', 'COPAS')])).toBe(0);
      expect(calculateHandPoints([])).toBe(0);
    });
  });

  describe('calculateRoundScore', () => {
    it('deve calcular corretamente a pontuação entre times da rodada', () => {
      const wonByTeamA = [makeCard('A', 'PAUS'), makeCard('K', 'OUROS')]; // 11 + 4 = 15
      const wonByTeamB = [makeCard('7', 'ESPADAS'), makeCard('Q', 'COPAS')]; // 10 + 2 = 12

      const wonMap: Record<Team, Card[]> = {
        A: wonByTeamA,
        B: wonByTeamB,
      };

      const result = calculateRoundScore(wonMap);

      expect(result.A).toBe(15);
      expect(result.B).toBe(12);
    });

    it('deve setar placar default/zero pras duas equipes se ninguém ganhar nada', () => {
      const wonMap: Record<Team, Card[]> = { A: [], B: [] };
      const result = calculateRoundScore(wonMap);

      expect(result.A).toBe(0);
      expect(result.B).toBe(0);
    });
  });

  describe('checkGameOver', () => {
      const baseState: GameState = {
        mode: '2v2',
        isTrumpCollected: false,
        players: [
          { id: '1', hand: [], team: 'A', name: 'P1', seatIndex: 0 },
          { id: '2', hand: [], team: 'B', name: 'P2', seatIndex: 1 },
        ],
        deck: [],
        table: [],
        wonCards: { A: [], B: [] },
        trumpInfo: null,
        serraState: { rodadasAttempted: 0, rodadasWon: 0, isSerraded: false, isSerraEscaped: false, playerInSerra: null },
        currentTurn: 0,
        scores: { A: 68, B: 52 }, // A ganha de 68 a 52 (total = 120)
        phase: 'PLAYING',
        rodadasPlayed: 0,
        turnExpiresAt: 0,
      };

    it('declara game over e o ganhador quando deck e hands estão vazios', () => {
      const { isOver, winner } = checkGameOver(baseState);
      expect(isOver).toBe(true);
      expect(winner).toBe('A');
    });

    it('declara empate total perfeitamente se escores empatarem, caso exista tal milagre', () => {
      const empateState = { ...baseState, scores: { A: 60, B: 60 } };
      const { isOver, winner } = checkGameOver(empateState);
      expect(isOver).toBe(true);
      expect(winner).toBeNull();
    });

    it('NÃO declara game over se ainda tem deck', () => {
      const playingState = { ...baseState, deck: [makeCard('3', 'COPAS')] };
      const { isOver, winner } = checkGameOver(playingState);
      expect(isOver).toBe(false);
      expect(winner).toBeNull();
    });

    it('NÃO declara game over se algum jogador ainda tem cartas', () => {
      const p1WithHand = { ...baseState.players[0], hand: [makeCard('4', 'OUROS')] };
      const playingState = { ...baseState, players: [p1WithHand, baseState.players[1]] };
      
      const { isOver } = checkGameOver(playingState);
      expect(isOver).toBe(false);
    });
  });

  describe('getTotalPossiblePoints', () => {
    it('retorna a constante de 120 pros 3 modos', () => {
      expect(getTotalPossiblePoints('1v1')).toBe(120);
      expect(getTotalPossiblePoints('2v2')).toBe(120);
      expect(getTotalPossiblePoints('4v4')).toBe(120); // Mode 4v4 tira os "3", que valem 0
    });
  });
});

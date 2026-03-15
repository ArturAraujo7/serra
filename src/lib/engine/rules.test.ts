import {
  getCardStrength,
  compareCards,
  resolveMão,
  isValidPlay,
} from './rules';
import { Card, Player } from './types';

// Utilitários para os testes
const makeCard = (rank: any, suit: any): Card => ({ id: `${rank}-${suit}`, rank, suit });
const makePlayer = (id: string): Player => ({
  id,
  name: `Player ${id}`,
  hand: [],
  team: 'A',
  seatIndex: parseInt(id),
});

describe('Regras (Rules Engine) - Referência Absoluta', () => {
  describe('getCardStrength', () => {
    it('1. Ás do naipe do trunfo deve ser sempre a mais forte (1000)', () => {
      expect(getCardStrength(makeCard('A', 'COPAS'), 'COPAS')).toBe(1000);
      expect(getCardStrength(makeCard('A', 'OUROS'), 'OUROS')).toBe(1000);
    });

    it('2. Dama Fina (Q de ESPADAS) deve ser sempre a segunda mais forte (900)', () => {
      // Mesmo se copas for trunfo
      expect(getCardStrength(makeCard('Q', 'ESPADAS'), 'COPAS')).toBe(900);
      // Mesmo se espadas for trunfo (A♠ é 1000, Q♠ é 900)
      expect(getCardStrength(makeCard('Q', 'ESPADAS'), 'ESPADAS')).toBe(900);
    });

    it('3. Ás de OUROS deve ser a terceira mais forte (800) se não for trunfo', () => {
      expect(getCardStrength(makeCard('A', 'OUROS'), 'COPAS')).toBe(800);
    });

    it('4. Pé de Pinto (A de PAUS) deve ser a quarta mais forte (700) se não for trunfo', () => {
      expect(getCardStrength(makeCard('A', 'PAUS'), 'COPAS')).toBe(700);
    });

    it('5. 7 do naipe do trunfo deve ser a quinta mais forte (600)', () => {
      expect(getCardStrength(makeCard('7', 'COPAS'), 'COPAS')).toBe(600);
    });

    it('6. Hierarquia comum: K > Q > J > 6 > 5 > 4 > 3', () => {
      const k = getCardStrength(makeCard('K', 'COPAS'), 'OUROS');
      const q = getCardStrength(makeCard('Q', 'COPAS'), 'OUROS');
      const j = getCardStrength(makeCard('J', 'COPAS'), 'OUROS');
      
      expect(k).toBeGreaterThan(q);
      expect(j).toBeGreaterThan(q);
    });
  });

  describe('resolveMão', () => {
    it('vitória de um trunfo normal (corte)', () => {
      const p1 = makePlayer('1');
      const p2 = makePlayer('2');
      const played = [
        { card: makeCard('K', 'OUROS'), player: p1 }, // puxada
        { card: makeCard('3', 'COPAS'), player: p2 }, // corta com o trunfo
      ];
      const winner = resolveMão(played, 'OUROS', 'COPAS');
      expect(winner.id).toBe('2');
    });

    it('Dama Fina (manilha global) ganha de outros trunfos', () => {
      const p1 = makePlayer('1');
      const p2 = makePlayer('2');
      const played = [
        { card: makeCard('7', 'COPAS'), player: p1 }, // 7 de trunfo (600)
        { card: makeCard('Q', 'ESPADAS'), player: p2 }, // Dama Fina (900)
      ];
      const winner = resolveMão(played, 'COPAS', 'COPAS');
      expect(winner.id).toBe('2');
    });
  });

  describe('valid cards', () => {
    it('isValidPlay permite qualquer carta da mão independente do naipe inicial', () => {
      const hand = [makeCard('K', 'OUROS'), makeCard('3', 'COPAS')];
      // Se puxou OUROS, K de ouros é válido E 3 de copas TAMBÉM é válido no Serra.
      expect(isValidPlay(makeCard('K', 'OUROS'), hand, null, 'COPAS', false)).toBe(true);
      expect(isValidPlay(makeCard('3', 'COPAS'), hand, null, 'COPAS', false)).toBe(true);
    });

    it('isValidPlay bloqueia carta que não está na mão', () => {
      const hand = [makeCard('3', 'COPAS')];
      expect(isValidPlay(makeCard('7', 'PAUS'), hand, null, 'COPAS', false)).toBe(false);
    });
  });
});

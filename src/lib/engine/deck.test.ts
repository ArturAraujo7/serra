import { createDeck, shuffleDeck, dealCards } from './deck';
import { Card } from './types';

describe('Deck Engine Logic', () => {
  describe('createDeck', () => {
    it('should create 36 cards for 1v1 mode', () => {
      const deck = createDeck('1v1');
      expect(deck.length).toBe(36);
      
      const threes = deck.filter(c => c.rank === '3');
      expect(threes.length).toBe(4);
    });

    it('should create 36 cards for 2v2 mode', () => {
      const deck = createDeck('2v2');
      expect(deck.length).toBe(36);
    });

    it('should create 32 cards for 4v4 mode (without 3s)', () => {
      const deck = createDeck('4v4');
      expect(deck.length).toBe(32);
      
      const threes = deck.filter(c => c.rank === '3');
      expect(threes.length).toBe(0);
    });
  });

  describe('shuffleDeck', () => {
    it('should retain the same number of cards and same composition', () => {
      const originalDeck = createDeck('1v1');
      const shuffledDeck = shuffleDeck(originalDeck);
      
      expect(shuffledDeck.length).toBe(originalDeck.length);
      expect(originalDeck).not.toBe(shuffledDeck);
      
      // Simple content check
      const originalIds = originalDeck.map(c => c.id).sort();
      const shuffledIds = shuffledDeck.map(c => c.id).sort();
      expect(originalIds).toEqual(shuffledIds);
    });
  });

  describe('dealCards', () => {
    it('should deal 4 cards per player and reveal a trump card', () => {
      const deck = createDeck('2v2'); // 36 cards
      const { hands, remainingDeck, trumpCard } = dealCards(deck, 4);
      
      expect(hands.length).toBe(4);
      hands.forEach(hand => {
        expect(hand.length).toBe(4);
      });
      
      expect(trumpCard).toBeDefined();
      expect(trumpCard?.rank).toBeDefined();
      expect(trumpCard?.suit).toBeDefined();
      
      // 36 cards - 16 dealt - 1 trump = 19
      expect(remainingDeck.length).toBe(19);
    });

    it('should throw an error if not enough cards are available', () => {
      const deck: Card[] = [];
      expect(() => dealCards(deck, 2)).toThrow('Not enough cards in deck to deal');
    });
  });
});

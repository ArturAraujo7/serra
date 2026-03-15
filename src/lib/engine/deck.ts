import { Card, GameMode, Rank, Suit } from './types';

export const SUITS: Suit[] = ['OUROS', 'ESPADAS', 'COPAS', 'PAUS'];
export const RANKS: Rank[] = ['3', '4', '5', '6', '7', 'J', 'Q', 'K', 'A'];

/**
 * Creates a standard Serra deck (without 2, 8, 9, 10).
 * In 4v4 mode, the four 3s are removed to fit the 32-card requirement.
 */
export function createDeck(mode: GameMode): Card[] {
  const deck: Card[] = [];
  
  for (const suit of SUITS) {
    for (const rank of RANKS) {
      // In 4v4 mode, the four 3s are removed so there are 32 cards (4 per player = 32 + 1 trump ? We need to clarify if 4v4 uses all cards. 8 * 4 = 32. 4*8 = 32 + 1 trump = 33 cards? Actually, there's no trump in hand. The question stated "remove os 4 três" -> 36 - 4 = 32 cards.)
      if (mode === '4v4' && rank === '3') {
        continue;
      }
      deck.push({
        id: `${rank}-${suit}`,
        rank,
        suit,
      });
    }
  }
  
  return deck;
}

/**
 * Shuffles the deck in-place, returning it using the Fisher-Yates algorithm.
 */
export function shuffleDeck(deck: Card[]): Card[] {
  const shuffled = [...deck];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}

/**
 * Deals 4 cards to each player and optionally reveals one card as the trump.
 */
export function dealCards(
  deck: Card[],
  playerCount: number,
  revealTrump: boolean = true
): { hands: Card[][]; remainingDeck: Card[]; trumpCard: Card | null } {
  const cardsNeeded = revealTrump ? playerCount * 4 + 1 : playerCount * 4;
  
  if (deck.length < cardsNeeded) {
    throw new Error('Not enough cards in deck to deal');
  }

  const hands: Card[][] = Array.from({ length: playerCount }, () => []);
  const remainingDeck = [...deck];

  // Deal 4 cards to each player
  for (let i = 0; i < 4; i++) {
    for (let p = 0; p < playerCount; p++) {
      const card = remainingDeck.pop();
      if (card) {
        hands[p].push(card);
      }
    }
  }

  // Define the trump card (optional)
  let trumpCard: Card | null = null;
  if (revealTrump) {
    trumpCard = remainingDeck.pop() || null;
    if (!trumpCard) {
      throw new Error('No trump card available');
    }
  }

  return {
    hands,
    remainingDeck,
    trumpCard,
  };
}

import { Card, Suit, Rank, Player } from './types';

// As cartas ausentes da sequência comum declarada (A normal e 7 normal)
// não recebem valor na força comum, para não quebrarem o ranking de "K > Q > ..."
const COMMON_RANKS: Record<Rank, number> = {
  A: 110,
  7: 100,
  K: 70,
  J: 60,
  Q: 50,
  6: 40,
  5: 30,
  4: 20,
  3: 10,
};

/**
 * Retorna a força absoluta de uma carta com base nas regras do Serra.
 * O valor numérico serve para indicar quem é mais forte globalmente.
 * 
 * Hierarquia Absoluta:
 * 1. Ás do naipe do TRUNFO (1000)
 * 2. Dama Fina: Q de Espadas (900)
 * 3. Ás de Ouros: A♦ (800) - Se não for trunfo
 * 4. Pé de Pinto: Ás de Paus: A♣ (700) - Se não for trunfo
 * 5. 7 do naipe do TRUNFO (600)
 * 6. Hierarquia comum: K > Q > J > 6 > 5 > 4 > 3
 */
export function getCardStrength(card: Card, trumpSuit: Suit): number {
  const { rank, suit } = card;

  // 1. Ás do naipe do TRUNFO
  if (rank === 'A' && suit === trumpSuit) return 1000;

  // 2. Dama Fina (Q de ESPADAS) - Sempre a segunda mais forte
  if (rank === 'Q' && suit === 'ESPADAS') return 900;

  // 3. Ás de Ouros (A♦) - Terceira mais forte (se não for trunfo)
  if (rank === 'A' && suit === 'OUROS') return 800;

  // 4. Pé de Pinto (A de PAUS) - Quarta mais forte (se não for trunfo)
  if (rank === 'A' && suit === 'PAUS') return 700;

  // 5. 7 do naipe do TRUNFO
  if (rank === '7' && suit === trumpSuit) return 600;

  // 6. Sequência comum
  let strength = COMMON_RANKS[rank] || 0;

  if (suit === trumpSuit) {
    // Um trunfo normal (que não for especial) vence qualquer carta que não seja trunfo do naipe inicial
    strength += 100;
  }

  return strength;
}

/**
 * Compara duas cartas diretamente com base na sua força absoluta.
 */
export function compareCards(a: Card, b: Card, trumpSuit: Suit): number {
  return getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit);
}

/**
 * Decide quem ganha a Mão (trick) dentro do Serra.
 */
export function resolveMão(
  playedCards: { card: Card; player: Player }[],
  leadSuit: Suit,
  trumpSuit: Suit
): Player {
  if (playedCards.length === 0) {
    throw new Error('Nenhuma carta jogada');
  }

  let winningPlayer = playedCards[0].player;
  let maxStrength = -1;

  for (const { card, player } of playedCards) {
    const rawStrength = getCardStrength(card, trumpSuit);

    // Identifica se a carta é uma manilha global ou trunfo
    const isGlobalTrump = rawStrength >= 600;
    const isTrump = card.suit === trumpSuit || isGlobalTrump;
    const isLeadValidSuit = card.suit === leadSuit;

    let effectiveStrength = rawStrength;

    // Se a carta não for Trunfo (Global ou Regular) E nem do naipe puxado, ela não pode ganhar.
    if (!isTrump && !isLeadValidSuit) {
      effectiveStrength = -1;
    }

    if (effectiveStrength > maxStrength) {
      maxStrength = effectiveStrength;
      winningPlayer = player;
    }
  }

  return winningPlayer;
}

/**
 * Verifica se uma carta é considerada um trunfo (Global ou do naipe).
 */
export function isTrumpCard(card: Card, trumpSuit: Suit): boolean {
  if (card.suit === trumpSuit) return true;
  
  // Verifica se é uma das manilhas globais (Q de Espadas, A de Ouros, A de Paus)
  const isGlobalTrump = (card.rank === 'Q' && card.suit === 'ESPADAS') ||
                        (card.rank === 'A' && card.suit === 'OUROS') ||
                        (card.rank === 'A' && card.suit === 'PAUS');
  
  return isGlobalTrump;
}

/**
 * Valida se uma jogada é legal.
 * No Serra comum, qualquer carta pode ser jogada.
 * REGRA "A TRUNFADA": Se o monte acabou (isDeckEmpty), e o primeiro jogador (leadCard)
 * puxou trunfo, todos os demais são obrigados a jogar trunfo se tiverem.
 */
export function isValidPlay(
  card: Card,
  hand: Card[],
  leadCard: Card | null,
  trumpSuit: Suit,
  isDeckEmpty: boolean
): boolean {
  // 1. Verifica se a carta pertence à mão
  if (!hand.some((c) => c.id === card.id)) return false;

  // 2. Regra da Trunfada
  if (isDeckEmpty && leadCard && isTrumpCard(leadCard, trumpSuit)) {
    const hasTrump = hand.some(c => isTrumpCard(c, trumpSuit));
    if (hasTrump && !isTrumpCard(card, trumpSuit)) {
      return false; // É obrigado a trunfar
    }
  }

  return true;
}

/**
 * Retorna todas as cartas válidas de uma mão.
 */
export function getValidCards(
  hand: Card[],
  leadCard: Card | null,
  trumpSuit: Suit,
  isDeckEmpty: boolean
): Card[] {
  // Se o monte acabou e puxaram trunfo, filtrar apenas trunfos da mão (se houver)
  if (isDeckEmpty && leadCard && isTrumpCard(leadCard, trumpSuit)) {
    const trumps = hand.filter(c => isTrumpCard(c, trumpSuit));
    if (trumps.length > 0) return trumps;
  }

  return hand;
}

import { Card, GameMode, GameState, Team } from './types';

/**
 * Retorna os pontos individuais de uma carta.
 * J = 1, Q = 2, K = 3, 7 = 10, A = 11. O resto vale 0.
 */
export function getCardPoints(card: Card): number {
  switch (card.rank) {
    case 'J':
      return 3;
    case 'Q':
      return 2;
    case 'K':
      return 4;
    case '7':
      return 10;
    case 'A':
      return 11;
    default:
      return 0;
  }
}

/**
 * Soma os pontos de um conjunto de cartas.
 */
export function calculateHandPoints(cards: Card[]): number {
  return cards.reduce((total, card) => total + getCardPoints(card), 0);
}

/**
 * Calcula a pontuação de cada equipe baseada em todas as cartas que ambas arremataram.
 * wonCards: Objeto contendo as listas das cartas ganhas de cada equipe.
 */
export function calculateRoundScore(wonCards: Record<Team, Card[]>): Record<Team, number> {
  const scores: Record<Team, number> = { A: 0, B: 0 };

  for (const team of (['A', 'B'] as Team[])) {
    scores[team] = calculateHandPoints(wonCards[team] || []);
  }

  return scores;
}

/**
 * Verifica se o jogo acabou (Monte vazio E mãos Vazias para todos os jogadores).
 * Em caso afirmativo, retorna se acabou e o vencedor de acordo com a pontuação de equipes.
 * Empates são possíveis, nesse caso winner = null.
 */
export function checkGameOver(gameState: GameState): {
  isOver: boolean;
  winner: Team | null;
} {
  const isDeckEmpty = gameState.deck.length === 0;
  const areAllHandsEmpty = gameState.players.every((p) => p.hand.length === 0);

  if (isDeckEmpty && areAllHandsEmpty) {
    const scoreA = gameState.scores.A;
    const scoreB = gameState.scores.B;

    let winner: Team | null = null;
    if (scoreA > scoreB) {
      winner = 'A';
    } else if (scoreB > scoreA) {
      winner = 'B';
    }

    return {
      isOver: true,
      winner, // null significa empate de pontos final (o que é raríssimo mas tecnicamente possível em certas configurações, dependendo do modo/uso dos '3' pontuarem ou não, mas aqui não pontuam).
    };
  }

  return { isOver: false, winner: null };
}

/**
 * Retorna a pontuação máxima possível naquele modo de jogo.
 * Útil para descobrir a paridade do limite ou traçar porcentagens na UI.
 */
export function getTotalPossiblePoints(mode: GameMode): number {
  // A baralho normal do Serra tem:
  // J (3) x 4 = 12
  // Q (2) x 4 = 8
  // K (4) x 4 = 16
  // 7 (10) x 4 = 40
  // A (11) x 4 = 44
  // ----------------
  // Total = 120 pontos

  // Obs: O modo 4v4 remove os 3s, mas eles valem 0 pontos. 
  // O total é 120 pontos independentemente se é 1v1, 2v2 ou 4v4 no Serra puro avaliado por essas regras.
  return 120;
}

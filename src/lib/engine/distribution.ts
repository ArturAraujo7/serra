import { Card, GameMode, GameState, Player, Suit } from './types';

/**
 * Retorna a ordem de reposição (sentido horário):
 * O vencedor primeiro, seguido do jogador à sua direita (índice + 1), e assim por diante.
 */
export function getReplenishOrder(winnerId: string, players: Player[]): Player[] {
  // Ordenar os jogadores pela posição na mesa (seatIndex)
  const sortedPlayers = [...players].sort((a, b) => a.seatIndex - b.seatIndex);
  
  const winnerIndex = sortedPlayers.findIndex(p => p.id === winnerId);
  if (winnerIndex === -1) {
    throw new Error('Vencedor não encontrado na lista de jogadores');
  }

  const order: Player[] = [];
  
  // O vencedor é o primeiro
  for (let i = 0; i < sortedPlayers.length; i++) {
    const nextIndex = (winnerIndex + i) % sortedPlayers.length;
    order.push(sortedPlayers[nextIndex]);
  }

  return order;
}

/**
 * Distribui cartas do monte para os jogadores na ordem correta até todos terem 4 cartas.
 * Cada jogador recebe 1 carta por vez seguindo a ordem de reposição.
 */
export function replenishHands(state: GameState, winnerId: string): GameState {
  if (state.deck.length === 0) {
    return state; // Monte vazio, ninguém puxa.
  }

  // Cria cópias profundas pra não mutar o state original
  const newState: GameState = {
    ...state,
    deck: [...state.deck],
    players: state.players.map(p => ({ ...p, hand: [...p.hand] }))
  };

  const order = getReplenishOrder(winnerId, newState.players);

  // No máximo cada jogador puxa 4 cartas
  for (let count = 0; count < 4; count++) {
    let cardDrawnInThisRound = false;

    for (const playerRef of order) {
      const statePlayer = newState.players.find(p => p.id === playerRef.id)!;

      if (statePlayer.hand.length < 4) {
        if (newState.deck.length > 0) {
          const card = newState.deck.pop();
          if (card) {
            statePlayer.hand.push(card);
            cardDrawnInThisRound = true;
          }
        } else if (!newState.isTrumpCollected && newState.trumpInfo) {
          // NO DECK, TRY TO TAKE THE VIRA
          statePlayer.hand.push(newState.trumpInfo.card);
          newState.isTrumpCollected = true;
          cardDrawnInThisRound = true;
        }
      }
    }

    // Se ninguém comprou carta nesse ciclo inteiro, para.
    if (!cardDrawnInThisRound) {
      break;
    }
  }

  return newState;
}

/**
 * Verifica se o jogador pode trocar o 3 do trunfo pelo próprio trunfo virado na mesa.
 * - Deve ter o 3 do naipe do trunfo em mãos.
 * - Modo base não pode ser 4v4 (pois não existem os numero 3 no baralho nesse modo).
 */
export function canSwapThree(player: Player, trumpSuit: Suit, mode: GameMode): boolean {
  if (mode === '4v4') return false;
  return player.hand.some(c => c.rank === '3' && c.suit === trumpSuit);
}

/**
 * Executa a troca: remove o 3 da mão do jogador, coloca a carta virada na mão dele e o 3 vira a referência.
 */
export function swapThreeForTrump(playerId: string, state: GameState, mode: GameMode): GameState {
  if (!state.trumpInfo || state.isTrumpCollected) {
    throw new Error('O trunfo não está mais disponível na mesa para troca.');
  }

  const trumpSuit = state.trumpInfo.suit;
  const player = state.players.find(p => p.id === playerId);

  if (!player) {
    throw new Error('Jogador não encontrado.');
  }

  if (!canSwapThree(player, trumpSuit, mode)) {
    throw new Error('Jogada inválida: jogador não possui o 3 do trunfo ou o modo não permite.');
  }

  const newState: GameState = {
    ...state,
    players: state.players.map(p => {
      if (p.id === playerId) {
        // Remove o 3 e insere o antigo trumpCard
        const handWithoutThree = p.hand.filter(c => !(c.rank === '3' && c.suit === trumpSuit));
        return {
          ...p,
          hand: [...handWithoutThree, state.trumpInfo!.card]
        };
      }
      return p;
    }),
    trumpInfo: {
      suit: trumpSuit,
      card: { id: `3-${trumpSuit}`, rank: '3', suit: trumpSuit }
    }
  };

  return newState;
}

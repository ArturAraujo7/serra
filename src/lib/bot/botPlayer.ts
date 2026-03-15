import { Card, PlayerGameView } from '@/lib/engine/types';
import { isValidPlay, getCardStrength } from '@/lib/engine/rules';
import { getCardPoints } from '@/lib/engine/scoring';

export interface BotStrategy {
  chooseCard(hand: Card[], gameView: PlayerGameView, botId: string): Card;
  chooseSwapTrump(hand: Card[], trumpCard: Card): boolean;
}

export class RandomBot implements BotStrategy {
  chooseCard(hand: Card[], gameView: PlayerGameView, botId: string): Card {
    const leadSuit = gameView.table.length > 0 ? gameView.table[0].card.suit : null;
    const leadCard = gameView.table.length > 0 ? gameView.table[0].card : null;
    const trumpSuit = gameView.trumpInfo?.suit || 'OUROS';

    const isDeckEmpty = gameView.deckCount === 0;
    const validCards = hand.filter(card => isValidPlay(card, hand, leadCard, trumpSuit, isDeckEmpty));
    const cardsToPick = validCards.length > 0 ? validCards : hand;
    
    // Aleatório simples (fácil)
    const randomIndex = Math.floor(Math.random() * cardsToPick.length);
    return cardsToPick[randomIndex];
  }

  chooseSwapTrump(hand: Card[], trumpCard: Card): boolean {
    if (trumpCard.rank === '3') return false; 
    const hasThreeOfTrump = hand.some(c => c.rank === '3' && c.suit === trumpCard.suit);
    if (!hasThreeOfTrump) return false;

    // Aleatório (50% de chance)
    return Math.random() > 0.5;
  }
}

export class MediumBot implements BotStrategy {
  chooseCard(hand: Card[], gameView: PlayerGameView, botId: string): Card {
    const leadSuit = gameView.table.length > 0 ? gameView.table[0].card.suit : null;
    const leadCard = gameView.table.length > 0 ? gameView.table[0].card : null;
    const trumpSuit = gameView.trumpInfo?.suit || 'OUROS';

    const isDeckEmpty = gameView.deckCount === 0;
    const validCards = hand.filter(card => isValidPlay(card, hand, leadCard, trumpSuit, isDeckEmpty));
    const playableCards = validCards.length > 0 ? validCards : hand;

    // Analisar mesa atual
    let currentMaxStrength = -1;
    let winningPlayerId = null;
    let currentPointsInTrick = 0;

    for (const { card, player } of gameView.table) {
      const strength = getCardStrength(card, trumpSuit);
      const isGlobalTrump = strength >= 600;
      const isTrump = card.suit === trumpSuit || isGlobalTrump;
      const isLeadValidSuit = card.suit === leadSuit;

      let effectiveStrength = strength;
      if (!isTrump && !isLeadValidSuit && leadSuit) {
        effectiveStrength = -1;
      }

      if (effectiveStrength > currentMaxStrength) {
        currentMaxStrength = effectiveStrength;
        winningPlayerId = player.id;
      }
      currentPointsInTrick += getCardPoints(card);
    }

    const me = gameView.players.find(p => p.id === botId);
    const myTeam = me?.team;
    const isMyTeamWinning = winningPlayerId ? gameView.players.find(p => p.id === winningPlayerId)?.team === myTeam : false;
    const inSerra = gameView.serraState.playerInSerra?.id === botId;

    // Procurar cartas que vencem a mão
    const winningPlays = playableCards.filter(c => {
      const s = getCardStrength(c, trumpSuit);
      const isGlobalTrump = s >= 600;
      const isTrump = c.suit === trumpSuit || isGlobalTrump;
      const isValidSuit = leadSuit ? c.suit === leadSuit : true;
      
      let eff = s;
      if (!isTrump && !isValidSuit) eff = -1;
      return eff > currentMaxStrength;
    });

    if (winningPlays.length > 0 && (!isMyTeamWinning || inSerra)) {
      const nonTrumps = winningPlays.filter(c => c.suit !== trumpSuit && getCardStrength(c, trumpSuit) < 600);
      const trumps = winningPlays.filter(c => c.suit === trumpSuit || getCardStrength(c, trumpSuit) >= 600);

      // 1. Se pode ganhar a mão com carta não-trunfo: jogue a menor carta vencedora
      if (nonTrumps.length > 0) {
         nonTrumps.sort((a, b) => getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit));
         return nonTrumps[0];
      }

      // 2. Se só pode ganhar usando trunfo E a mão tem cartas pontuáveis: use o trunfo
      if (trumps.length > 0) {
         trumps.sort((a, b) => getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit));
         if (currentPointsInTrick > 0 || inSerra) {
            return trumps[0];
         }
      }
    }

    // 3. Se não pode ganhar: descarte a carta de menor valor (preferencialmente 0 pontos)
    const sortedDiscards = [...playableCards].sort((a, b) => {
       const ptsA = getCardPoints(a);
       const ptsB = getCardPoints(b);
       // Menos pontos primeiro, menor força depois
       if (ptsA !== ptsB) return ptsA - ptsB;
       return getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit);
    });

    return sortedDiscards[0];
  }

  chooseSwapTrump(hand: Card[], trumpCard: Card): boolean {
    if (trumpCard.rank === '3') return false;
    const hasThreeOfTrump = hand.some(c => c.rank === '3' && c.suit === trumpCard.suit);
    if (!hasThreeOfTrump) return false;

    // 4. Troca o 3 pelo trunfo SE a carta virada vale mais que 5 pontos (7 e A valem 10 e 11)
    return getCardPoints(trumpCard) > 5;
  }
}

export class HardBot extends MediumBot {
  chooseCard(hand: Card[], gameView: PlayerGameView, botId: string): Card {
    const leadSuit = gameView.table.length > 0 ? gameView.table[0].card.suit : null;
    const leadCard = gameView.table.length > 0 ? gameView.table[0].card : null;
    const trumpSuit = gameView.trumpInfo?.suit || 'OUROS';
    const isDeckEmpty = gameView.deckCount === 0;
    const validCards = hand.filter(card => isValidPlay(card, hand, leadCard, trumpSuit, isDeckEmpty));
    const playableCards = validCards.length > 0 ? validCards : hand;

    let currentMaxStrength = -1;
    let winningPlayerId = null;
    let currentPointsInTrick = 0;

    for (const { card, player } of gameView.table) {
      const strength = getCardStrength(card, trumpSuit);
      const isGlobalTrump = strength >= 600;
      const isTrump = card.suit === trumpSuit || isGlobalTrump;
      const isLeadValidSuit = card.suit === leadSuit;
      let eff = strength;
      if (!isTrump && !isLeadValidSuit && leadSuit) eff = -1;
      
      if (eff > currentMaxStrength) {
        currentMaxStrength = eff;
        winningPlayerId = player.id;
      }
      currentPointsInTrick += getCardPoints(card);
    }

    const me = gameView.players.find(p => p.id === botId);
    const myTeam = me?.team;
    const isMyTeamWinning = winningPlayerId ? gameView.players.find(p => p.id === winningPlayerId)?.team === myTeam : false;
    const inSerra = gameView.serraState.playerInSerra?.id === botId;

    // 3. Reconhece parceiro e não "briga" com ele pela mão
    const partnerHasStrongControl = isMyTeamWinning && currentMaxStrength >= 600;
    
    // 4. Guarda Dama Fina (900) e Pé de Pinto (700) para mãos com muitos pontos
    const isValuableTrick = currentPointsInTrick >= 10 || inSerra;

    if (partnerHasStrongControl) {
       // Parceiro tá dominando a mesa com Manilha/Trunfo alto
       // Vamos dar pontos pra ele se a gente tiver! 
       const toPlay = [...playableCards].sort((a, b) => getCardPoints(b) - getCardPoints(a))[0];
       
       // Só não dá a Manilha de graça né (guarda pra depois)
       if (getCardStrength(toPlay, trumpSuit) < 600) {
          return toPlay;
       }
    }

    const winningPlays = playableCards.filter(c => {
      const s = getCardStrength(c, trumpSuit);
      const isGlobalTrump = s >= 600;
      const isTrump = c.suit === trumpSuit || isGlobalTrump;
      const isValidSuit = leadSuit ? c.suit === leadSuit : true;
      let eff = s;
      if (!isTrump && !isValidSuit) eff = -1;
      return eff > currentMaxStrength;
    });

    if (winningPlays.length > 0 && (!isMyTeamWinning || inSerra)) {
        const bestPlay = winningPlays.sort((a,b) => getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit))[0];
        const strength = getCardStrength(bestPlay, trumpSuit);
        
        // Se a melhor jogada for usar Pé de Pinto (700) ou superior numa vaza mixuruca, e não tiver no Serra, ele evita!
        if (strength >= 700 && !isValuableTrick && !inSerra) {
           if (playableCards.length > 1) {
              const discard = playableCards.filter(c => getCardStrength(c, trumpSuit) < 700)
                 .sort((a,b) => getCardPoints(a) - getCardPoints(b) || getCardStrength(a, trumpSuit) - getCardStrength(b, trumpSuit))[0];
              if (discard) return discard;
           }
        }
    }

    // Se nenhuma regra super avançada aplicou, ele desce o nível de raciocinio pro MediumBot que faz bem o básico.
    return super.chooseCard(hand, gameView, botId);
  }
}

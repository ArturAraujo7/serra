import { createDeck, dealCards, shuffleDeck } from './deck';
import { replenishHands, swapThreeForTrump } from './distribution';
import { resolveMão, isValidPlay, getValidCards } from './rules';
import { calculateRoundScore, checkGameOver } from './scoring';
import { initSerra, updateSerraAfterRodada, getNextSerraPlayer } from './serra';
import { Card, GameMode, GameState, PlayedCard, Player, PlayerGameView, Suit, Team } from './types';

const TURN_TIMEOUT_MS = 45000;

export class GameEngine {
  /**
   * Inicia um novo jogo.
   */
  public static startGame(players: Player[], mode: GameMode, dealerIndex = 0): GameState {
    const freshDeck = createDeck(mode);
    const shuffledDeck = shuffleDeck(freshDeck);
    
    // Identifica o Serra antes de tudo
    const sortedPlayers = [...players].sort((a, b) => a.seatIndex - b.seatIndex);
    const serraState = initSerra(sortedPlayers, dealerIndex);
    
    // Estado base
    const baseState: GameState = {
      mode,
      players: sortedPlayers.map(p => ({ ...p, hand: [] })),
      deck: shuffledDeck,
      table: [],
      wonCards: { A: [], B: [] },
      trumpInfo: null,
      serraState,
      currentTurn: serraState.playerInSerra ? serraState.playerInSerra.seatIndex : 0,
      scores: { A: 0, B: 0 },
      rodadasPlayed: 0,
      phase: (mode === '4v4' ? 'CHOOSING_TRUMP' : 'DEALING') as any, 
      turnExpiresAt: Date.now() + TURN_TIMEOUT_MS,
      isTrumpCollected: false,
    };

    if (mode === '4v4') {
      return baseState;
    }

    // Para 1v1 e 2v2, distribuímos direto
    const { hands, remainingDeck, trumpCard } = dealCards(shuffledDeck, players.length, true);
    
    return {
      ...baseState,
      deck: remainingDeck,
      players: baseState.players.map((p, idx) => ({ ...p, hand: hands[idx] })),
      trumpInfo: trumpCard ? { suit: trumpCard.suit, card: trumpCard } : null,
      phase: 'DEALING',
    };
  }

  /**
   * Define o trunfo no modo 4v4 e inicia a distribuição.
   */
  public static chooseTrump(state: GameState, suit: Suit): GameState {
    if (state.mode !== '4v4' || state.phase !== 'CHOOSING_TRUMP') {
      throw new Error('Escolha de trunfo disponível apenas no início do modo 4v4');
    }

    const trumpInfo = { 
      suit, 
      card: { id: `TRUNFO-${suit}`, rank: '3' as any, suit } 
    };

    const { hands, remainingDeck } = dealCards(state.deck, state.players.length, false);

    return {
      ...state,
      trumpInfo,
      deck: remainingDeck,
      players: state.players.map((p, idx) => ({ ...p, hand: hands[idx] })),
      phase: 'DEALING',
      turnExpiresAt: Date.now() + TURN_TIMEOUT_MS, // Reseta o timer para o primeiro a jogar
    };
  }

  /**
   * Processa a jogada de uma carta na mesa.
   */
  public static playCard(state: GameState, playerId: string, card: Card): { newState: GameState; resolvedHand?: PlayedCard[]; winner?: Player } {
    if (state.phase !== 'PLAYING') {
      throw new Error('O jogo não está na fase de PLAYING');
    }

    const player = state.players.find(p => p.id === playerId);
    if (!player) throw new Error('Jogador não encontrado');
    if (player.seatIndex !== state.currentTurn) throw new Error('Não é o turno deste jogador');
    if (!state.trumpInfo) throw new Error('Nenhum trunfo definido');

    const leadCard = state.table.length > 0 ? state.table[0].card : null;
    const leadSuit = leadCard ? leadCard.suit : null;
    
    if (!isValidPlay(card, player.hand, leadCard, state.trumpInfo.suit, state.deck.length === 0)) {
      throw new Error('Jogada inválida pela regra A Trunfada.');
    }

    const newHand = player.hand.filter(c => c.id !== card.id);
    const newPlayers = state.players.map(p =>
      p.id === playerId ? { ...p, hand: newHand } : p
    );

    const newTable = [...state.table, { card, player }];
    const nextTurn = (state.currentTurn + 1) % state.players.length;

    let newState: GameState = {
      ...state,
      players: newPlayers,
      table: newTable,
      currentTurn: nextTurn,
      turnExpiresAt: Date.now() + TURN_TIMEOUT_MS, // Reseta para o próximo
    };

    let resolvedHand: PlayedCard[] | undefined = undefined;
    let winner: Player | undefined = undefined;

    // Todos os jogadores jogaram nessa Mão?
    if (newState.table.length === state.players.length) {
      resolvedHand = [...newState.table]; // Captura antes de limpar
      winner = resolveMão(newState.table, leadSuit!, state.trumpInfo.suit);
      newState = this.resolveEndOfMão(newState, leadSuit!, state.trumpInfo.suit);
    }

    return { newState, resolvedHand, winner };
  }

  /**
   * Lógica ao fim de cada Mão: define vencedor, coleta cartas e repõe as mãos.
   */
  private static resolveEndOfMão(state: GameState, leadSuit: Suit, trumpSuit: Suit): GameState {
    const mãoWinner = resolveMão(state.table, leadSuit, trumpSuit);
    const winningTeam = mãoWinner.team;

    const newWonCards = {
      A: [...state.wonCards.A],
      B: [...state.wonCards.B],
    };
    newWonCards[winningTeam] = [
      ...newWonCards[winningTeam],
      ...state.table.map(t => t.card),
    ];
    
    let nextState: GameState = {
      ...state,
      table: [],
      wonCards: newWonCards,
      currentTurn: mãoWinner.seatIndex, // O Vencedor da mão começa a próxima.
      turnExpiresAt: Date.now() + TURN_TIMEOUT_MS,
    };

    nextState = replenishHands(nextState, mãoWinner.id);

    const areAllHandsEmpty = nextState.players.every(p => p.hand.length === 0);
    const isDeckEmpty = nextState.deck.length === 0;

    if (isDeckEmpty && areAllHandsEmpty) {
      nextState = this.resolveEndOfRodada(nextState);
    }

    return nextState;
  }

  /**
   * Inicia a próxima Rodada de uma Partida.
   * Mantém o estado do Serra, mas reinicia o baralho, mãos e pontuação da Rodada.
   */
  public static startNextRodada(state: GameState): GameState {
    if (state.phase !== 'RODADA_END') {
      throw new Error('Só é possível iniciar nova Rodada após o fim da anterior.');
    }

    if (state.rodadasPlayed >= 3) {
      throw new Error('A Partida já atingiu o limite de 3 rodadas.');
    }

    const freshDeck = createDeck(state.mode);
    const shuffledDeck = shuffleDeck(freshDeck);
    
    // De acordo com as regras: "Começa o jogo quem estiver no Serra".
    // Isso se aplica ao início de cada Rodada da Partida.
    const startingTurn = state.serraState.playerInSerra ? state.serraState.playerInSerra.seatIndex : 0;

    const baseState: GameState = {
      ...state,
      deck: shuffledDeck,
      table: [],
      wonCards: { A: [], B: [] },
      trumpInfo: null,
      currentTurn: startingTurn,
      scores: { A: 0, B: 0 },
      phase: (state.mode === '4v4' ? 'CHOOSING_TRUMP' : 'DEALING') as any,
      turnExpiresAt: Date.now() + TURN_TIMEOUT_MS,
      isTrumpCollected: false,
    };

    if (state.mode === '4v4') {
      return baseState;
    }

    const { hands, remainingDeck, trumpCard } = dealCards(shuffledDeck, state.players.length, true);
    
    return {
      ...baseState,
      deck: remainingDeck,
      players: baseState.players.map((p, idx) => ({ ...p, hand: hands[idx] })),
      trumpInfo: trumpCard ? { suit: trumpCard.suit, card: trumpCard } : null,
      phase: 'DEALING',
    };
  }

  /**
   * Finaliza a animação de distribuição e inicia o jogo de fato.
   */
  public static finishDealing(state: GameState): GameState {
    if (state.phase !== 'DEALING') return state;

    return {
      ...state,
      phase: 'PLAYING',
      turnExpiresAt: Date.now() + TURN_TIMEOUT_MS, // Garante que o tempo começa a contar agora
    };
  }

  /**
   * Identifica uma carta automática para o jogador em caso de timeout.
   */
  public static getAutoPlayCard(state: GameState, playerId: string): Card {
    const player = state.players.find(p => p.id === playerId);
    if (!player || player.hand.length === 0) {
      throw new Error('Jogador inválido ou sem cartas.');
    }

    if (!state.trumpInfo) throw new Error('Trunfo não definido');

    const leadCard = state.table.length > 0 ? state.table[0].card : null;
    const validCards = getValidCards(player.hand, leadCard, state.trumpInfo.suit, state.deck.length === 0);
    
    // Escolhe uma aleatória entre as válidas
    const randomIndex = Math.floor(Math.random() * validCards.length);
    return validCards[randomIndex];
  }

  /**
   * Trata o estouro de tempo jogando uma carta automática.
   */
  public static handleTimeout(state: GameState): GameState {
    if (state.phase === 'CHOOSING_TRUMP') {
      // Se não escolheu trunfo no 4v4, escolhemos um aleatório
      const suits: Suit[] = ['ESPADAS', 'COPAS', 'OUROS', 'PAUS'];
      const randomSuit = suits[Math.floor(Math.random() * suits.length)];
      return this.chooseTrump(state, randomSuit);
    }

    if (state.phase !== 'PLAYING') return state;

    const currentPlayer = state.players.find(p => p.seatIndex === state.currentTurn);
    if (!currentPlayer) return state;

    const autoCard = this.getAutoPlayCard(state, currentPlayer.id);
    return this.playCard(state, currentPlayer.id, autoCard).newState;
  }

  /**
   * Lógica ao fim de cada Rodada: conta pontos e atualiza o estado do Serra.
   */
  private static resolveEndOfRodada(state: GameState): GameState {
    const roundScores = calculateRoundScore(state.wonCards);
    const scoreA = roundScores.A;
    const scoreB = roundScores.B;

    const winnerTeam: Team | null = scoreA > scoreB ? 'A' : scoreB > scoreA ? 'B' : null;

    // No Serra, empate pode significar não ganhar? 
    // "Quem tiver mais pontos ao final daquela rodada VENCEU a rodada" -> Se empatar, ninguém venceu (ou tratamos como derrota do Serra).
    const serraWinnerTeam = winnerTeam || 'NONE'; 

    // Atualiza o estado do Serra com base no vencedor da Rodada
    let nextSerraState = updateSerraAfterRodada(state.serraState, serraWinnerTeam, state.players);

    let nextState: GameState = {
      ...state,
      serraState: nextSerraState,
      scores: { A: scoreA, B: scoreB }, // Pontos da Rodada atual (para exibição)
      phase: 'RODADA_END',
    };

    // Verifica se a Partida (o ciclo do Serra) acabou ou se deve continuar/resetar
    const isPartidaOver = nextSerraState.isSerraded || nextSerraState.isSerraEscaped;
    
    // Se serrado no 1v1, game over
    const isSerraElimination = state.mode === '1v1' && nextSerraState.isSerraded;

    if (isSerraElimination || (isPartidaOver && nextSerraState.isSerraded && getNextSerraPlayer(nextSerraState.playerInSerra!, state.players) === null)) {
      nextState.phase = 'GAME_OVER';
    }

    return nextState;
  }

  /**
   * Wrapper seguro para realizar a troca de trunfo do '3'
   */
  public static swapTrump(state: GameState, playerId: string): GameState {
    return swapThreeForTrump(playerId, state, state.mode);
  }

  /**
   * Sanitiza o estado global removendo as cartas/arrays dos oponentes.
   * Evita vazamento de dados da mão dos outros jogadores via socket/api.
   */
  public static getPlayerView(state: GameState, playerId: string): PlayerGameView {
    const sanitizedPlayers = state.players.map(p => {
      if (p.id === playerId) {
         // O próprio player vê a sua mão
        return {
          ...p,
          handCount: p.hand.length,
        };
      }
      // Outros players não expõem
      const hiddenPlayer = { ...p, handCount: p.hand.length };
      hiddenPlayer.hand = []; 
      return hiddenPlayer;
    });

    return {
      mode: state.mode,
      table: state.table,
      trumpInfo: state.trumpInfo,
      serraState: state.serraState,
      currentTurn: state.currentTurn,
      scores: state.scores,
      phase: state.phase,
      wonCards: state.wonCards,
      players: sanitizedPlayers,
      deckCount: state.deck.length,
      rodadasPlayed: state.rodadasPlayed,
      turnExpiresAt: state.turnExpiresAt,
      isTrumpCollected: state.isTrumpCollected,
    };
  }
}

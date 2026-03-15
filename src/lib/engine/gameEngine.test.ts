import { GameEngine } from './gameEngine';
import { Card, GameState, Player } from './types';

const makeCard = (rank: any, suit: any, index: number = 0): Card => ({ id: `${rank}-${suit}-${index}`, rank, suit });

describe('GameEngine', () => {
  const p1: Player = { id: 'p1', name: 'Player 1', team: 'A', seatIndex: 0, hand: [] };
  const p2: Player = { id: 'p2', name: 'Player 2', team: 'B', seatIndex: 1, hand: [] };
  const players = [p1, p2];

  describe('startGame', () => {
    it('deve inicializar o game state corretamente no modo 1v1', () => {
      const state = GameEngine.startGame(players, '1v1', 0);

      expect(state.mode).toBe('1v1');
      expect(state.players.length).toBe(2);
      expect(state.players[0].hand.length).toBe(4);
      expect(state.players[1].hand.length).toBe(4);
      
      expect(state.trumpInfo).not.toBeNull();
      // 36 cartas - 8 distribuidas - 1 trunfo = 27 no deck
      expect(state.deck.length).toBe(27);

      // O serra iniciou no jogador 1 (senao for 0)
      expect(state.serraState.playerInSerra?.id).toBe('p2');
      expect(state.currentTurn).toBe(1); // O jogador no serra deve iniciar
      expect(state.phase).toBe('DEALING');
    });
  });

  describe('playCard & resolveHand', () => {
    it('processa a jogada de uma carta, move pra mesa e muda o turno', () => {
      const startState = GameEngine.finishDealing(GameEngine.startGame(players, '1v1', 0));
      
      // Assume-se que o current turn seja o p2
      const activePlayerId = startState.players.find(p => p.seatIndex === startState.currentTurn)!.id;
      const cardToPlay = startState.players.find(p => p.id === activePlayerId)!.hand[0];

      const afterPlayStateResult = GameEngine.playCard(startState, activePlayerId, cardToPlay);
      const afterPlayState = afterPlayStateResult.newState;

      // A carta deve ir para a mesa
      expect(afterPlayState.table.length).toBe(1);
      expect(afterPlayState.table[0].card.id).toBe(cardToPlay.id);

      // O player deve ter ficado com 1 carta a menos
      const pAfter = afterPlayState.players.find(p => p.id === activePlayerId)!;
      expect(pAfter.hand.length).toBe(3);

      // O turno deve ter ido pro outro player
      expect(afterPlayState.currentTurn).not.toBe(startState.currentTurn);
    });

    it('resolve o round (trick) quando todos jogam', () => {
      // Mockando um state customizado para prever o resolution
      const customP1 = { ...p1, hand: [makeCard('K', 'OUROS')] };
      const customP2 = { ...p2, hand: [makeCard('3', 'COPAS')] }; // Trunfo
      
      const state: GameState = {
        mode: '1v1',
        isTrumpCollected: true,
        players: [customP1, customP2],
        deck: [makeCard('A', 'ESPADAS'), makeCard('Q', 'PAUS')], // Cartas p repor
        table: [],
        wonCards: { A: [], B: [] },
        trumpInfo: { suit: 'COPAS', card: makeCard('K', 'COPAS') },
        serraState: { rodadasAttempted: 0, rodadasWon: 0, isSerraded: false, isSerraEscaped: false, playerInSerra: customP1 },
        currentTurn: 0, // p1 começa
        scores: { A: 0, B: 0 },
        rodadasPlayed: 0,
        phase: 'PLAYING',
        turnExpiresAt: Date.now() + 45000,
      };

      // Turn 1 (P1 Joga K OUROS)
      const afterP1Result = GameEngine.playCard(state, 'p1', customP1.hand[0]);
      
      // Turn 2 (P2 Joga 3 COPAS -> que é trunfo)
      const afterP2Result = GameEngine.playCard(afterP1Result.newState, 'p2', customP2.hand[0]);
      const afterP2 = afterP2Result.newState;

      // Mesa deve estar limpa de novo pois a rodada fechou
      expect(afterP2.table.length).toBe(0);

      // O vencedor da vaza foi o P2 (Equipe B)
      expect(afterP2.wonCards.B.length).toBe(2);

      // Current turn volta pro P2 pois ele quem ganhou a Mão
      expect(afterP2.currentTurn).toBe(1);

      // Mãos reabastecidas (cada um comprou 1 no final da rodada de 2)
      expect(afterP2.players[0].hand.length).toBe(1);
      expect(afterP2.players[1].hand.length).toBe(1);

      // No novo logic, serraState só atualiza no fim da RODADA, não no fim da MÃO.
      // Então rodadasAttempted deve continuar 0 após apenas 1 vaza.
      expect(afterP2.serraState.rodadasAttempted).toBe(0);
    });
  });

  describe('getPlayerView', () => {
    it('deve esconder a mão e o baralho total do adversário', () => {
      const state = GameEngine.startGame(players, '1v1', 0);
      const view = GameEngine.getPlayerView(state, 'p1');

      // P1 Hand é renderizada normamlmente
      expect(view.players.find(p => p.id === 'p1')!.hand.length).toBe(4);
      expect(view.players.find(p => p.id === 'p1')!.handCount).toBe(4);

      // P2 Hand é escondida
      expect(view.players.find(p => p.id === 'p2')!.hand.length).toBe(0);
      expect(view.players.find(p => p.id === 'p2')!.handCount).toBe(4);

      expect(view.deckCount).toBe(27);
      expect(view.turnExpiresAt).toBe(state.turnExpiresAt);
    });
  });

  describe('Timeout & Autoplay', () => {
    it('handleTimeout joga uma carta válida aleatória e troca o turno', () => {
      const state = GameEngine.finishDealing(GameEngine.startGame(players, '1v1', 0));
      const expiresBefore = state.turnExpiresAt;
      
      const nextState = GameEngine.handleTimeout(state);
      
      expect(nextState.table.length).toBe(1);
      expect(nextState.currentTurn).not.toBe(state.currentTurn);
      expect(nextState.turnExpiresAt).toBeGreaterThanOrEqual(expiresBefore!);
    });
  });
});

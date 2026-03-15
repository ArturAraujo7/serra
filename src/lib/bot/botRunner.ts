import { createServiceRoleClient } from '@/lib/supabase/server';
import { RandomBot, MediumBot, HardBot, BotStrategy } from './botPlayer';
import { GameEngine } from '@/lib/engine/gameEngine';
import { GameState, Card, PlayedCard, MãoResult } from '@/lib/engine/types';

const sleep = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export async function runBotTurn(roomId: string, botId: string, difficulty: 'easy' | 'medium' | 'hard' = 'easy'): Promise<void> {
  const adminClient = createServiceRoleClient();

  // 1. Snapshot do estado
  const { data: stateData, error: stateError } = await adminClient
    .from('game_state')
    .select('state')
    .eq('room_id', roomId)
    .single();

  if (stateError || !stateData) {
    console.error('Failed to get game state for bot:', botId);
    return;
  }

  const globalState = stateData.state as unknown as GameState;
  
  // Aborta se o jogo já acabou ou não iniciou
  if (globalState.phase !== 'PLAYING') return;

  const botPlayer = globalState.players.find(p => p.id === botId);
  if (!botPlayer || globalState.currentTurn !== botPlayer.seatIndex) {
     // Não é o turno do Bot. Cancela a Action.
     return;
  }

  // 2. Delay Artificial Humano (800ms ~ 1500ms)
  const delayMs = Math.floor(Math.random() * (1500 - 800 + 1)) + 800;
  await sleep(delayMs);

  // 3. Define Strategy
  let strategy: BotStrategy;
  if (difficulty === 'hard') {
    strategy = new HardBot();
  } else if (difficulty === 'medium') {
    strategy = new MediumBot();
  } else {
    strategy = new RandomBot();
  }
  
  // Gera a visão purificada do bot, pra ele não trapacear lendo a memoria crua!
  const botView = GameEngine.getPlayerView(globalState, botId);

  // 4. Troca de Trunfo (Opcional)
  let currentState = globalState;
  if (currentState.mode !== '4v4' && currentState.trumpInfo) {
    const shouldSwap = strategy.chooseSwapTrump(botPlayer.hand, currentState.trumpInfo.card);
    if (shouldSwap) {
       try {
          currentState = GameEngine.swapTrump(currentState, botId);
          await adminClient.channel(`room:${roomId}`).send({
             type: 'broadcast',
             event: 'STATE_CHANGED',
             payload: { trigger: 'TRUMP_SWAPPED', playerId: botId }
          });
          // Delay extra curtinho entre trocar e jogar
          await sleep(500); 
       } catch (err) {
         console.warn('Bot tried to swap trump and failed', err);
       }
    }
  }

  // 5. Decide Carta para Jogar e Executa!
  const cardToPlay = strategy.chooseCard(botPlayer.hand, botView, botId);

  try {
     const { newState, resolvedHand, winner } = GameEngine.playCard(currentState, botId, cardToPlay);
     
     // 6. Persiste Mutação e Broadcasts Internamente
     const { error: saveError } = await adminClient
       .from('game_state')
       .update({ state: newState as any, updated_at: new Date().toISOString() })
       .eq('room_id', roomId);

     if (!saveError) {
         const channel = adminClient.channel(`room:${roomId}`);
          await channel.send({
            type: 'broadcast',
            event: 'STATE_CHANGED',
            payload: { trigger: 'CARD_PLAYED', playerId: botId }
          });
          
          if (resolvedHand) {
            await channel.send({ 
              type: 'broadcast', 
              event: 'HAND_RESULT', 
              payload: { 
                timestamp: Date.now(),
                resolvedHand,
                winner
              }
            });
          }
          if (newState.phase === 'GAME_OVER') {
            await channel.send({ type: 'broadcast', event: 'GAME_OVER', payload: { scores: newState.scores }});
          }

          // 7. Bot Chaining: Se o PRÓXIMO jogador também for um robô, dispara o turno dele.
          // Isso resolve o problema do bot ganhar a vaza e esquecer de começar a próxima, 
          // ou de dois robôs jogarem em sequência sem intervenção externa.
          const nextPlayer = newState.players.find(p => p.seatIndex === newState.currentTurn);
          if (nextPlayer?.id.startsWith('bot-') && newState.phase === 'PLAYING') {
             // Chamada recursiva (ou poderíamos fazer um fetch interno)
             // Adicionamos um delay extra se uma mão acabou (2.5s pausa + 2s animação + 0.5s folga)
             const nextTurnDelay = resolvedHand ? 5000 : 1000;
             setTimeout(() => {
               runBotTurn(roomId, nextPlayer.id, difficulty).catch(err => console.error('Bot chaining error:', err));
             }, nextTurnDelay);
          }
     }

  } catch (err) {
     console.error('Error during Bot playing card:', err);
  }
}

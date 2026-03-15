import { createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { GameEngine } from '@/lib/engine/gameEngine';
import { GameState, PlayedCard, Player } from '@/lib/engine/types';
import { runBotTurn } from '@/lib/bot/botRunner';

export async function POST(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  try {
    const { roomId } = params;
    const adminClient = createServiceRoleClient();

    // 1. OBTEM STATE ATUAL
    const { data: stateData, error: stateError } = await adminClient
      .from('game_state')
      .select('state')
      .eq('room_id', roomId)
      .single();

    if (stateError || !stateData) {
      return NextResponse.json({ error: 'Game State not found' }, { status: 404 });
    }

    let globalState = stateData.state as unknown as GameState;

    if (globalState.phase !== 'PLAYING' && globalState.phase !== 'CHOOSING_TRUMP') {
      return NextResponse.json({ error: 'Game is not in a phase that supports timeout' }, { status: 400 });
    }

    // 2. VERIFICA SE O TIMEOUT REALMENTE OCORREU (Security/Validation)
    if (globalState.turnExpiresAt && Date.now() < globalState.turnExpiresAt) {
      return NextResponse.json({ error: 'Turn has not expired yet' }, { status: 400 });
    }

    // 3. APPLY TIMEOUT LOGIC
    let resolvedHand: PlayedCard[] | undefined;
    let winner: Player | undefined;
    try {
      const currentPlayerId = globalState.players.find(p => p.seatIndex === globalState.currentTurn)?.id!;
      const autoCard = GameEngine.getAutoPlayCard(globalState, currentPlayerId);
      const result = GameEngine.playCard(globalState, currentPlayerId, autoCard);
      globalState = result.newState;
      resolvedHand = result.resolvedHand;
      winner = result.winner;
    } catch (engineError: any) {
      return NextResponse.json({ error: engineError.message }, { status: 400 });
    }

    // 4. SAVES NEW STATE
    const { error: saveError } = await adminClient
      .from('game_state')
      .update({ state: globalState as any, updated_at: new Date().toISOString() })
      .eq('room_id', roomId);

    if (saveError) {
      throw saveError;
    }

    // 5. EMIT BROADCAST TO CLIENTS
    const channel = adminClient.channel(`room:${roomId}`);
    
    await channel.send({
      type: 'broadcast',
      event: 'STATE_CHANGED',
      payload: { 
        trigger: 'TIMEOUT_EXPIRED',
        previousTurn: globalState.currentTurn // Could be useful
      }
    });

    // If a hand resolved during timeout play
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

    if (globalState.phase === 'GAME_OVER') {
      await channel.send({
        type: 'broadcast',
        event: 'GAME_OVER',
        payload: { scores: globalState.scores }
      });
    }

    // 6. Bot Auto-Trigger if next player is a bot
    const nextPlayer = globalState.players.find(p => p.seatIndex === globalState.currentTurn);
    if (nextPlayer?.id.startsWith('bot-') && globalState.phase === 'PLAYING') {
       runBotTurn(roomId, nextPlayer.id).catch(err => console.error('Bot turn error after timeout:', err));
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Server error on POST /api/rooms/[roomId]/timeout:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

import { createSSRClient, createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { GameEngine } from '@/lib/engine/gameEngine';
import { GameState, Card, PlayedCard, Player } from '@/lib/engine/types';
import { runBotTurn } from '@/lib/bot/botRunner';

export async function POST(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  try {
    const supabaseUserClient = createSSRClient();
    const { data: { user }, error: authError } = await supabaseUserClient.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { roomId } = params;
    const body = await request.json();
    const playedCard = body.card as Card;

    if (!playedCard) {
      return NextResponse.json({ error: 'Card not provided' }, { status: 400 });
    }

    // Connect admin to bypass RLS JSONB rule for viewing/saving state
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

    if (globalState.phase !== 'PLAYING') {
      return NextResponse.json({ error: 'Game is not in playing phase' }, { status: 400 });
    }

    let resolvedHand: PlayedCard[] | undefined;
    let winner: Player | undefined;
    try {
      const result = GameEngine.playCard(globalState, user.id, playedCard);
      globalState = result.newState;
      resolvedHand = result.resolvedHand;
      winner = result.winner;
    } catch (engineError: any) {
      return NextResponse.json({ error: engineError.message }, { status: 400 });
    }

    // 3. SAVES NEW STATE
    const { error: saveError } = await adminClient
      .from('game_state')
      .update({ state: globalState as any, updated_at: new Date().toISOString() })
      .eq('room_id', roomId);

    if (saveError) {
      throw saveError;
    }

    // 4. EMIT BROADCAST TO CLIENTS
    const channel = adminClient.channel(`room:${roomId}`);
    
    await channel.send({
      type: 'broadcast',
      event: 'STATE_CHANGED',
      payload: { 
        trigger: 'CARD_PLAYED',
        playerId: user.id
      }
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

    if (globalState.phase === 'GAME_OVER') {
      await channel.send({
        type: 'broadcast',
        event: 'GAME_OVER',
        payload: { 
           scores: globalState.scores
        }
      });
    }

    // 5. Bot Auto-Trigger
    const nextPlayer = globalState.players.find(p => p.seatIndex === globalState.currentTurn);
    if (nextPlayer?.id.startsWith('bot-') && globalState.phase === 'PLAYING') {
       runBotTurn(roomId, nextPlayer.id).catch(err => console.error('Bot turn error:', err));
    }

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Server error on POST /api/rooms/[roomId]/play:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

import { createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { GameEngine } from '@/lib/engine/gameEngine';
import { GameState } from '@/lib/engine/types';
import { runBotTurn } from '@/lib/bot/botRunner';

export async function POST(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  const supabase = createServiceRoleClient();
  const { roomId } = params;

  // 1. OBTEM STATE ATUAL
  const { data: stateData, error: stateError } = await supabase
    .from('game_state')
    .select('state')
    .eq('room_id', roomId)
    .single();

  if (stateError || !stateData) {
    return NextResponse.json({ error: 'Estado do jogo não encontrado' }, { status: 404 });
  }

  const gameState = stateData.state as unknown as GameState;

  // 2. Transição de fase
  try {
    const newState = GameEngine.finishDealing(gameState);

    // 3. Salva no banco (game_state table)
    const { error: updateError } = await supabase
      .from('game_state')
      .update({ state: newState as any, updated_at: new Date().toISOString() })
      .eq('room_id', roomId);

    if (updateError) {
      return NextResponse.json({ error: 'Erro ao atualizar fase' }, { status: 500 });
    }

    // 4. EMIT BROADCAST TO CLIENTS
    const channel = supabase.channel(`room:${roomId}`);
    await channel.send({
      type: 'broadcast',
      event: 'STATE_CHANGED',
      payload: { 
        trigger: 'FINISH_DEALING'
      }
    });

    // 5. Bot Auto-Trigger
    const nextPlayer = newState.players.find(p => p.seatIndex === newState.currentTurn);
    if (nextPlayer?.id.startsWith('bot-') && newState.phase === 'PLAYING') {
       runBotTurn(roomId, nextPlayer.id).catch(err => console.error('Bot turn error:', err));
    }

    return NextResponse.json({ success: true, phase: newState.phase });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 400 });
  }
}

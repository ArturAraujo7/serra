import { createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { GameEngine } from '@/lib/engine/gameEngine';
import { GameState } from '@/lib/engine/types';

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

    if (globalState.phase !== 'RODADA_END') {
      return NextResponse.json({ error: 'Game is not in ROADA_END phase' }, { status: 400 });
    }

    // 2. START NEXT ROUND
    globalState = GameEngine.startNextRodada(globalState);

    // 3. SAVES NEW STATE
    const { error: saveError } = await adminClient
      .from('game_state')
      .update({ state: globalState as any, updated_at: new Date().toISOString() })
      .eq('room_id', roomId);

    if (saveError) {
      throw saveError;
    }

    // 4. EMIT BROADCAST
    const channel = adminClient.channel(`room:${roomId}`);
    await channel.send({
      type: 'broadcast',
      event: 'STATE_CHANGED',
      payload: { trigger: 'NEXT_ROUND_STARTED' }
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Server error on POST /api/rooms/[roomId]/next-round:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

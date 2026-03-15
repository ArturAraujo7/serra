import { createSSRClient, createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { GameEngine } from '@/lib/engine/gameEngine';
import { GameState } from '@/lib/engine/types';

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

    const adminClient = createServiceRoleClient();

    const { data: stateData, error: stateError } = await adminClient
      .from('game_state')
      .select('state')
      .eq('room_id', roomId)
      .single();

    if (stateError || !stateData) {
      return NextResponse.json({ error: 'Game State not found' }, { status: 404 });
    }

    let globalState = stateData.state as unknown as GameState;

    try {
      globalState = GameEngine.swapTrump(globalState, user.id);
    } catch (engineError: any) {
      return NextResponse.json({ error: engineError.message }, { status: 400 });
    }

    const { error: saveError } = await adminClient
      .from('game_state')
      .update({ state: globalState as any, updated_at: new Date().toISOString() })
      .eq('room_id', roomId);

    if (saveError) {
      throw saveError;
    }

    const channel = adminClient.channel(`room:${roomId}`);
    await channel.send({
      type: 'broadcast',
      event: 'STATE_CHANGED',
      payload: { 
        trigger: 'TRUMP_SWAPPED',
        playerId: user.id
      }
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Server error on POST /api/rooms/[roomId]/swap-trump:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

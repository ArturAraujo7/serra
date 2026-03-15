import { createSSRClient, createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function POST(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  try {
    const supabase = createSSRClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { roomId } = params;
    const adminClient = createServiceRoleClient();

    // 1. Remove player from room_players
    const { error: deleteError } = await adminClient
      .from('room_players')
      .delete()
      .eq('room_id', roomId)
      .eq('user_id', user.id);

    if (deleteError) {
      throw deleteError;
    }

    // 2. Broadcast PLAYER_LEFT
    const channel = adminClient.channel(`room:${roomId}`);
    await channel.send({
      type: 'broadcast',
      event: 'STATE_CHANGED',
      payload: { 
        trigger: 'PLAYER_LEFT',
        userId: user.id
      }
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Server error on POST /api/rooms/[roomId]/leave:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

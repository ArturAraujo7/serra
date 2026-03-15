import { createSSRClient, createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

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

    // 1. Verifica se o usuário é o criador da sala
    const { data: room, error: roomError } = await adminClient
      .from('rooms')
      .select('created_by')
      .eq('id', roomId)
      .single();

    if (roomError || !room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    if (room.created_by !== user.id) {
      return NextResponse.json({ error: 'Only the host can end the game' }, { status: 403 });
    }

    // 2. Atualiza o status da sala
    const { error: updateError } = await adminClient
      .from('rooms')
      .update({ 
        status: 'finished',
        finished_at: new Date().toISOString()
      })
      .eq('id', roomId);

    if (updateError) throw updateError;

    // 3. Remove o estado do jogo (limpeza)
    await adminClient
      .from('game_state')
      .delete()
      .eq('room_id', roomId);

    // 4. Emite broadcast de término para todos na sala
    const channel = adminClient.channel(`room:${roomId}`);
    await channel.send({
      type: 'broadcast',
      event: 'GAME_TERMINATED',
      payload: { 
        terminatedBy: user.id,
        timestamp: Date.now()
      }
    });

    return NextResponse.json({ success: true });

  } catch (error) {
    console.error('Server error on POST /api/rooms/[roomId]/end:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

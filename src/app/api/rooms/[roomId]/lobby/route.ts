import { createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';

export async function GET(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  try {
    const { roomId } = params;
    const supabase = createServiceRoleClient();

    // 1. Get room info
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .select('id, code, mode, status, created_by')
      .eq('id', roomId)
      .single();

    if (roomError || !room) {
      return NextResponse.json({ error: 'Sala não encontrada' }, { status: 404 });
    }

    // 2. Get players with profile info
    const { data: players, error: playersError } = await supabase
      .from('room_players')
      .select(`
        user_id,
        seat_index,
        team,
        is_ready,
        is_bot,
        profiles (
          username,
          avatar_url
        )
      `)
      .eq('room_id', roomId)
      .order('seat_index', { ascending: true });

    if (playersError) {
      throw playersError;
    }

    return NextResponse.json({
      room,
      players: players.map(p => ({
        id: p.user_id || `bot-${p.seat_index}`,
        name: (p.profiles as any)?.username || (p.is_bot ? `Bot ${p.seat_index}` : 'Desconhecido'),
        avatar: (p.profiles as any)?.avatar_url || `https://api.dicebear.com/7.x/notionists/svg?seed=${p.user_id || p.seat_index}`,
        seatIndex: p.seat_index,
        team: p.team,
        isReady: p.is_ready,
        isBot: p.is_bot
      }))
    });

  } catch (error) {
    console.error('Server error on GET /api/rooms/[roomId]/lobby:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

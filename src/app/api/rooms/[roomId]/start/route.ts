import { createSSRClient, createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { GameEngine } from '@/lib/engine/gameEngine';
import { Player, GameMode } from '@/lib/engine/types';
import { runBotTurn } from '@/lib/bot/botRunner';

export async function POST(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  try {
    // 1. Authenticate user
    const supabase = createSSRClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { roomId } = params;

    // 2. Validate Room ownership & status
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .select('id, mode, status, created_by')
      .eq('id', roomId)
      .single();

    if (roomError || !room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }
    if (room.created_by !== user.id) {
      return NextResponse.json({ error: 'Only the creator can start the game' }, { status: 403 });
    }
    if (room.status !== 'waiting') {
      return NextResponse.json({ error: 'Game has already started' }, { status: 400 });
    }

    // 3. Get Players
    // We join with profiles to get the player name
    const { data: roomPlayers, error: playersError } = await supabase
      .from('room_players')
      .select('id, user_id, seat_index, team, is_bot, profiles(username)')
      .eq('room_id', roomId)
      .order('seat_index', { ascending: true });

    if (playersError || !roomPlayers) {
      return NextResponse.json({ error: 'Failed to fetch players' }, { status: 500 });
    }

    // Basic count check (e.g. at least 2 for start, or fully filled mode)
    const requiredPlayers = room.mode === '1v1' ? 2 : room.mode === '2v2' ? 4 : 8;
    if (roomPlayers.length !== requiredPlayers) {
      return NextResponse.json({ error: `Not enough players. Requires ${requiredPlayers}` }, { status: 400 });
    }

    // Transform raw DB payload into GameEngine Player[]
    // Since hands are created by GameEngine, we initialize with empty hand
    const mappedPlayers: Player[] = roomPlayers.map(p => {
       const rawProfile = p.profiles as any;
       return {
         id: p.user_id || `bot-${p.seat_index}`,
         name: rawProfile?.username || (p.is_bot ? `Bot ${p.seat_index}` : `Jogador ${p.seat_index + 1}`),
         seatIndex: p.seat_index,
         team: p.team as 'A' | 'B',
         hand: [],
       };
    });

    // 4. Iniciar Jogo Engine (Generates Deck, shuffles, distributes cards)
    const initialState = GameEngine.startGame(mappedPlayers, room.mode as GameMode);

    // 5. Serialize and Save to DB `game_state`
    // We update room status & insert state using Supabase Edge
    // Use Admin Client to bypass RLS on game_state
    const adminSupabase = createServiceRoleClient();
    const { error: stateError } = await adminSupabase
      .from('game_state')
      .insert({
        room_id: roomId,
        state: initialState as any, // JSONB
      });

    if (stateError) {
      console.error(stateError);
      return NextResponse.json({ error: 'Failed to save game state' }, { status: 500 });
    }

    // 6. Update room Status
    await adminSupabase.from('rooms').update({ 
       status: 'playing', 
       trump_suit: initialState.trumpInfo?.suit,
       started_at: new Date().toISOString()
    }).eq('id', roomId);
    
    // 7. Supabase Realtime Broadcast 
    // This broadcasts to tracking channel
    const channel = adminSupabase.channel(`room:${roomId}`);
    channel.send({
      type: 'broadcast',
      event: 'GAME_STARTED',
      payload: { roomId, timestamp: new Date() }
    });

    // 8. Bot Auto-Trigger
    const currentPlayer = initialState.players.find(p => p.seatIndex === initialState.currentTurn);
    if (currentPlayer?.id.startsWith('bot-')) {
       // Fire and forget to avoid blocking response
       runBotTurn(roomId, currentPlayer.id).catch(err => console.error('Bot turn error:', err));
    }

    return NextResponse.json({ success: true, message: 'Game Started!' });
  } catch (error) {
    console.error('Server error on POST /api/rooms/[roomId]/start:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

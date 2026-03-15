import { createSSRClient, createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { GameMode, Player } from '@/lib/engine/types';
import { GameEngine } from '@/lib/engine/gameEngine';
import { runBotTurn } from '@/lib/bot/botRunner';

const getMaxPlayers = (mode: string) => {
  if (mode === '1v1') return 2;
  if (mode === '2v2') return 4;
  if (mode === '4v4') return 8;
  return 0;
};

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

    const idOrCode = params.roomId;
    const adminSupabase = createServiceRoleClient();

    // 1. Fetch Room Info
    const { data: room, error: roomError } = await adminSupabase
      .from('rooms')
      .select('id, mode, status, created_by')
      .or(`id.eq.${idOrCode},code.eq.${idOrCode}`)
      .single();

    if (roomError || !room) {
      return NextResponse.json({ error: 'Room not found' }, { status: 404 });
    }

    if (room.status !== 'waiting') {
      return NextResponse.json({ error: `Cannot join room: Game is already ${room.status}` }, { status: 400 });
    }

    // 2. Fetch current players
    const { data: players, error: playersError } = await adminSupabase
      .from('room_players')
      .select('user_id, seat_index, team, is_bot, profiles(username)')
      .eq('room_id', room.id)
      .order('seat_index', { ascending: true });

    if (playersError || !players) {
      return NextResponse.json({ error: 'Failed to fetch players' }, { status: 500 });
    }

    // 3. User is already in the room? (Idempotency)
    let finalSeatIndex = -1;
    let finalTeam = '';
    
    const existingPlayer = players.find((p) => p.user_id === user.id);
    if (existingPlayer) {
      finalSeatIndex = existingPlayer.seat_index;
      finalTeam = existingPlayer.team;
    } else {
      // 4. Check if Room is Full
      const maxPlayers = getMaxPlayers(room.mode);
      if (players.length >= maxPlayers) {
        return NextResponse.json({ error: 'Room is already full' }, { status: 400 });
      }

      // 5. Determine next seat & team
      const takenSeats = new Set(players.map(p => p.seat_index));
      for (let i = 0; i < maxPlayers; i++) {
          if (!takenSeats.has(i)) {
              finalSeatIndex = i;
              break;
          }
      }
      
      if (finalSeatIndex === -1) {
        return NextResponse.json({ error: 'Unexpected error determining seat' }, { status: 500 });
      }
      
      finalTeam = (finalSeatIndex % 2 === 0) ? 'A' : 'B';

      // 6. Join the user
      const { error: insertError } = await adminSupabase
        .from('room_players')
        .insert({
          room_id: room.id,
          user_id: user.id,
          seat_index: finalSeatIndex,
          team: finalTeam,
        });

      if (insertError) {
        console.error(insertError);
        return NextResponse.json({ error: 'Failed to insert player' }, { status: 500 });
      }
    }

    // 7. Check if room is now full and should start
    const { data: updatedPlayers } = await adminSupabase
      .from('room_players')
      .select('user_id, seat_index, team, is_bot, profiles(username)')
      .eq('room_id', room.id)
      .order('seat_index', { ascending: true });

    const updatedPlayersCount = updatedPlayers?.length || 0;
    const requiredPlayers = getMaxPlayers(room.mode);

    if (updatedPlayersCount === requiredPlayers && updatedPlayers) {
      console.log(`[JoinRoute] Room ${room.id} is full (${updatedPlayersCount}/${requiredPlayers}). Starting game...`);
      
      // Map to GameEngine Players
      const mappedPlayers: Player[] = updatedPlayers.map(p => ({
        id: p.user_id || `bot-${p.seat_index}`,
        name: (p.profiles as any)?.username || (p.is_bot ? `Bot ${p.seat_index}` : `Jogador ${p.seat_index + 1}`),
        seatIndex: p.seat_index,
        team: p.team as 'A' | 'B',
        hand: [],
      }));

      const initialState = GameEngine.startGame(mappedPlayers, room.mode as GameMode);

      // Save State
      await adminSupabase.from('game_state').insert({
        room_id: room.id,
        state: initialState as any,
      });

      // Update Room status
      await adminSupabase.from('rooms').update({ 
         status: 'playing', 
         trump_suit: initialState.trumpInfo?.suit,
         started_at: new Date().toISOString()
      }).eq('id', room.id);

      // Broadcast Start
      const channel = adminSupabase.channel(`room:${room.id}`);
      await channel.send({
        type: 'broadcast',
        event: 'GAME_STARTED',
        payload: { roomId: room.id, timestamp: new Date() }
      });

      // Trigger Bot if needed
      const currentPlayer = initialState.players.find(p => p.seatIndex === initialState.currentTurn);
      if (currentPlayer?.id.startsWith('bot-')) {
         runBotTurn(room.id, currentPlayer.id).catch(err => console.error('Bot turn error:', err));
      }
    } else {
      // Just broadcast that a player joined (Lobby Update)
      const channel = adminSupabase.channel(`room:${room.id}`);
      await channel.send({
        type: 'broadcast',
        event: 'STATE_CHANGED',
        payload: { trigger: 'PLAYER_JOINED', userId: user.id }
      });
    }

    return NextResponse.json({ 
      roomId: room.id, 
      seatIndex: finalSeatIndex, 
      team: finalTeam 
    });
    
  } catch (error) {
    console.error('Server error on POST /api/rooms/[roomId]/join:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

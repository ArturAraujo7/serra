import { createSSRClient, createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { GameMode } from '@/lib/engine/types';

function generateRoomCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // No O, 0, I, 1
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return code;
}

export async function POST(request: NextRequest) {
  try {
    const supabase = createSSRClient();
    const { data: { user }, error: authError } = await supabase.auth.getUser();
    
    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { mode, isBotGame } = await request.json() as { mode: GameMode, isBotGame?: boolean };
    if (!['1v1', '2v2', '4v4'].includes(mode)) {
      return NextResponse.json({ error: 'Invalid game mode' }, { status: 400 });
    }

    let code = '';
    let isUnique = false;
    let attempts = 0;
    
    console.log(`POST /api/rooms: Starting code generation for user ${user.id}`);
    
    const adminSupabase = createServiceRoleClient();
    
    // Ensure profile exists (handling trigger lag)
    const { data: profile, error: profileError } = await adminSupabase
      .from('profiles')
      .select('id')
      .eq('id', user.id)
      .maybeSingle();

    if (!profile) {
      console.log(`POST /api/rooms: Profile not found for user ${user.id}, creating one...`);
      const { error: insertProfileError } = await adminSupabase
        .from('profiles')
        .insert({
          id: user.id,
          username: user.user_metadata?.full_name || user.user_metadata?.name || `Jogador ${user.id.substring(0, 6)}`,
          avatar_url: user.user_metadata?.avatar_url
        });
      
      if (insertProfileError) {
        console.error('POST /api/rooms: Failed to manifest profile:', insertProfileError);
        // We continue anyway, as the trigger might have finished by now or we'll get a FK error
      }
    }

    let lastError = '';
    
    // Safety break loop
    while (!isUnique && attempts < 15) {
      code = generateRoomCode();
      // Use service role to check ALL rooms regardless of RLS
      const { data, error: checkError } = await adminSupabase
        .from('rooms')
        .select('id')
        .eq('code', code)
        .maybeSingle();

      if (checkError) {
        lastError = checkError.message;
        console.error(`POST /api/rooms: Error checking code ${code}:`, checkError.message);
      } else if (!data) {
        isUnique = true;
      } else {
        console.log(`POST /api/rooms: Code collision for ${code}, retrying...`);
      }
      attempts++;
    }

    if (!isUnique) {
      console.error(`POST /api/rooms: Failed to generate unique code after ${attempts} attempts. Last error: ${lastError}`);
      return NextResponse.json({ 
        error: `Failed to generate unique code: ${lastError || 'No unique code found after 15 attempts'}` 
      }, { status: 500 });
    }

    // Insert room
    const { data: room, error: roomError } = await supabase
      .from('rooms')
      .insert({ code, mode, created_by: user.id })
      .select('id')
      .single();

    if (roomError || !room) {
      console.error(roomError);
      return NextResponse.json({ error: 'Failed to create room' }, { status: 500 });
    }

    // Join room instantly for Creator (Seat 0, Team A)
    const { error: playerError } = await supabase
      .from('room_players')
      .insert({
        room_id: room.id,
        user_id: user.id,
        seat_index: 0,
        team: 'A',
      });

    if (playerError) {
      console.error(playerError);
      return NextResponse.json({ error: 'Room created but failed to join as player' }, { status: 500 });
    }

    // Add Bots if requested
    if (isBotGame) {
      const maxPlayers = mode === '1v1' ? 2 : mode === '2v2' ? 4 : 8;
      const botInserts = [];
      for (let i = 1; i < maxPlayers; i++) {
        botInserts.push({
          room_id: room.id,
          user_id: null,
          seat_index: i,
          team: i % 2 === 0 ? 'A' : 'B',
          is_bot: true,
          is_ready: true
        });
      }
      
      const { error: botsError } = await supabase
        .from('room_players')
        .insert(botInserts);

      if (botsError) {
        console.error('Failed to add bots to room:', botsError);
      }
    }

    return NextResponse.json({ roomId: room.id, code }, { status: 201 });

  } catch (error) {
    console.error('Server error on POST /api/rooms:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

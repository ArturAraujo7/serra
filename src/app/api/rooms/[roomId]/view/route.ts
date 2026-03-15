import { createSSRClient, createServiceRoleClient } from '@/lib/supabase/server';
import { NextRequest, NextResponse } from 'next/server';
import { GameEngine } from '@/lib/engine/gameEngine';
import { GameState } from '@/lib/engine/types';

export const dynamic = 'force-dynamic';

export async function GET(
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

    // Check if user is in room
    const { data: isPlayer, error: playerError } = await supabase
      .from('room_players')
      .select('id')
      .eq('room_id', roomId)
      .eq('user_id', user.id)
      .single();

    if (playerError || !isPlayer) {
       return NextResponse.json({ error: 'Forbidden: You are not a player in this room' }, { status: 403 });
    }

    // Obter Game State bruto (Secure backend fetch ONLY via service role inside SSR, bypassing row level security limitation on user by not setting RLS read rules for user on JSONB)
    // Actually, earlier we said NO policies for game_state. That means even SSR authenticated client cannot read it unless we use Service Role!
    // We must use a separate Admin Client here or give policy access. If game_state has NO RLS read policies for 'authenticated', the `createSSRClient` will get access denied. Let's create an Admin client just for reading game_state safely.
    
    const serviceClient = createServiceRoleClient(); 
    // WAIT. An Admin client requires SUPABASE_SERVICE_ROLE_KEY. Let's assume process.env.SUPABASE_SERVICE_ROLE_KEY is used.
    // Given the prompt rules: "game_state: NUNCA leitura direta pelo client (apenas Edge Functions leem/escrevem)". Next.js Route Handlers are running securely like "Edge Functions". 
    // Let me instantiate it manually to bypass RLS.
    // const serviceClient = createClient(
    //   process.env.NEXT_PUBLIC_SUPABASE_URL!,
    //   process.env.SUPABASE_SERVICE_ROLE_KEY!
    // );

    const { data: stateData, error: stateError } = await serviceClient
      .from('game_state')
      .select('state')
      .eq('room_id', roomId)
      .single();

    if (stateError || !stateData) {
      console.error(stateError);
      return NextResponse.json({ error: 'Game State not found or not created yet' }, { status: 404 });
    }

    const globalState = stateData.state as unknown as GameState;
    
    // Apply Sanitization using the Engine Utility
    const playerView = GameEngine.getPlayerView(globalState, user.id);

    return NextResponse.json(playerView);

  } catch (error) {
    console.error('Server error on GET /api/rooms/[roomId]/view:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

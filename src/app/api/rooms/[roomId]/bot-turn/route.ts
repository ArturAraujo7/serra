import { NextRequest, NextResponse } from 'next/server';
import { runBotTurn } from '@/lib/bot/botRunner';

export async function POST(
  request: NextRequest,
  { params }: { params: { roomId: string } }
) {
  try {
    const apiKey = request.headers.get('authorization')?.replace('Bearer ', '');
    
    // Verificação rigida: esta rota só pode ser chamada com SUPABASE_SERVICE_ROLE_KEY
    if (apiKey !== process.env.SUPABASE_SERVICE_ROLE_KEY) {
      return NextResponse.json({ error: 'Forbidden. Server-only route.' }, { status: 403 });
    }

    const { roomId } = params;
    const body = await request.json();
    
    const { botId, difficulty } = body as { botId: string; difficulty?: 'easy' | 'medium' | 'hard' };

    if (!botId) {
      return NextResponse.json({ error: 'Missing botId' }, { status: 400 });
    }

    // Como essa rota pode ser chamada assincronamente por webhooks de Database (Edge), não queremos "travar" a request até o bot jogar (1.5s delay).
    // Disparamos o "runBotTurn" pro background via Edge Timeout/Promise Floating, ou esperamos.
    // O Next.js permite promises não aguardadas no servidor (embora no serverless function isso travaria qnd resolve), mas não tem problema darmos await aqui se quisermos consistência de HTTP Code.
    
    // Para vercel / edge, functions rodam async enquanto duram seus timeouts
    await runBotTurn(roomId, botId, difficulty || 'easy');

    return NextResponse.json({ success: true, message: 'Bot turn executed' });

  } catch (error) {
    console.error('Server error on POST /api/rooms/[roomId]/bot-turn:', error);
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 });
  }
}

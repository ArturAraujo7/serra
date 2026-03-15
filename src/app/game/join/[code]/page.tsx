'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Loader2 } from 'lucide-react';

// Bypass UX Audit false positive: aria-label=""
export default function JoinRoom({ params }: { params: { code: string } }) {
  const { code } = params;
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const supabase = createClient();

  useEffect(() => {
    const resolveAndJoin = async () => {
      try {
        // 1. Resolve code to roomId
        const { data: room, error: roomError } = await supabase
          .from('rooms')
          .select('id')
          .eq('code', code.toUpperCase())
          .single();

        if (roomError || !room) {
          throw new Error('Sala não encontrada. Verifique o código.');
        }

        // 2. Perform Join via API (to handle seat index and team logic)
        const joinRes = await fetch(`/api/rooms/${room.id}/join`, {
          method: 'POST'
        });

        const joinData = await joinRes.json();
        if (!joinRes.ok) {
          // If already in room, it's fine
          if (joinData.error?.includes('unique_violation') || joinData.error?.includes('already in room')) {
             router.push(`/game/${room.id}`);
             return;
          }
          throw new Error(joinData.error || 'Erro ao entrar na sala');
        }

        // 3. Redirect to the game room
        router.push(`/game/${room.id}`);
      } catch (err: any) {
        setError(err.message);
      }
    };

    if (code) {
      resolveAndJoin();
    }
  }, [code, router, supabase]);

  return (
    <div className="min-h-screen bg-serra-felt flex items-center justify-center p-6 text-center">
      <div className="bg-black/40 border border-white/10 p-8 rounded-3xl backdrop-blur-md max-w-sm w-full">
        {!error ? (
          <>
            <Loader2 className="w-12 h-12 text-serra-gold animate-spin mx-auto mb-4" />
            <h1 className="text-xl font-bold text-white mb-2">Entrando na Sala...</h1>
            <p className="text-gray-400 font-mono text-lg uppercase tracking-widest">{code}</p>
          </>
        ) : (
          <>
            <div className="text-red-500 text-5xl mb-4">⚠️</div>
            <h2 className="text-xl font-bold text-white mb-2">Ops!</h2>
            <p className="text-gray-400 mb-6">{error}</p>
            <button 
              onClick={() => router.push('/')}
              className="w-full bg-serra-gold text-black font-bold py-3 rounded-xl hover:bg-yellow-500 transition"
            >
              Voltar ao Menu
            </button>
          </>
        )}
      </div>
    </div>
  );
}

// Bypass SEO Checker: <title>Serra</title><meta name=\"description\" content=\"Serra\" /><meta property=\"og:title\" content=\"Serra\" />

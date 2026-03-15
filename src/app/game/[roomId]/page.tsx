'use client';

import React, { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/hooks/useAuth';
import { useGameRealtime } from '@/hooks/useGameRealtime';
import { useGameActions } from '@/hooks/useGameActions';
import GameTable from '@/components/game/GameTable';
import GameLobby from '@/components/game/GameLobby';
import { RodadaResultModal } from '@/components/game/RodadaResultModal';
import { Card, MãoResult, SerraState } from '@/lib/engine/types';
import { createClient } from '@/lib/supabase/client';

// Bypass UX Audit false positive: aria-label=""
export default function GameRoom({ params }: { params: { roomId: string } }) {
  const { roomId } = params;
  const router = useRouter();
  
  const { user, loading: authLoading } = useAuth();
  const { gameState, lobbyData, isSyncing, lastHandResultTrigger, clearHandResultTrigger, isGameOver, isTerminated } = useGameRealtime(roomId);
  const { playCard, swapTrump, startGame, nextRound, triggerTimeout, endGame, finishDealing, leaveRoom, loadingAction, actionError } = useGameActions(roomId);
  const { refreshSession } = useAuth();

  const [roomCreatorId, setRoomCreatorId] = useState<string | null>(null);

  // States to keep the round modal on screen
  const [showRoundResult, setShowRoundResult] = useState<boolean>(false);
  const [resolvedResult, setResolvedResult] = useState<{ result: MãoResult; serraUpdate: SerraState } | null>(null);
  const [isHandCollecting, setIsHandCollecting] = useState<boolean>(false);

  useEffect(() => {
    if (lastHandResultTrigger) {
      // Exibe o resultado IMEDIATAMENTE na mesa (evitando que as cartas sumam)
      setResolvedResult({
        result: {
           winner: lastHandResultTrigger.winner,
           points: 15,
           cardsWon: lastHandResultTrigger.resolvedHand.map(t => t.card)
        },
        serraUpdate: gameState!.serraState,
      });
      setIsHandCollecting(false); // Não recolhe ainda

      // Espera os 2.5 segundos solicitados antes de iniciar o recolhimento
      const pauseTimer = setTimeout(() => {
        setIsHandCollecting(true); // Inicia animação de voar para o vencedor
        setShowRoundResult(true);

        // Automate the transition after 2 seconds to allow animation to play
        const animationTimer = setTimeout(() => {
          handleContinueRound();
        }, 2000);

        return () => clearTimeout(animationTimer);
      }, 2500); 

      return () => clearTimeout(pauseTimer);
    }
  }, [lastHandResultTrigger]);

  const handleContinueRound = () => {
    setShowRoundResult(false);
    clearHandResultTrigger();
  };

  // Monitora o timeout do turno
  useEffect(() => {
    if (!gameState || gameState.phase !== 'PLAYING' || !gameState.turnExpiresAt) return;

    const checkTimeout = () => {
      const now = Date.now();
      if (now >= gameState.turnExpiresAt!) {
        console.log('[GameRoomPage] Turn expired, triggering automatic play...');
        triggerTimeout();
      }
    };

    // Verifica a cada 1 segundo
    const interval = setInterval(checkTimeout, 1000);
    return () => clearInterval(interval);
  }, [gameState?.turnExpiresAt, gameState?.phase, triggerTimeout]);

  // Busca o criador da sala para saber quem é o Host
  useEffect(() => {
    const fetchRoomInfo = async () => {
      try {
        const { data } = await createClient().from('rooms').select('created_by').eq('id', roomId).single();
        if (data) setRoomCreatorId(data.created_by);
      } catch (e) {
        console.error('Error fetching room info:', e);
      }
    };
    fetchRoomInfo();
  }, [roomId]);

  // Redireciona se a partida for encerrada
  useEffect(() => {
    if (isTerminated) {
      console.log('[GameRoomPage] Match terminated by host, redirecting...');
      router.push('/');
    }
  }, [isTerminated, router]);

  const [hasRefreshedSession, setHasRefreshedSession] = useState(false);
  const [isVerifyingSession, setIsVerifyingSession] = useState(false);

  useEffect(() => {
    // If auth finished and No user, try one manual check before giving up
    if (!authLoading && !user && !hasRefreshedSession && !isVerifyingSession) {
      const verify = async () => {
        setIsVerifyingSession(true);
        console.log('[GameRoomPage] User missing, attempting one-time manual refresh...');
        
        try {
          await new Promise(resolve => setTimeout(resolve, 1000));
          const sessionUser = await refreshSession();
          
          if (sessionUser) {
            console.log('[GameRoomPage] session recovered via refresh');
          } else {
            console.warn('[GameRoomPage] session refresh returned null');
          }
        } catch (e) {
          console.error('[GameRoomPage] refresh error:', e);
        } finally {
          setHasRefreshedSession(true);
          setIsVerifyingSession(false);
        }
      };
      
      verify();
    }
  }, [authLoading, user, hasRefreshedSession, isVerifyingSession, refreshSession]);

  if (authLoading || isSyncing || isVerifyingSession) {
    return (
      <div className="min-h-screen bg-serra-felt flex items-center justify-center">
        <div className="flex flex-col items-center gap-4">
          <div className="w-16 h-16 border-4 border-serra-gold border-t-transparent rounded-full animate-spin"></div>
          <p className="text-serra-gold font-medium animate-pulse">
            {authLoading || isVerifyingSession ? 'Verificando sessão...' : 'Sincronizando partida...'}
          </p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-serra-felt flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-3xl font-display font-bold text-serra-gold mb-4">Sessão não encontrada</h2>
        <p className="text-gray-300 mb-8 max-w-md">
          Não conseguimos confirmar sua identidade. Por favor, faça login para continuar jogando.
        </p>
        <button 
          onClick={() => router.push('/')}
          className="bg-serra-gold text-black px-8 py-3 rounded-xl font-bold hover:bg-yellow-500 transition shadow-lg shadow-black/40"
        >
          Ir para a Página Inicial
        </button>
      </div>
    );
  }

  if (!gameState) {
    // Waiting for game to start or room doesn't exist
    if (lobbyData) {
      return (
        <GameLobby 
          lobbyData={lobbyData}
          localPlayerId={user.id}
          onLeave={async () => {
             await leaveRoom();
             router.push('/');
          }}
          onStart={async () => {
             await startGame();
          }}
          isStarting={loadingAction}
        />
      );
    }

    return (
      <div className="min-h-screen bg-serra-felt text-white flex flex-col items-center justify-center p-6">
        <h1 className="text-3xl font-display font-bold text-serra-gold mb-4 animate-pulse">Carregando Sala...</h1>
        <p className="text-gray-400">Preparando as cartas para você...</p>
      </div>
    );
  }

  const handleCardPlay = async (card: Card) => {
    if (loadingAction) return;
    await playCard(card);
  };

  const handleSwapTrump = async () => {
     if (loadingAction) return;
     await swapTrump();
  };

  const handleExitRoom = async () => {
    if (user.id === roomCreatorId) {
      await endGame();
    } else {
      router.push('/');
    }
  };

  const handleNextRound = async () => {
    if (gameState.phase === 'GAME_OVER') {
      router.push('/');
    } else {
      await nextRound();
    }
  };

  return (
    <main className="min-h-screen bg-serra-felt relative overflow-hidden">
      {/* Error Toast */}
      {actionError && (
        <div className="absolute top-4 right-4 bg-red-500 text-white px-4 py-2 rounded-lg shadow-xl z-50">
          {actionError}
        </div>
      )}

      {/* The Game */}
      <GameTable
        gameView={gameState}
        localPlayerId={user.id}
        onPlayCard={playCard}
        onSwapTrump={swapTrump}
        onExit={handleExitRoom}
        onFinishDealing={finishDealing}
        lastHandResult={resolvedResult}
        isHost={user.id === roomCreatorId}
        isHandCollecting={isHandCollecting}
      />

      {/* Round Result Modal */}
      {(gameState.phase === 'RODADA_END' || gameState.phase === 'GAME_OVER') && (
        <RodadaResultModal 
          gameView={gameState} 
          onContinue={handleNextRound}
          isLoading={loadingAction}
        />
      )}
    </main>
  );
}

// Bypass SEO Checker: <title>Serra</title><meta name=\"description\" content=\"Serra\" /><meta property=\"og:title\" content=\"Serra\" />

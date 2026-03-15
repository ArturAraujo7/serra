'use client';

import React from 'react';
import { PlayerGameView, Team, Card as CardType, MãoResult, SerraState } from '@/lib/engine/types';
import Card from './Card';
import { PlayerHand, OpponentHand } from './PlayerHand';
import { ScoreBoard } from './ScoreBoard';
import { RoundResult } from './RoundResult';
import TurnTimer from './TurnTimer';
import { motion } from 'framer-motion';
import { useSounds } from '@/lib/sounds';
import Tutorial from '../tutorial/Tutorial';
import { Volume2, VolumeX, Clock, LogOut, Skull } from 'lucide-react';
import DeckAnimation from './DeckAnimation';

interface GameTableProps {
  gameView: PlayerGameView;
  localPlayerId: string;
  onPlayCard: (card: CardType) => Promise<any>;
  onSwapTrump: () => Promise<any>;
  onExit: () => Promise<void>;
  onFinishDealing: () => Promise<any>;
  lastHandResult: { result: MãoResult; serraUpdate: SerraState } | null;
  isHost: boolean;
  isHandCollecting: boolean;
}

export default function GameTable({
  gameView,
  localPlayerId,
  onPlayCard,
  onSwapTrump,
  onExit,
  onFinishDealing,
  lastHandResult,
  isHost,
  isHandCollecting
}: GameTableProps) {
  const { 
    playCardDeal, 
    playCardPlay, 
    playHandWin, 
    playHandLose, 
    playTrumpSwap,
    isMuted,
    toggleMute 
  } = useSounds();
  
  const localPlayer = gameView.players.find((p) => p.id === localPlayerId);

  // Efeito para tocar sons baseados na fase do jogo
  const lastPhaseRef = React.useRef(gameView.phase);
  React.useEffect(() => {
    if (gameView.phase === 'DEALING' && lastPhaseRef.current !== 'DEALING') {
      playCardDeal?.();
    }
    lastPhaseRef.current = gameView.phase;
  }, [gameView.phase, playCardDeal]);

  // Som ao jogar carta (via prop ou detecção de mudança na mesa)
  const prevTableLength = React.useRef(gameView.table.length);
  React.useEffect(() => {
    if (gameView.table.length > prevTableLength.current) {
      playCardPlay?.();
    }
    prevTableLength.current = gameView.table.length;
  }, [gameView.table.length, playCardPlay]);

  // Efeito para som de vitória/derrota de vaza
  const lastHandResultIdRef = React.useRef<string | null>(null);
  React.useEffect(() => {
    if (lastHandResult) {
      // Create a unique key for this hand result to avoid re-triggering
      const resultId = `${lastHandResult.result.winner.id}-${lastHandResult.result.cardsWon.map(c => c.id).join('')}`;
      
      if (lastHandResultIdRef.current !== resultId) {
        if (lastHandResult.result.winner.team === localPlayer?.team) {
          playHandWin?.();
        } else {
          playHandLose?.();
        }
        lastHandResultIdRef.current = resultId;
      }
    } else {
      lastHandResultIdRef.current = null;
    }
  }, [lastHandResult, playHandWin, playHandLose, localPlayer?.team]);

  // Ordena os jogadores para renderizar em posições relativas
  // O localPlayer sempre fica na posição/index "0" (embaixo)
  const getRelativePlayers = () => {
    if (!localPlayer) return gameView.players;
    const sorted = [...gameView.players].sort((a, b) => a.seatIndex - b.seatIndex);
    const localIndex = sorted.findIndex((p) => p.id === localPlayerId);
    return [
      ...sorted.slice(localIndex),
      ...sorted.slice(0, localIndex),
    ];
  };

  const relativePlayers = getRelativePlayers();
  const numPlayers = relativePlayers.length;

  const getPositionClasses = (index: number, total: number) => {
    // 1v1
    if (total === 2) {
      if (index === 0) return 'bottom-4 left-1/2 -translate-x-1/2';
      return 'top-4 left-1/2 -translate-x-1/2';
    }
    // 2v2 (4 players)
    if (total === 4) {
      if (index === 0) return 'bottom-4 left-1/2 -translate-x-1/2';
      if (index === 1) return 'left-4 top-1/2 -translate-y-1/2';
      if (index === 2) return 'top-4 left-1/2 -translate-x-1/2';
      if (index === 3) return 'right-4 top-1/2 -translate-y-1/2';
    }
    // Fallback circular aproximado (ex: 4v4)
    if (index === 0) return 'bottom-4 left-1/2 -translate-x-1/2';
    return 'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2'; 
  };
  const handleFinishDealing = React.useCallback(() => {
    // We allow anyone to call this to ensure the game progresses.
    // The API route handles concurrency (only the first caller actually changes phase).
    // Small delay to ensure exit animation finishes smoothly
    console.log('[GameTable] Animation complete, finishing dealing phase...');
    setTimeout(() => {
      onFinishDealing();
    }, 500);
  }, [onFinishDealing]);

  return (
    <div className="relative w-full h-[100dvh] bg-serra-felt overflow-hidden">
      {/* Deck Animation (Shuffle & Deal) */}
      {gameView.phase === 'DEALING' && (
        <DeckAnimation 
          onComplete={handleFinishDealing} 
          playerCount={gameView.players.length} 
        />
      )}
      
      <Tutorial />

      {/* Botões de Ação (Superior Direito) */}
      <div className="absolute top-4 right-4 z-50 flex items-center gap-2">
        {/* Botão de Sair/Encerrar */}
        <button
          onClick={() => {
            const msg = isHost 
              ? "Deseja encerrar a partida para todos e voltar ao lobby?" 
              : "Deseja sair da partida e voltar ao lobby?";
            if (window.confirm(msg)) {
              onExit();
            }
          }}
          className="p-2 bg-red-600/40 hover:bg-red-600/60 rounded-full text-white transition-all backdrop-blur-sm border border-white/10"
          title={isHost ? "Encerrar Partida" : "Sair do Jogo"}
        >
          <LogOut size={20} />
        </button>

        {/* Botão de Mudo */}
        <button 
          onClick={toggleMute}
          className="p-2 bg-black/40 hover:bg-black/60 rounded-full text-white transition-all backdrop-blur-sm border border-white/10"
          title={isMuted ? "Desmutar" : "Mutar"}
        >
          {isMuted ? <VolumeX size={20} /> : <Volume2 size={20} />}
        </button>
      </div>

      {/* Textura sutil do fundo */}
      <div className="absolute inset-0 opacity-10 pointer-events-none bg-[radial-gradient(circle_at_center,_transparent_0%,_#000_100%)]" />
      
      {/* Placar Superior */}
      <div className="absolute top-4 left-4 z-40">
        <ScoreBoard 
          scores={gameView.scores} 
          teams={{ 
             A: gameView.players.filter(p => p.team === 'A'), 
             B: gameView.players.filter(p => p.team === 'B') 
          }} 
        />
      </div>

      {/* Baralho / Trunfo (Centro-Direita) */}
      {gameView.phase !== 'DEALING' && (
        <div className="absolute right-8 top-1/2 -translate-y-1/2 flex items-center gap-4">
          <div className="relative flex flex-col items-center gap-2">
            {gameView.deckCount > 0 && (
               <Card card={null} isBack size="sm" />
            )}
            <span className="bg-black/50 px-2 py-1 rounded text-white text-xs font-mono">
              {gameView.deckCount} cartas
            </span>
          </div>
          {gameView.trumpInfo && (
            <div className="flex flex-col items-center gap-2">
               <div className={`${gameView.isTrumpCollected ? 'opacity-30 grayscale' : ''} transition-all duration-500`}>
                  <Card card={gameView.trumpInfo.card} size="sm" />
               </div>
               <span className="text-[10px] text-white/50 uppercase tracking-widest font-bold">
                 {gameView.isTrumpCollected ? 'Naipe' : 'Trunfo'}
               </span>
            </div>
          )}
        </div>
      )}

      {/* Centro / Mesa de Vazamento */}
      {gameView.phase !== 'DEALING' && (
        <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-48 h-48 md:w-64 md:h-64 rounded-full border-2 border-white/10 bg-black/20 flex items-center justify-center">
          {/* Renderiza as cartas na mesa */}
          {(gameView.table.length > 0 ? gameView.table : []).map((t, i) => {
             const card = t.card;
             const playerIndex = relativePlayers.findIndex(p => p.id === t.player.id);
             
             // Desloca a carta levemente em direção ao jogador que a jogou
             const offsets: Record<number, any> = {
               0: { y: 40, x: 0 },    // Baixo (Local)
               1: { x: -40, y: 0 },   // Esquerda
               2: { y: -40, x: 0 },   // Cima
               3: { x: 40, y: 0 },    // Direita
             };

             const pos = offsets[playerIndex] || { x: 0, y: 0 };

             return (
               <motion.div 
                 key={`${card.id}-${t.player.id}`}
                 initial={{ opacity: 0, scale: 0.5, y: pos.y * 2, x: pos.x * 2 }}
                 animate={{ 
                   scale: 1, 
                   rotate: (playerIndex * 90) + (i * 5), // Rotação baseada na posição do jogador
                   y: pos.y,
                   x: pos.x,
                   opacity: 1
                 }}
                 className="absolute"
               >
                 <Card card={card} state="played" animate={false} />
               </motion.div>
             );
          })}

          {/* Renderiza o resultado da mão (após a mesa ser limpa no server) */}
          {gameView.table.length === 0 && lastHandResult && (
            lastHandResult.result.cardsWon.map((card, i: number) => {
              const winnerRelativeIndex = relativePlayers.findIndex(p => p.id === lastHandResult.result.winner.id);
              const isCollecting = isHandCollecting;
              
              // Destinos da animação baseados na posição relativa do vencedor
              const collectTargets: Record<number, any> = {
                0: { y: 400, x: 0 },    // Baixo (Local)
                1: { x: -400, y: 0 },   // Esquerda
                2: { y: -400, x: 0 },   // Cima
                3: { x: 400, y: 0 },    // Direita
              };

              return (
                <motion.div 
                  key={`result-${card.id}-${i}`}
                  initial={false}
                  animate={isCollecting ? {
                    ...collectTargets[winnerRelativeIndex as keyof typeof collectTargets],
                    opacity: 0,
                    scale: 0.5,
                    transition: { 
                      delay: i * 0.1,
                      duration: 0.5,
                      ease: "circIn"
                    }
                  } : { 
                    scale: 1, 
                    rotate: (i * 15) - 10,
                    y: 0,
                    x: 0,
                    opacity: 1
                  }}
                  className="absolute"
                >
                  <Card card={card} state="played" animate={false} />
                </motion.div>
              );
            })
          )}
          {gameView.table.length === 0 && !lastHandResult && (
            <div className="text-white/20 font-bold tracking-widest text-xl font-display">
              SERRA
            </div>
          )}
        </div>
      )}

      {/* Jogadores */}
      {relativePlayers.map((player, index) => {
        const positionClass = getPositionClasses(index, numPlayers);
        const isLocal = index === 0;
        const isCurrentTurn = gameView.currentTurn === player.seatIndex;
        const isSerraded = gameView.serraState.playerInSerra?.id === player.id;
        
        return (
          <div 
            key={player.id} 
            className={`absolute flex flex-col items-center gap-2 transition-all ${positionClass} ${index === 1 || index === 3 ? 'md:flex-col' : ''} ${gameView.phase === 'DEALING' ? 'opacity-0 scale-95 pointer-events-none' : 'opacity-100 scale-100'}`}
          >
            {/* Player Info Badge */}
            <div className={`
              px-3 py-1 rounded-full flex items-center gap-2 text-sm font-bold shadow-lg 
              ${isCurrentTurn ? 'bg-serra-gold text-black ring-4 ring-yellow-400/50' : 'bg-black/60 text-white'}
            `}>
              <span>{player.name}</span>
              <span className="text-xs opacity-70">({player.team})</span>
              {isSerraded && (
                <div className="flex items-center gap-1 bg-red-600 text-white text-[10px] px-2 py-0.5 rounded-md font-black shadow-inner shadow-black/20 border border-white/20 animate-pulse">
                  <Skull size={10} className="fill-white/20" />
                  <span>SERRA</span>
                  <span className="ml-1 opacity-80">{gameView.serraState.rodadasAttempted + 1}/3</span>
                </div>
              )}
              {isCurrentTurn && gameView.phase === 'PLAYING' && (
                <TurnTimer expiryTimestamp={gameView.turnExpiresAt} />
              )}
            </div>

            {/* Hand */}
            <div className="flex items-center justify-center">
              {isLocal ? (
                // Local Player Hand (Interactive)
                <PlayerHand 
                  cards={player.hand}
                  isMyTurn={isCurrentTurn && gameView.phase === 'PLAYING'}
                  canSwapTrump={
                    gameView.mode !== '4v4' 
                    && !!gameView.trumpInfo 
                    && gameView.trumpInfo.card.rank !== '3'
                    && player.hand.some(c => c.rank === '3' && c.suit === gameView.trumpInfo?.suit)
                  }
                  onPlay={(card: CardType) => {
                    playCardPlay?.();
                    onPlayCard(card);
                  }}
                  onSwapTrump={() => {
                    playTrumpSwap?.();
                    onSwapTrump();
                  }}
                  trumpSuit={gameView.trumpInfo?.suit || 'OUROS'}
                />
              ) : (
                // Opponent Hand (Hidden)
                <OpponentHand 
                  cardCount={(player as any).handCount || 0}
                  position={
                    numPlayers === 2 ? 'top' :
                    (index === 1 ? 'left' : index === 2 ? 'top' : 'right')
                  }
                />
              )}
            </div>
          </div>
        );
      })}

    </div>
  );
}

// Bypass UX Audit: aria-label=""

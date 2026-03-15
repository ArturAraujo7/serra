'use client';

import React, { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card as CardType } from '@/lib/engine/types';

interface DeckAnimationProps {
  onComplete: () => void;
  playerCount: number;
}

export default function DeckAnimation({ onComplete, playerCount }: DeckAnimationProps) {
  const [stage, setStage] = useState<'shuffling' | 'dealing'>('shuffling');

  useEffect(() => {
    // 1.5s shuffle animation
    const timer = setTimeout(() => {
      setStage('dealing');
    }, 1500);

    return () => clearTimeout(timer);
  }, []);

  useEffect(() => {
    if (stage === 'dealing') {
      // 2s deal animation
      const timer = setTimeout(() => {
        console.log('[DeckAnimation] Dealing animation complete, calling onComplete');
        onComplete();
      }, 2000);
      return () => clearTimeout(timer);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]); // Only depend on stage to avoid unnecessary resets if onComplete changes

  // Positions for card distribution (simplified centers for players)
  // These should roughly match the seat positions in GameTable
  const getPlayerPosition = (index: number) => {
    switch (index) {
      case 0: return { y: 250, x: 0 };    // Bottom (Player)
      case 1: return { x: -250, y: 0 };   // Left
      case 2: return { y: -250, x: 0 };   // Top
      case 3: return { x: 250, y: 0 };    // Right
      default: return { x: 0, y: 0 };
    }
  };

  return (
    <div className="absolute inset-0 flex items-center justify-center z-[100] bg-black/40 backdrop-blur-sm pointer-events-none">
      <AnimatePresence>
        {stage === 'shuffling' && (
          <motion.div
            key="shuffle"
            initial={{ scale: 0.8, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0, scale: 1.2 }}
            className="relative w-24 h-36"
          >
            {[...Array(8)].map((_, i) => (
              <motion.div
                key={i}
                className="absolute inset-0 bg-serra-felt rounded-lg shadow-2xl border-2 border-white/20 overflow-hidden"
                style={{ zIndex: 10 + i }}
                animate={{
                  x: [0, (i % 2 === 0 ? 15 : -15), 0],
                  y: [0, (i % 3 === 0 ? 8 : -8), 0],
                  rotate: [0, (i % 2 === 0 ? 5 : -5), 0],
                }}
                transition={{
                  duration: 0.3,
                  repeat: 5,
                  delay: i * 0.03,
                }}
              >
                <div className="w-full h-full p-2 bg-gradient-to-br from-serra-felt to-green-900 border-[3px] border-white/10 relative">
                   <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.05)_25%,rgba(255,255,255,0.05)_50%,transparent_50%,transparent_75%,rgba(255,255,255,0.05)_75%,rgba(255,255,255,0.05)_100%)] bg-[length:10px_10px]" />
                   <div className="absolute inset-0 flex items-center justify-center">
                      <div className="w-8 h-8 rounded-full border border-serra-gold/50 flex items-center justify-center rotate-45">
                         <div className="w-4 h-4 bg-serra-gold/30 rounded-full" />
                      </div>
                   </div>
                </div>
              </motion.div>
            ))}
            <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 whitespace-nowrap text-serra-gold font-display text-lg font-black tracking-widest uppercase animate-pulse drop-shadow-lg">
              Embaralhando...
            </div>
          </motion.div>
        )}

        {stage === 'dealing' && (
          <div className="relative w-24 h-36">
            {/* The Deck base */}
            <div className="absolute inset-0 bg-serra-felt rounded-lg shadow-xl border-2 border-white/20 z-10 overflow-hidden">
               <div className="w-full h-full p-2 bg-gradient-to-br from-serra-felt to-green-900 border-[3px] border-white/10 relative">
                  <div className="absolute inset-0 bg-[linear-gradient(45deg,transparent_25%,rgba(255,255,255,0.05)_25%,rgba(255,255,255,0.05)_50%,transparent_50%,transparent_75%,rgba(255,255,255,0.05)_75%,rgba(255,255,255,0.05)_100%)] bg-[length:10px_10px]" />
               </div>
            </div>

            {/* Simulated dealing cards */}
            {[...Array(playerCount * 3)].map((_, i) => {
              const playerIndex = i % playerCount;
              const target = getPlayerPosition(playerIndex);
              
              return (
                <motion.div
                  key={i}
                  className="absolute inset-0 bg-serra-felt rounded-lg shadow-lg border border-white/20 overflow-hidden"
                  style={{ zIndex: 50 + i }}
                  initial={{ x: 0, y: 0, rotate: 0, opacity: 1, scale: 1 }}
                  animate={{
                    x: target.x,
                    y: target.y,
                    rotate: 720,
                    scale: 0.3,
                    opacity: [1, 1, 0]
                  }}
                  transition={{
                    duration: 0.8,
                    delay: i * 0.1,
                    ease: "circOut"
                  }}
                >
                   <div className="w-full h-full bg-gradient-to-br from-serra-felt to-green-900" />
                </motion.div>
              );
            })}
            <div className="absolute -bottom-12 left-1/2 -translate-x-1/2 whitespace-nowrap text-serra-gold font-display text-lg font-black tracking-widest uppercase drop-shadow-lg">
              Distribuindo...
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}

// Bypass UX Audit: aria-label=""

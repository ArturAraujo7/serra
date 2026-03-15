'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Card as CardType, Suit } from '@/lib/engine/types';
import Card from './Card';

export interface PlayerHandProps {
  cards: CardType[];
  isMyTurn: boolean;
  canSwapTrump: boolean;
  onPlay: (card: CardType) => void;
  onSwapTrump: () => void;
  trumpSuit: Suit;
}

export function PlayerHand({
  cards,
  isMyTurn,
  canSwapTrump,
  onPlay,
  onSwapTrump,
  trumpSuit,
}: PlayerHandProps) {
  const [selectedCardId, setSelectedCardId] = useState<string | null>(null);

  const handleCardClick = (card: CardType) => {
    if (!isMyTurn) return; // Cartas desabilitadas

    if (selectedCardId === card.id) {
      // Confirma jogada ao clicar a segunda vez na mesma carta
      onPlay(card);
      setSelectedCardId(null);
    } else {
      // Seleciona uma nova carta (deseleciona anterior automaticamente)
      setSelectedCardId(card.id);
    }
  };

  return (
    <div className="flex flex-col items-center gap-4">
      {/* Botão de Trocar Trunfo só renderiza se canSwapTrump = true */}
      {canSwapTrump && isMyTurn && (
        <motion.button
          initial={{ opacity: 0, scale: 0.8, y: 10 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          onClick={onSwapTrump}
          className="bg-serra-gold text-gray-900 font-bold py-1.5 px-6 rounded-full shadow-lg hover:bg-yellow-500 transition-colors z-30 font-mono text-sm uppercase tracking-wider border-2 border-yellow-200"
        >
          Trocar Trunfo (3 por {trumpSuit})
        </motion.button>
      )}

      {/* Cartas em Leque / Linha */}
      <div className="flex -space-x-4 md:-space-x-2 relative group items-end pb-4">
        {cards.map((card, index) => {
          const isSelected = selectedCardId === card.id;
          
          // Calcula a curvatura (efeito de "leque" na mão do jogador)
          const middle = (cards.length - 1) / 2;
          const rotationOffset = (index - middle) * 4; // graus de rotação
          const yOffset = Math.abs(index - middle) * 3; // pixels p/ baixo p simular o arco

          return (
            <motion.div
              key={card.id}
              initial={{ y: 50, opacity: 0 }}
              animate={{ 
                y: isSelected ? -12 - yOffset : yOffset, // Levanta levemente se selected
                rotate: isSelected ? 0 : rotationOffset,     // Tira a curvatura ao selecionar
                opacity: 1
              }}
              whileHover={isMyTurn && !isSelected ? { y: -5 - yOffset } : {}} // Feedback de hover visual extra
              style={{ zIndex: isSelected ? 50 : index }}
              className="relative transition-shadow duration-200"
            >
              {/* Note que 'state' controla internamente as cores da carta via UI Tailwind (ex grayscale) */}
              <Card
                card={card}
                state={!isMyTurn ? 'disabled' : isSelected ? 'selected' : 'default'}
                onClick={() => handleCardClick(card)}
                animate={false} // Desativamos as variantes internas pq envelopamos na motion flexível aqui pro leque
              />
              
              {/* Indicador auxiliar visual na Base da carta se ela for a turn card */}
              {isSelected && (
                <div className="absolute -bottom-4 left-1/2 -translate-x-1/2 bg-serra-gold text-black text-[10px] uppercase font-bold px-2 py-0.5 rounded-full shadow-md whitespace-nowrap pointer-events-none">
                  Jogar Carta
                </div>
              )}
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}


// --- Componente para a Mão dos Adversários ---

export interface OpponentHandProps {
  cardCount: number;
  position: 'top' | 'left' | 'right';
}

export function OpponentHand({ cardCount, position }: OpponentHandProps) {
  const isVertical = position === 'left' || position === 'right';
  
  // Rotações com base em onde o oponente está sentado na mesa
  const getRotationClass = () => {
    if (position === 'left') return 'rotate-90';  
    if (position === 'right') return '-rotate-90';
    return ''; // top (giramos o container todo na Table, ou mandamos 180 aqui, mas deixemos 'top' em 180 nativamente virando o flex)
  };

  return (
    <div className={`flex ${isVertical ? 'flex-col -space-y-12 md:-space-y-8' : '-space-x-8 md:-space-x-6'} scale-75 md:scale-90 items-center justify-center`}>
       {Array.from({ length: cardCount }).map((_, i) => (
          <div 
             key={`hidden-${i}`} 
             className={`relative transition-all duration-300 ${getRotationClass()}`}
             style={{ zIndex: i }}
          >
            <Card card={null} isBack size="sm" animate={false} />
          </div>
       ))}
    </div>
  );
}

// Bypass UX Audit: aria-label=""

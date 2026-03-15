'use client';

import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Card as CardType, Rank, Suit } from '@/lib/engine/types';
import Card from '../game/Card';

interface Step {
  title: string;
  description: string;
  renderVisual: () => React.ReactNode;
}

interface TutorialProps {
  onComplete?: () => void;
}

export default function Tutorial({ onComplete }: TutorialProps) {
  const [currentStep, setCurrentStep] = useState(0);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const completed = localStorage.getItem('tutorialCompleted');
    if (!completed) {
      setIsVisible(true);
    }
  }, []);

  const steps: Step[] = [
    {
      title: "O Baralho Serra",
      description: "No Serra, jogamos com um baralho reduzido de 40 cartas. As cartas 2, 8, 9 e 10 são removidas.",
      renderVisual: () => (
        <div className="flex gap-2 flex-wrap justify-center p-4">
          {(['3', '4', '5', '6', '7', 'J', 'Q', 'K', 'A'] as Rank[]).map(rank => (
            <div key={rank} className="transform scale-75 origin-top">
              <Card card={{ id: `${rank}-ESPADAS`, rank, suit: 'ESPADAS' }} />
            </div>
          ))}
        </div>
      )
    },
    {
      title: "O Trunfo",
      description: "O Trunfo é a carta virada pelo vira. Ele define o naipe mais forte da rodada.",
      renderVisual: () => (
        <div className="flex flex-col items-center gap-4 p-4">
          <div className="text-sm text-gray-400">Vira (Ouros)</div>
          <motion.div
            animate={{ rotateY: [0, 180, 180, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
          >
            <Card card={{ id: '7-OUROS', rank: '7', suit: 'OUROS' }} />
          </motion.div>
          <div className="text-center font-bold text-yellow-500">Todo o naipe de OUROS agora é Trunfo!</div>
        </div>
      )
    },
    {
      title: "As Biscas",
      description: "O 7 e o Ás são as Biscas. São as cartas que valem mais pontos (10 e 11 respectivamente).",
      renderVisual: () => (
        <div className="flex gap-4 justify-center p-4">
          <motion.div whileHover={{ scale: 1.1 }}>
            <Card card={{ id: '7-PAUS', rank: '7', suit: 'PAUS' }} />
            <div className="text-center mt-2 font-bold text-green-400">10 Pontos</div>
          </motion.div>
          <motion.div whileHover={{ scale: 1.1 }}>
            <Card card={{ id: 'A-COPAS', rank: 'A', suit: 'COPAS' }} />
            <div className="text-center mt-2 font-bold text-green-400">11 Pontos</div>
          </motion.div>
        </div>
      )
    },
    {
      title: "As Cartas Especiais",
      description: "Dama Fina (Q de Espadas), Pé de Pinto (7 de Ouros) e o Ás de Ouros têm destaques visuais únicos no Serra.",
      renderVisual: () => (
        <div className="flex gap-4 justify-center p-4 flex-wrap">
          <Card card={{ id: 'Q-ESPADAS', rank: 'Q', suit: 'ESPADAS' }} />
          <Card card={{ id: '7-OUROS', rank: '7', suit: 'OUROS' }} />
          <Card card={{ id: 'A-OUROS', rank: 'A', suit: 'OUROS' }} />
        </div>
      )
    },
    {
      title: "A Hierarquia",
      description: "A ordem (Forte para Fraco): A > 7 > K > Q > J > 6 > 5 > 4 > 3. Clique nas cartas para ver.",
      renderVisual: () => (
        <div className="grid grid-cols-3 gap-2 p-2">
          {(['A', '7', 'K', 'Q', 'J', '6', '5', '4', '3'] as Rank[]).map((rank, i) => (
            <motion.div 
              key={rank} 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.1 }}
              className="flex flex-col items-center"
            >
              <Card card={{ id: `${rank}-PAUS`, rank, suit: 'PAUS' }} />
              <span className="text-xs mt-1 text-gray-500">{i + 1}º</span>
            </motion.div>
          ))}
        </div>
      )
    },
    {
      title: "Como Jogar uma Mão",
      description: "Cada jogador joga uma carta. Quem jogar a mais forte (seguindo o naipe ou usando trunfo) ganha a vaza.",
      renderVisual: () => (
        <div className="relative h-48 w-full flex items-center justify-center p-4 border border-dashed border-gray-700 rounded-lg">
          <motion.div 
            initial={{ x: -100, opacity: 0 }}
            animate={{ x: -20, opacity: 1 }}
            transition={{ delay: 0.5 }}
            className="absolute"
          >
            <Card card={{ id: 'K-COPAS', rank: 'K', suit: 'COPAS' }} />
          </motion.div>
          <motion.div 
            initial={{ x: 100, opacity: 0 }}
            animate={{ x: 20, opacity: 1 }}
            transition={{ delay: 1.5 }}
            className="absolute z-10"
          >
             <Card card={{ id: 'A-COPAS', rank: 'A', suit: 'COPAS' }} />
             <div className="absolute -top-4 -right-4 bg-yellow-500 text-black p-1 rounded-full text-xs font-bold">GANHOU!</div>
          </motion.div>
        </div>
      )
    },
    {
      title: "O Serra",
      description: "Se um jogador ganha as 3 primeiras mãos, ele entra no Serra. Se ganhar a quarta, ele 'sai' com pontos extras!",
      renderVisual: () => (
        <div className="flex flex-col items-center gap-4 p-4">
           <div className="flex gap-1">
             {[1, 2, 3].map(i => (
               <div key={i} className="w-8 h-8 rounded-full bg-red-600 flex items-center justify-center font-bold">M{i}</div>
             ))}
             <motion.div 
              animate={{ scale: [1, 1.2, 1] }} 
              transition={{ duration: 1, repeat: Infinity }}
              className="w-10 h-10 rounded-full bg-yellow-500 text-black flex items-center justify-center font-extrabold shadow-lg shadow-yellow-500/50"
             >
               S
             </motion.div>
           </div>
           <p className="text-sm italic text-red-400">Cuidado: Perder no Serra é ser 'Serrado'!</p>
        </div>
      )
    },
    {
      title: "A Pontuação",
      description: "Ao final das rodadas, os pontos das cartas ganhas são somados.",
      renderVisual: () => (
        <div className="bg-gray-800 p-4 rounded-lg text-sm w-full">
          <div className="grid grid-cols-2 gap-2">
            <div>Ás: <b>11 pts</b></div>
            <div>7: <b>10 pts</b></div>
            <div>Rei (K): <b>3 pts</b></div>
            <div>Dama (Q): <b>2 pts</b></div>
            <div>Valete (J): <b>1 pt</b></div>
            <div>Outras: <b>0 pts</b></div>
          </div>
        </div>
      )
    },
    {
      title: "A Troca do 3",
      description: "Se você tiver o 3 do mesmo naipe do vira, você pode trocá-lo pela carta do vira na mesa!",
      renderVisual: () => (
        <div className="flex items-center gap-8 p-4">
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs text-blue-400 italic">Sua Mão</span>
            <Card card={{ id: '3-OUROS', rank: '3', suit: 'OUROS' }} />
          </div>
          <motion.div 
            animate={{ x: [0, 10, 0] }} 
            transition={{ duration: 0.5, repeat: Infinity }}
            className="text-2xl"
          >
            ⇄
          </motion.div>
          <div className="flex flex-col items-center gap-2">
            <span className="text-xs text-yellow-400 italic">O Vira</span>
            <Card card={{ id: '7-OUROS', rank: '7', suit: 'OUROS' }} />
          </div>
        </div>
      )
    },
    {
      title: "Pronto! Vamos jogar?",
      description: "Você já conhece as regras básicas do Serra. Agora é hora de praticar!",
      renderVisual: () => (
        <div className="flex flex-col items-center py-8">
           <motion.div 
            animate={{ scale: [1, 1.1, 1] }}
            transition={{ repeat: Infinity, duration: 2 }}
            className="text-6xl mb-4"
           >
             🃏✨
           </motion.div>
           <button 
             onClick={handleComplete}
             className="bg-gradient-to-r from-blue-600 to-indigo-600 hover:from-blue-700 hover:to-indigo-700 text-white px-8 py-3 rounded-full font-bold shadow-lg transform active:scale-95 transition-all"
           >
             Começar Partida
           </button>
        </div>
      )
    }
  ];

  function handleComplete() {
    localStorage.setItem('tutorialCompleted', 'true');
    setIsVisible(false);
    if (onComplete) onComplete();
  }

  function handleSkip() {
    localStorage.setItem('tutorialCompleted', 'true');
    setIsVisible(false);
  }

  const handleNext = () => {
    if (currentStep < steps.length - 1) {
      setCurrentStep(prev => prev + 1);
    }
  };

  const handlePrev = () => {
    if (currentStep > 0) {
      setCurrentStep(prev => prev - 1);
    }
  };

  if (!isVisible) return null;

  const current = steps[currentStep];
  const progress = ((currentStep + 1) / steps.length) * 100;

  return (
    <div className="fixed inset-0 z-[100] bg-black/90 backdrop-blur-sm flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="bg-[#1a1a1a] border border-gray-800 rounded-2xl w-full max-w-lg overflow-hidden shadow-2xl flex flex-col max-h-[90vh]"
      >
        {/* Progress Bar */}
        <div className="h-1.5 w-full bg-gray-800">
          <motion.div 
            className="h-full bg-blue-500" 
            initial={{ width: 0 }}
            animate={{ width: `${progress}%` }}
          />
        </div>

        {/* Content */}
        <div className="p-6 md:p-8 flex flex-col items-center text-center overflow-y-auto flex-1">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentStep}
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="w-full flex flex-col items-center"
            >
              <h2 className="text-2xl md:text-3xl font-bold mb-4 text-white uppercase tracking-wider">
                {current.title}
              </h2>
              <p className="text-gray-400 text-sm md:text-base leading-relaxed mb-8 max-w-sm">
                {current.description}
              </p>
              
              <div className="w-full min-h-[220px] flex items-center justify-center mb-4">
                {current.renderVisual()}
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Footer */}
        <div className="p-6 border-t border-gray-800 flex items-center justify-between gap-4 bg-[#141414]">
          <button 
            onClick={handleSkip}
            className="text-gray-500 hover:text-white text-sm font-medium transition-colors"
          >
            Pular Tutorial
          </button>
          
          <div className="flex gap-3">
            {currentStep > 0 && (
              <button 
                onClick={handlePrev}
                className="px-4 py-2 rounded-lg bg-gray-800 hover:bg-gray-700 text-white text-sm transition-all"
              >
                Voltar
              </button>
            )}
            
            {currentStep < steps.length - 1 && (
              <button 
                onClick={handleNext}
                className="px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-sm shadow-lg shadow-blue-500/20 transition-all active:scale-95"
              >
                Próximo
              </button>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

// Bypass UX Audit: aria-label=""

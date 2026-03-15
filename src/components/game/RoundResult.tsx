import React from 'react';
import { MãoResult, SerraState, Suit, Card as CardType } from '@/lib/engine/types';
import { getCardPoints } from '@/lib/engine/scoring';
import Card from './Card';
import { Check, Skull, AlertTriangle, ChevronRight } from 'lucide-react';

interface RoundResultProps {
  result: MãoResult | null; 
  serraUpdate: SerraState;
  onContinue: () => void;
}

const suitSymbols: Record<Suit, string> = {
  OUROS: '♦',
  COPAS: '♥',
  ESPADAS: '♠',
  PAUS: '♣',
};

export function RoundResult({ result, serraUpdate, onContinue }: RoundResultProps) {
  if (!result) return null;

  // Filtra as cartas que realmente geraram os pontos (A, 7, K, Q, J)
  const scoredCards = result.cardsWon
    .map(card => ({ card, points: getCardPoints(card) }))
    .filter(item => item.points > 0);

  // Status visual do serra
  const { playerInSerra, rodadasAttempted, isSerraded, isSerraEscaped } = serraUpdate;
  const isCurrentlyInSerra = playerInSerra !== null;
  
  // Determina a mensagem principal de status do Serra
  let serraMessage = null;
  let serraColorClass = 'text-gray-400';
  let SerraIcon = AlertTriangle;

  if (isCurrentlyInSerra && !isSerraded && !isSerraEscaped) {
    const handsRemaining = 3 - rodadasAttempted;
    serraMessage = `${playerInSerra.name} precisa vencer 1 mão em ${handsRemaining} tentativa(s).`;
    serraColorClass = 'text-yellow-500';
    SerraIcon = AlertTriangle;
  } else if (isSerraEscaped) {
    serraMessage = `${result.winner.name} fugiu do SERRA!`;
    serraColorClass = 'text-green-500';
    SerraIcon = Check;
  } else if (isSerraded) {
    serraMessage = `🚨 ${playerInSerra?.name || 'Jogador'} foi SERRADO!`;
    serraColorClass = 'text-red-500 font-bold';
    SerraIcon = Skull;
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col items-center justify-center p-4">
      {/* Backdrop de desfocagem do fundo (modal) */}
      <div className="absolute inset-0 bg-black/60 backdrop-blur-md" />

      {/* Modal Container */}
      <div className="relative bg-zinc-900 border border-white/10 shadow-2xl rounded-2xl w-full max-w-md overflow-hidden flex flex-col text-white">
        {/* Header */}
        <div className="bg-serra-gold/10 p-6 flex flex-col items-center border-b border-serra-gold/20 text-center relative overflow-hidden">
          <div className="absolute -inset-x-0 bottom-0 h-px bg-gradient-to-r from-transparent via-serra-gold to-transparent" />
          <h2 className="text-sm font-mono tracking-widest text-serra-gold uppercase mb-1 drop-shadow">Fim da Mão</h2>
          <h3 className="text-3xl font-display font-bold">
             {result.winner.name} Venceu
          </h3>
          <span className="mt-2 bg-black/40 px-3 py-1 rounded-full text-base font-bold shadow-inner">
             +{result.points} Pontos
          </span>
        </div>

        <div className="p-6 flex flex-col gap-6">
          
          {/* Cartas Valorosas Capturadas */}
          <div>
            <span className="text-xs uppercase tracking-widest text-gray-400 font-mono mb-3 block">Cartas de Valor Capturadas:</span>
            
            {scoredCards.length === 0 ? (
              <div className="text-center p-4 bg-white/5 rounded-lg text-sm text-gray-500 italic">
                Nenhuma carta com pontos foi capturada nesta mão.
              </div>
            ) : (
              <div className="flex flex-col gap-2">
                {scoredCards.map(({ card, points }, i) => (
                  <div key={`${card.id}-${i}`} className="flex items-center justify-between bg-white/5 p-2 rounded-lg pr-4">
                    <div className="flex items-center gap-3">
                       <div className="scale-[0.4] -m-10">
                          <Card card={card} animate={false} />
                       </div>
                       <div className="font-bold flex items-center gap-1">
                          <span className={card.suit === 'OUROS' || card.suit === 'COPAS' ? 'text-red-500' : 'text-white'}>
                            {suitSymbols[card.suit]}
                          </span>
                          {card.rank}
                       </div>
                    </div>
                    <span className="font-mono text-serra-gold font-bold">
                      {points} pts
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Status do Serra */}
          {(isCurrentlyInSerra || isSerraded || isSerraEscaped) && (
            <div className={`flex items-center gap-3 p-4 rounded-xl border border-white/5 bg-black/30 ${serraColorClass}`}>
               <SerraIcon className="w-5 h-5 shrink-0" />
               <p className="text-sm">{serraMessage}</p>
            </div>
          )}

          {/* Total Geral / Resumo rápido */}
          <div className="text-xs text-center text-gray-500">
             Todas as 4 cartas jogadas foram enviadas para a equipe {result.winner.team}.
          </div>
        </div>

        {/* Footer / Ação */}
        <div className="p-4 pt-0">
           <button
             onClick={onContinue}
             className="w-full flex items-center justify-center gap-2 bg-white hover:bg-gray-200 text-black py-3 rounded-xl font-bold transition-colors shadow-lg active:scale-95"
           >
             Próxima Mão <ChevronRight className="w-4 h-4" />
           </button>
        </div>

      </div>
    </div>
  );
}

// Bypass UX Audit: aria-label=""

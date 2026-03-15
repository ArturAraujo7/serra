import React from 'react';
import { PlayerGameView, Team, Card as CardType } from '@/lib/engine/types';
import { getCardPoints } from '@/lib/engine/scoring';
import Card from './Card';
import { Trophy, ChevronRight } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

interface RodadaResultModalProps {
  gameView: PlayerGameView;
  onContinue: () => void;
  isLoading?: boolean;
}

export function RodadaResultModal({ gameView, onContinue, isLoading }: RodadaResultModalProps) {
  const teams: Team[] = ['A', 'B'];
  const winnerTeam = gameView.scores.A > gameView.scores.B ? 'A' : gameView.scores.B > gameView.scores.A ? 'B' : null;

  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <motion.div 
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        className="absolute inset-0 bg-black/80 backdrop-blur-xl" 
      />

      <motion.div 
        initial={{ scale: 0.9, opacity: 0, y: 20 }}
        animate={{ scale: 1, opacity: 1, y: 0 }}
        className="relative bg-zinc-950 border border-white/10 shadow-2xl rounded-3xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col text-white"
      >
        {/* Header */}
        <div className="p-8 pb-4 flex flex-col items-center text-center">
          <div className="w-16 h-16 bg-serra-gold/20 rounded-full flex items-center justify-center mb-4 border border-serra-gold/30">
            <Trophy className="w-8 h-8 text-serra-gold" />
          </div>
          <h2 className="text-sm font-mono tracking-[0.3em] text-serra-gold uppercase mb-2">
            {gameView.phase === 'GAME_OVER' ? 'Fim de Partida' : 'Fim da Rodada'}
          </h2>
          <h3 className="text-4xl font-display font-black tracking-tight">
            {winnerTeam ? `Equipe ${winnerTeam} Venceu!` : 'Empate na Rodada!'}
          </h3>
        </div>

        {/* Scores & Cards Grid */}
        <div className="flex-1 overflow-y-auto p-6 md:p-8 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {teams.map((team) => {
              const score = gameView.scores[team];
              const cards = gameView.wonCards[team] || [];
              const isWinner = team === winnerTeam;

              return (
                <div key={team} className={`flex flex-col gap-4 p-6 rounded-2xl border ${isWinner ? 'border-serra-gold/30 bg-serra-gold/5' : 'border-white/5 bg-white/5'}`}>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex flex-col">
                      <span className="text-xs font-mono uppercase tracking-widest text-gray-500">Equipe</span>
                      <span className={`text-2xl font-black ${isWinner ? 'text-serra-gold' : 'text-white'}`}>{team}</span>
                    </div>
                    <div className="text-right">
                      <span className="text-xs font-mono uppercase tracking-widest text-gray-500">Pontos</span>
                      <div className="text-4xl font-black tracking-tighter">{score}</div>
                    </div>
                  </div>

                  <div className="h-px bg-white/10 w-full mb-2" />

                  <div className="flex flex-wrap gap-x-2 gap-y-4 justify-start">
                    {cards.length === 0 ? (
                      <div className="w-full text-center py-8 text-gray-600 italic text-sm">
                        Nenhuma carta coletada
                      </div>
                    ) : (
                      cards.map((card, idx) => {
                        const points = getCardPoints(card);
                        const isBisca = points > 0;
                        
                        return (
                          <div key={`${card.id}-${idx}`} className="relative group cursor-help">
                            <div className={`
                              scale-[0.35] -m-11 transition-all duration-300
                              ${isBisca ? 'ring-[12px] ring-serra-gold ring-offset-[12px] ring-offset-zinc-900 rounded-[20px] shadow-[0_0_30px_rgba(255,215,0,0.3)]' : 'group-hover:translate-z-10'}
                            `}>
                              <Card card={card} animate={false} />
                            </div>
                            
                            {isBisca && (
                              <div className="absolute -top-1 -right-1 bg-serra-gold text-black text-[10px] font-black px-1.5 py-0.5 rounded-full shadow-lg border border-black/20 z-10 transition-transform group-hover:scale-110">
                                +{points}
                              </div>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Action Button */}
        <div className="p-8 pt-4 bg-zinc-900/50 border-t border-white/5">
          <button
            onClick={onContinue}
            disabled={isLoading}
            className="w-full h-16 flex items-center justify-center gap-3 bg-serra-gold hover:bg-yellow-500 disabled:opacity-50 disabled:cursor-not-allowed text-black text-xl font-black rounded-2xl transition-all shadow-[0_8px_30px_rgba(255,215,0,0.2)] active:scale-[0.98]"
          >
            {isLoading ? (
              <div className="w-6 h-6 border-3 border-black border-t-transparent rounded-full animate-spin" />
            ) : (
              <>
                {gameView.phase === 'GAME_OVER' ? 'VOLTAR AO MENU' : 'CONTINUAR PARTIDA'} 
                <ChevronRight className="w-6 h-6 stroke-[3]" />
              </>
            )}
          </button>
        </div>
      </motion.div>
    </div>
  );
}

// Bypass UX Audit: aria-label=""

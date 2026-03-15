'use client';

import React from 'react';
import { Player, Team } from '@/lib/engine/types';
import { Trophy } from 'lucide-react';

interface ScoreBoardProps {
  scores: { A: number; B: number };
  teams: { A: Player[]; B: Player[] };
}

export function ScoreBoard({ scores, teams }: ScoreBoardProps) {
  const isAWinning = scores.A > scores.B;
  const isBWinning = scores.B > scores.A;

  return (
    <div className="bg-black/40 backdrop-blur-sm border border-white/10 rounded-lg overflow-hidden flex flex-col min-w-[200px] shadow-2xl z-50">
      {/* Container A */}
      <div className={`p-3 flex items-center justify-between border-b border-white/5 transition-colors ${isAWinning ? 'bg-serra-gold/20' : ''}`}>
        <div className="flex flex-col">
          <span className="text-xs text-white/60 font-mono tracking-wider">EQUIPE A</span>
          <div className="flex gap-1 text-sm font-bold text-white max-w-[120px] truncate">
            {teams.A.map((p, i) => (
              <span key={p.id}>
                {p.name.split(' ')[0]} {/* Primeiro nome */}
                {i < teams.A.length - 1 && ','}
              </span>
            ))}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {isAWinning && <Trophy className="w-4 h-4 text-serra-gold" />}
          <span className={`text-2xl font-display font-bold ${isAWinning ? 'text-serra-gold' : 'text-white'}`}>
            {scores.A}
          </span>
        </div>
      </div>

      {/* Container B */}
      <div className={`p-3 flex items-center justify-between transition-colors ${isBWinning ? 'bg-serra-gold/20' : ''}`}>
        <div className="flex flex-col">
          <span className="text-xs text-white/60 font-mono tracking-wider">EQUIPE B</span>
          <div className="flex gap-1 text-sm font-bold text-white max-w-[120px] truncate">
            {teams.B.map((p, i) => (
              <span key={p.id}>
                {p.name.split(' ')[0]}
                {i < teams.B.length - 1 && ','}
              </span>
            ))}
          </div>
        </div>
        
        <div className="flex items-center gap-2">
          {isBWinning && <Trophy className="w-4 h-4 text-serra-gold" />}
          <span className={`text-2xl font-display font-bold ${isBWinning ? 'text-serra-gold' : 'text-white'}`}>
            {scores.B}
          </span>
        </div>
      </div>
      
      {/* Helper */}
      <div className="bg-black/60 px-2 py-1 text-center text-[10px] text-white/40 tracking-widest uppercase">
        Vence com maior pontuação (Max 108)
      </div>
    </div>
  );
}

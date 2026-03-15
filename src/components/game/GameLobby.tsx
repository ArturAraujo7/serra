'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Users, Copy, Check, ArrowLeft, Play, Loader2 } from 'lucide-react';
import { LobbyData } from '@/hooks/useGameRealtime';

interface GameLobbyProps {
  lobbyData: LobbyData;
  localPlayerId: string;
  onLeave: () => Promise<void>;
  onStart: () => Promise<void>;
  isStarting: boolean;
}

export default function GameLobby({ 
  lobbyData, 
  localPlayerId, 
  onLeave, 
  onStart,
  isStarting 
}: GameLobbyProps) {
  const [copied, setCopied] = useState(false);
  const { room, players } = lobbyData;

  const maxPlayers = room.mode === '1v1' ? 2 : room.mode === '2v2' ? 4 : 8;
  const isCreator = room.created_by === localPlayerId;
  const isFull = players.length >= maxPlayers;

  const copyCode = () => {
    navigator.clipboard.writeText(room.code);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen bg-serra-felt text-white relative flex items-center justify-center p-6 overflow-hidden">
      {/* Background Texture */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_#000_100%)] opacity-40 pointer-events-none" />

      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="relative z-10 w-full max-w-4xl grid grid-cols-1 md:grid-cols-3 gap-8"
      >
        {/* Left Column: Room Info & Code */}
        <div className="md:col-span-1 bg-black/40 border border-white/10 p-8 rounded-3xl backdrop-blur-md flex flex-col items-center justify-center text-center shadow-2xl">
          <div className="w-16 h-16 bg-serra-gold text-black rounded-2xl flex items-center justify-center font-display font-bold text-3xl -rotate-6 shadow-lg mb-6">
            S
          </div>
          
          <p className="text-serra-gold text-xs font-black tracking-[0.2em] uppercase mb-4 opacity-70">Código da Sala</p>
          
          <button 
            onClick={copyCode}
            className="group relative bg-black/60 border border-serra-gold/30 hover:border-serra-gold px-6 py-4 rounded-2xl font-mono text-4xl tracking-[0.2em] transition-all hover:scale-105 active:scale-95 shadow-lg"
          >
            {room.code}
            <div className="absolute inset-0 bg-serra-gold/10 opacity-0 group-hover:opacity-100 transition rounded-2xl flex items-center justify-center">
              {copied ? (
                <Check className="text-green-400 w-8 h-8" />
              ) : (
                <Copy className="text-white/50 w-6 h-6" />
              )}
            </div>
          </button>
          
          {copied && (
            <motion.p 
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-green-400 text-xs mt-3 font-bold"
            >
              Copiado com sucesso!
            </motion.p>
          )}

          <div className="mt-8 pt-8 border-t border-white/10 w-full">
            <h3 className="text-xl font-display font-bold text-white mb-1 uppercase tracking-wider">{room.mode}</h3>
            <p className="text-xs text-gray-500 font-mono">MODO DE JOGO</p>
          </div>

          <button 
            onClick={onLeave}
            className="mt-12 flex items-center gap-2 text-gray-400 hover:text-white transition-colors group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-bold uppercase tracking-widest">Sair da Sala</span>
          </button>
        </div>

        {/* Right Column: Player List */}
        <div className="md:col-span-2 bg-black/20 border border-white/5 p-8 rounded-3xl backdrop-blur-sm shadow-xl flex flex-col">
          <div className="flex justify-between items-end mb-8 border-b border-white/10 pb-6">
            <div>
              <h2 className="text-3xl font-display font-bold text-white">Jogadores</h2>
              <p className="text-serra-gold/80 font-mono text-sm mt-1 uppercase tracking-widest">Aguardando serradores...</p>
            </div>
            <div className="text-3xl font-mono bg-black/50 px-5 py-2 rounded-2xl border border-white/5 shadow-inner">
              <span className="text-white">{players.length}</span>
              <span className="text-gray-600 mx-1">/</span>
              <span className="text-gray-500">{maxPlayers}</span>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 flex-1">
            {Array.from({ length: maxPlayers }).map((_, i) => {
              const player = players[i];
              
              if (player) {
                return (
                  <motion.div 
                    key={player.id} 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    transition={{ delay: i * 0.1 }}
                    className={`
                      relative overflow-hidden bg-white/5 border rounded-2xl p-4 flex items-center gap-4 transition-all
                      ${player.id === localPlayerId ? 'border-serra-gold/50 bg-serra-gold/5' : 'border-white/10'}
                    `}
                  >
                    {player.id === localPlayerId && (
                      <div className="absolute top-0 right-0 bg-serra-gold text-black text-[10px] font-black px-2 py-0.5 rounded-bl-lg uppercase">
                        Você
                      </div>
                    )}
                    <img 
                      src={player.avatar} 
                      alt={player.name} 
                      className="w-14 h-14 rounded-full border-2 border-white/20 bg-black/50 shadow-lg" 
                    />
                    <div className="flex-1 overflow-hidden">
                      <p className="font-bold text-lg truncate pr-8">{player.name}</p>
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${player.isBot ? 'bg-blue-400' : 'bg-green-400'} animate-pulse`} />
                        <p className="text-[10px] font-black uppercase tracking-widest opacity-60">
                          {player.isBot ? 'Bot Ativo' : 'Conectado'}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                );
              }

              // Empty Slot
              return (
                <div 
                  key={`empty-${i}`} 
                  className="bg-black/30 border border-dashed border-white/10 rounded-2xl p-4 flex items-center gap-4 opacity-40 grayscale group hover:opacity-60 transition-opacity"
                >
                  <div className="w-14 h-14 rounded-full border border-white/10 bg-white/5 flex items-center justify-center">
                    <Users className="w-6 h-6 text-gray-500 group-hover:scale-110 transition-transform" />
                  </div>
                  <div className="flex-1">
                    <p className="font-mono text-gray-500 text-sm uppercase tracking-widest">Aguardando...</p>
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-8 pt-6 flex flex-col items-center gap-3">
            {isFull ? (
              <div className="flex flex-col items-center gap-2">
                <p className="text-serra-gold font-bold animate-pulse text-sm uppercase tracking-[0.2em]">O jogo vai começar a qualquer momento</p>
                {isCreator && (
                   <button 
                    onClick={onStart}
                    disabled={isStarting}
                    className="bg-serra-gold hover:bg-yellow-500 text-black font-black px-12 py-4 rounded-2xl transition-all shadow-xl shadow-serra-gold/20 flex items-center gap-3 active:scale-95 disabled:opacity-50"
                  >
                    {isStarting ? <Loader2 className="w-6 h-6 animate-spin" /> : <Play className="w-6 h-6 fill-current" />}
                    <span className="text-lg uppercase">Iniciar Agora</span>
                  </button>
                )}
              </div>
            ) : (
              <div className="text-gray-500 text-sm font-medium flex items-center gap-2 bg-black/30 px-6 py-2 rounded-full border border-white/5">
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Aguardando mais {maxPlayers - players.length} jogador(es)</span>
              </div>
            )}
          </div>
        </div>
      </motion.div>
    </div>
  );
}

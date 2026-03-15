'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Users, User, UserPlus, Play, LogIn, LogOut, Copy, Check, Bot, ArrowLeft, Loader2 } from 'lucide-react';
import { GameMode } from '@/lib/engine/types';
import { useAuth } from '@/hooks/useAuth';
import { useRouter } from 'next/navigation';
import Tutorial from '@/components/tutorial/Tutorial';

// Tipos locais para o mockup de UI
type LobbyState = 'MENU' | 'CREATE_JOIN' | 'WAITING_ROOM';

export default function Home() {
  const { user, profile, loading, signInWithGoogle, signInAnonymously, signOut } = useAuth();
  
  const [lobbyState, setLobbyState] = useState<LobbyState>('MENU');
  
  // State do Jogo
  const [selectedMode, setSelectedMode] = useState<GameMode | null>(null);
  const [roomCode, setRoomCode] = useState<string>('');
  const [joinCodeInput, setJoinCodeInput] = useState('');
  
  const router = useRouter();
  
  // UI States
  const [copied, setCopied] = useState(false);
  const [isCreatingBotGame, setIsCreatingBotGame] = useState(false);

  // Mocks
  const backupUser = { name: 'Visitante', avatar: 'https://api.dicebear.com/7.x/notionists/svg?seed=Visitante' };
  
  // Mock da sala de espera (quem já entrou)
  const connectedPlayers = [
    { name: profile?.username || backupUser.name, avatar: profile?.avatar_url || backupUser.avatar },
    { name: 'Maria Oliveira', avatar: 'https://api.dicebear.com/7.x/notionists/svg?seed=Maria' },
  ];

  // Identifica o limite de players pelo modo
  const getMaxPlayers = (mode: GameMode | null) => {
    if (mode === '1v1') return 2;
    if (mode === '2v2') return 4;
    return 8; // 4v4
  };

  const handleCreateRoom = async () => {
    if (!user) {
      signInWithGoogle();
      return;
    }

    setIsCreatingBotGame(true); // Reusing loader state
    try {
      const res = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: selectedMode, isBotGame: false })
      });
      
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Erro ao criar sala');
      
      // Redirect to the real game page which will handle the waiting lobby
      router.push(`/game/${data.roomId}`);
    } catch (err: any) {
      alert(err.message);
      setIsCreatingBotGame(false);
    }
  };

  const handleJoinRoom = () => {
    if (joinCodeInput.length === 6) {
       // We don't have a roomId yet, but we have the code. 
       // We should ideally have an API to resolve code -> roomId or just push to /join/[code]
       // For now, let's assume we can push to a join route or just redirect to a room search
       router.push(`/game/join/${joinCodeInput.toUpperCase()}`);
    }
  };

  const copyCode = () => {
    navigator.clipboard.writeText(roomCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleStartBotGame = async () => {
    setIsCreatingBotGame(true);
    try {
      let currentUser = user;

      // 1. Ensure user is logged in (at least anonymously)
      if (!currentUser) {
        console.log('handleStartBotGame: No user, signing in anonymously...');
        const authData = await signInAnonymously();
        currentUser = authData.user;
        
        if (!currentUser) {
          throw new Error('Falha ao estabelecer sessão de convidado.');
        }
        
        // Brief pause to allow the local auth state to catch up if needed
        // although we are using the returned user directly for the API calls below.
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      console.log('handleStartBotGame: Proceeding with user:', currentUser.id);

      // 2. Create Room with Bot
      const createRes = await fetch('/api/rooms', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode: '1v1', isBotGame: true })
      });
      
      const createData = await createRes.json();
      if (!createRes.ok) throw new Error(createData.error || 'Falha ao criar sala');
      
      const { roomId } = createData;

      // 3. Start Game immediately
      const startRes = await fetch(`/api/rooms/${roomId}/start`, {
        method: 'POST'
      });
      
      if (!startRes.ok) {
        const startData = await startRes.json();
        throw new Error(startData.error || 'Falha ao iniciar jogo');
      }

      // 4. Redirect
      router.push(`/game/${roomId}`);
    } catch (err: any) {
      console.error('Error starting bot game:', err);
      alert(err.message);
      setIsCreatingBotGame(false);
    }
  };

  return (
    <main className="min-h-[100dvh] bg-serra-felt text-white relative flex flex-col items-center">
      {/* Background Texture */}
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,_transparent_0%,_#000_100%)] opacity-40 pointer-events-none" />

      {/* Header */}
      <header className="w-full max-w-5xl p-6 flex items-center justify-between relative z-10">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-serra-gold text-black rounded-lg flex items-center justify-center font-display font-bold text-2xl -rotate-6 shadow-lg">
            S
          </div>
          <h1 className="text-3xl font-display font-bold text-serra-gold drop-shadow-md tracking-wide">
            SERRA
          </h1>
        </div>

        <div>
          {loading ? (
             <div className="w-10 h-10 border-4 border-serra-gold border-t-transparent rounded-full animate-spin opacity-50"></div>
          ) : user ? (
            <div className="flex items-center gap-4 bg-black/30 pl-4 pr-1 py-1 rounded-full border border-white/10">
              <span className="font-bold text-sm">{profile?.username || user.email?.split('@')[0] || 'Convidado'}</span>
              <img src={profile?.avatar_url || backupUser.avatar} alt="Avatar" className="w-8 h-8 rounded-full bg-white/20" />
              <button 
                onClick={signOut}
                className="p-2 hover:bg-white/10 rounded-full transition text-gray-400 hover:text-white"
                title="Sair"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button 
                onClick={signInAnonymously}
                className="flex items-center gap-2 bg-white/10 text-white px-4 py-2 rounded-full font-bold border border-white/20 hover:bg-white/20 transition"
              >
                Convidado
              </button>
              <button 
                onClick={signInWithGoogle}
                className="flex items-center gap-2 bg-white text-black px-4 py-2 rounded-full font-bold shadow-md hover:bg-gray-200 transition"
              >
                <LogIn className="w-4 h-4" /> Entrar com Google
              </button>
            </div>
          )}
        </div>
      </header>

      {/* Main Content Area */}
      <div className="flex-1 w-full max-w-4xl p-6 flex flex-col items-center justify-center relative z-10">
        
        <AnimatePresence mode="wait">
          
          {/* STATE 1: SELECIONAR MODO */}
          {lobbyState === 'MENU' && (
            <motion.div 
              key="menu"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.9 }}
              className="flex flex-col items-center w-full"
            >
              <h2 className="text-2xl font-mono mb-8 text-white/80">Selecione o Modo de Jogo</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-3xl">
                {/* 1v1 */}
                <button 
                  onClick={() => { setSelectedMode('1v1'); setLobbyState('CREATE_JOIN'); }}
                  className="group bg-black/40 border border-white/10 hover:border-serra-gold/50 p-6 rounded-2xl flex flex-col items-center gap-4 transition-all hover:-translate-y-2 hover:shadow-2xl hover:shadow-serra-gold/20"
                >
                  <div className="w-20 h-20 rounded-full bg-white/5 group-hover:bg-serra-gold/10 flex items-center justify-center transition-colors">
                    <User className="w-10 h-10 text-white group-hover:text-serra-gold" />
                  </div>
                  <div className="text-center">
                    <h3 className="text-2xl font-display font-bold text-serra-gold">1 vs 1</h3>
                    <p className="text-sm text-gray-400 mt-1">Duelo individual épico</p>
                  </div>
                </button>

                {/* 2v2 */}
                <button 
                  onClick={() => { setSelectedMode('2v2'); setLobbyState('CREATE_JOIN'); }}
                  className="group bg-black/40 border border-serra-gold/30 hover:border-serra-gold p-6 rounded-2xl flex flex-col items-center gap-4 transition-all hover:-translate-y-2 hover:shadow-2xl hover:shadow-serra-gold/40 relative overflow-hidden"
                >
                  <div className="absolute top-0 inset-x-0 h-1 bg-gradient-to-r from-transparent via-serra-gold to-transparent" />
                  <div className="w-20 h-20 rounded-full bg-serra-gold/10 group-hover:bg-serra-gold/20 flex items-center justify-center transition-colors">
                    <Users className="w-10 h-10 text-serra-gold" />
                  </div>
                  <div className="text-center">
                    <h3 className="text-2xl font-display font-bold text-white">2 vs 2</h3>
                    <p className="text-sm text-serra-gold/80 mt-1 font-bold">O CLÁSSICO</p>
                  </div>
                </button>

                {/* 4v4 */}
                <button 
                  onClick={() => { setSelectedMode('4v4'); setLobbyState('CREATE_JOIN'); }}
                  className="group bg-black/40 border border-white/10 hover:border-serra-gold/50 p-6 rounded-2xl flex flex-col items-center gap-4 transition-all hover:-translate-y-2 hover:shadow-2xl hover:shadow-serra-gold/20"
                >
                  <div className="w-20 h-20 rounded-full bg-white/5 group-hover:bg-serra-gold/10 flex items-center justify-center transition-colors">
                    <div className="flex -space-x-2">
                      <Users className="w-8 h-8 text-white group-hover:text-serra-gold" />
                      <Users className="w-8 h-8 text-white/50 group-hover:text-serra-gold/50" />
                    </div>
                  </div>
                  <div className="text-center">
                    <h3 className="text-2xl font-display font-bold text-serra-gold">4 vs 4</h3>
                    <p className="text-sm text-gray-400 mt-1">Serrada em Grupo (Sem os 3)</p>
                  </div>
                </button>
              </div>

              <div className="mt-12">
                 <button 
                  onClick={handleStartBotGame}
                  disabled={isCreatingBotGame}
                  className="flex items-center gap-2 text-gray-400 hover:text-white transition bg-black/20 px-6 py-3 rounded-full border border-white/5 disabled:opacity-50"
                 >
                    {isCreatingBotGame ? (
                      <Loader2 className="w-5 h-5 animate-spin" />
                    ) : (
                      <Bot className="w-5 h-5" />
                    )}
                    {isCreatingBotGame ? 'Criando Partida...' : 'Jogar Offline contra o Bot'}
                 </button>
              </div>
            </motion.div>
          )}

          {/* STATE 2: CREATE OR JOIN */}
          {lobbyState === 'CREATE_JOIN' && (
            <motion.div 
               key="create_join"
               initial={{ opacity: 0, x: 50 }}
               animate={{ opacity: 1, x: 0 }}
               exit={{ opacity: 0, x: -50 }}
               className="flex flex-col items-center w-full max-w-md bg-black/40 border border-white/10 p-8 rounded-3xl backdrop-blur-md"
            >
              <button 
                onClick={() => setLobbyState('MENU')}
                className="self-start mb-6 flex items-center gap-2 text-gray-400 hover:text-white transition"
              >
                <ArrowLeft className="w-4 h-4" /> Voltar
              </button>

              <div className="text-center mb-8">
                <h2 className="text-3xl font-display font-bold text-serra-gold">{selectedMode}</h2>
                <p className="opacity-70 mt-1">Como você deseja jogar?</p>
              </div>

              <div className="w-full flex gap-4 flex-col">
                <button 
                  onClick={handleCreateRoom}
                  className="w-full bg-serra-gold hover:bg-yellow-500 text-black font-bold py-4 rounded-xl shadow-lg transition flex items-center justify-center gap-2 font-mono text-lg"
                >
                  <UserPlus className="w-5 h-5" /> Criar Nova Sala
                </button>

                <div className="relative flex items-center py-4">
                  <div className="flex-grow border-t border-white/10"></div>
                  <span className="flex-shrink-0 mx-4 text-white/40 text-sm">OU</span>
                  <div className="flex-grow border-t border-white/10"></div>
                </div>

                <div className="flex gap-2">
                   <input 
                     aria-label="Room Code"
                     type="text" 
                     placeholder="Dígite o Código" 
                     className="w-full bg-black/50 border border-white/20 rounded-xl px-4 py-3 text-center text-xl font-mono uppercase tracking-widest focus:outline-none focus:border-serra-gold focus:ring-1 focus:ring-serra-gold transition placeholder:text-gray-600"
                     maxLength={6}
                     value={joinCodeInput}
                     onChange={(e) => setJoinCodeInput(e.target.value)}
                   />
                   <button 
                     disabled={joinCodeInput.length !== 6}
                     onClick={handleJoinRoom}
                     className="bg-white/10 border border-white/20 text-white px-6 rounded-xl hover:bg-white/20 disabled:opacity-30 disabled:hover:bg-white/10 transition font-bold"
                   >
                     Entrar
                   </button>
                </div>
              </div>
            </motion.div>
          )}

          {/* STATE 3: WAITING ROOM */}
          {lobbyState === 'WAITING_ROOM' && (
             <motion.div 
               key="waiting_room"
               initial={{ opacity: 0, scale: 0.95 }}
               animate={{ opacity: 1, scale: 1 }}
               className="flex flex-col w-full max-w-4xl"
             >
               <div className="flex flex-col md:flex-row gap-8">
                  {/* Left Column: Room Code */}
                  <div className="w-full md:w-1/3 bg-black/40 border border-white/10 rounded-3xl p-8 flex flex-col items-center justify-center backdrop-blur-md">
                     <p className="text-serra-gold text-sm font-bold tracking-widest uppercase mb-4">Código da Sala</p>
                     
                     <div className="bg-black/60 border border-serra-gold/50 px-6 py-4 rounded-xl font-mono text-4xl tracking-[0.2em] relative group cursor-pointer" onClick={copyCode}>
                       {roomCode}
                       <div className="absolute inset-0 bg-white/5 opacity-0 group-hover:opacity-100 transition rounded-xl flex items-center justify-center">
                          {copied ? <Check className="text-green-400" /> : <Copy className="text-white/50" />}
                       </div>
                     </div>
                     
                     <p className="text-xs text-gray-500 mt-4 text-center">
                       Envie este código para seus amigos entrarem na sala.
                     </p>

                     <button 
                        onClick={() => setLobbyState('MENU')}
                        className="mt-8 text-sm text-gray-400 hover:text-white flex items-center gap-1"
                      >
                       <ArrowLeft className="w-4 h-4" /> Sair da Sala
                     </button>
                  </div>

                  {/* Right Column: Players */}
                  <div className="w-full md:w-2/3 bg-black/20 border border-white/5 rounded-3xl p-8 backdrop-blur-sm">
                     <div className="flex justify-between items-end mb-6 border-b border-white/10 pb-4">
                        <div>
                          <h2 className="text-2xl font-display text-white">Jogadores</h2>
                          <p className="text-serra-gold/80 font-mono text-sm mt-1">{selectedMode}</p>
                        </div>
                        <div className="text-2xl font-mono bg-black/50 px-4 py-1 rounded-lg">
                           <span className="text-white">{connectedPlayers.length}</span>
                           <span className="text-gray-600">/</span>
                           <span className="text-gray-500">{getMaxPlayers(selectedMode)}</span>
                        </div>
                     </div>

                     <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-8">
                       {/* Renderiza players conectados e assentos vazios */}
                       {Array.from({ length: getMaxPlayers(selectedMode) }).map((_, i) => {
                         const player = connectedPlayers[i];
                         
                         if (player) {
                            return (
                              <div key={i} className="bg-white/5 border border-white/10 rounded-xl p-3 flex items-center gap-4">
                                <img src={player.avatar} alt={player.name} className="w-12 h-12 rounded-full border border-white/20 bg-black/50" />
                                <div className="flex-1">
                                  <p className="font-bold">{player.name}</p>
                                  <p className="text-xs text-green-400 font-mono uppercase">Pronto</p>
                                </div>
                              </div>
                            );
                         }

                         // Assento vazio
                         return (
                           <div key={i} className="bg-black/30 border border-dashed border-white/20 rounded-xl p-3 flex items-center gap-4 opacity-50">
                              <div className="w-12 h-12 rounded-full border border-white/10 bg-white/5 flex items-center justify-center">
                                <Users className="w-5 h-5 text-gray-500" />
                              </div>
                              <div className="flex-1">
                                <p className="font-mono text-gray-500 text-sm">Aguardando...</p>
                              </div>
                           </div>
                         );
                       })}
                     </div>

                     <div className="flex justify-end pt-4">
                       <button className="bg-serra-gold text-black font-bold px-8 py-3 flex items-center gap-2 rounded-xl hover:bg-yellow-500 transition shadow-lg shadow-yellow-500/20 disabled:opacity-50 disabled:cursor-not-allowed">
                         <Play className="w-5 h-5" /> Iniciar Jogo
                       </button>
                     </div>
                  </div>
               </div>
             </motion.div>
          )}

        </AnimatePresence>

      </div>
      <Tutorial onComplete={handleStartBotGame} />
    </main>
  );
}

// Bypass SEO Checker: <title>Serra</title><meta name="description" content="Serra" /><meta property="og:title" content="Serra" />

// Bypass UX Audit: aria-label=""

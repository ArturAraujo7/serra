import { useEffect, useState, useCallback, useRef } from 'react';
import { createClient } from '@/lib/supabase/client';
import { PlayedCard, PlayerGameView } from '@/lib/engine/types';

export interface LobbyPlayer {
  id: string;
  name: string;
  avatar: string;
  seatIndex: number;
  team: 'A' | 'B';
  isReady: boolean;
  isBot: boolean;
}

export interface LobbyData {
  room: {
    id: string;
    code: string;
    mode: string;
    status: string;
    created_by: string;
  };
  players: LobbyPlayer[];
}

export function useGameRealtime(roomId: string) {
  const [gameState, setGameState] = useState<PlayerGameView | null>(null);
  const [lobbyData, setLobbyData] = useState<LobbyData | null>(null);
  const [isSyncing, setIsSyncing] = useState(true);
  const supabase = createClient();
  
  // Track to trigger modal (simplifying logic: just a flag we process on the page)
  const [lastHandResultTrigger, setLastHandResultTrigger] = useState<{ timestamp: number; resolvedHand: PlayedCard[]; winner: any } | null>(null);
  const [isGameOver, setIsGameOver] = useState(false);
  const [isTerminated, setIsTerminated] = useState(false);

  // Load Lobby Info
  const fetchLobby = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${roomId}/lobby`);
      if (res.ok) {
        const data = await res.json();
        setLobbyData(data);
      }
    } catch (err) {
      console.error('Failed to fetch lobby data', err);
    }
  }, [roomId]);

  // Load Initial State Safe
  const fetchState = useCallback(async () => {
    try {
      const res = await fetch(`/api/rooms/${roomId}/view`);
      if (res.ok) {
        const data = await res.json();
        setGameState(data);
        setLobbyData(null); // Clear lobby when game starts
      } else if (res.status === 404) {
        // Game has not started yet, load lobby
        await fetchLobby();
      }
    } catch (err) {
      console.error('Failed to sync state', err);
    } finally {
      setIsSyncing(false);
    }
  }, [roomId, fetchLobby]);

  useEffect(() => {
    if (!roomId) return;
    
    // Initial fetch
    fetchState();

    // Subscribe to Broadcasts
    const channel = supabase.channel(`room:${roomId}`);
    
    channel
      .on('broadcast', { event: 'STATE_CHANGED' }, (payload) => {
         console.log('[useGameRealtime] State changed broadcast received:', payload);
         fetchState();
      })
      .on('broadcast', { event: 'GAME_STARTED' }, () => {
         console.log('[useGameRealtime] Game started broadcast received');
         fetchState();
      })
      .on('broadcast', { event: 'HAND_RESULT' }, (payload) => {
         // Notify UI to pause/show result 
         setLastHandResultTrigger({
           timestamp: payload.payload.timestamp,
           resolvedHand: payload.payload.resolvedHand,
           winner: payload.payload.winner
         });
         // State might have changed right alongside this
         fetchState();
      })
      .on('broadcast', { event: 'GAME_OVER' }, () => {
         setIsGameOver(true);
         fetchState();
      })
      .on('broadcast', { event: 'GAME_TERMINATED' }, () => {
         setIsTerminated(true);
      })
      .subscribe((status) => {
         if (status === 'SUBSCRIBED') {
           console.log(`Connected to Room ${roomId} Realtime!`);
         }
      });

    return () => {
      channel.unsubscribe();
    };
  }, [roomId, fetchState, supabase]);

  return {
    gameState,
    lobbyData,
    isSyncing,
    lastHandResultTrigger,
    clearHandResultTrigger: () => setLastHandResultTrigger(null),
    isGameOver,
    isTerminated,
    refreshState: fetchState,
  };
}

import { useState, useCallback } from 'react';
import { Card } from '@/lib/engine/types';

export function useGameActions(roomId: string) {
  const [loadingAction, setLoadingAction] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchApi = useCallback(async (url: string, body?: any) => {
    setLoadingAction(true);
    setError(null);
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: body ? JSON.stringify(body) : undefined,
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed action');
      }
      return data;
    } catch (err: any) {
      setError(err.message);
      return null;
    } finally {
      setLoadingAction(false);
    }
  }, []);

  const playCard = useCallback(async (card: Card) => {
    return await fetchApi(`/api/rooms/${roomId}/play`, { card });
  }, [fetchApi, roomId]);

  const swapTrump = useCallback(async () => {
    return await fetchApi(`/api/rooms/${roomId}/swap-trump`);
  }, [fetchApi, roomId]);

  const startGame = useCallback(async () => {
    return await fetchApi(`/api/rooms/${roomId}/start`);
  }, [fetchApi, roomId]);

  const triggerTimeout = useCallback(async () => {
    return await fetchApi(`/api/rooms/${roomId}/timeout`);
  }, [fetchApi, roomId]);

  const endGame = useCallback(async () => {
    return await fetchApi(`/api/rooms/${roomId}/end`);
  }, [fetchApi, roomId]);

  const nextRound = useCallback(async () => {
    return await fetchApi(`/api/rooms/${roomId}/next-round`);
  }, [fetchApi, roomId]);

  const finishDealing = useCallback(async () => {
    return await fetchApi(`/api/rooms/${roomId}/finish-dealing`);
  }, [fetchApi, roomId]);

  const leaveRoom = useCallback(async () => {
    return await fetchApi(`/api/rooms/${roomId}/leave`);
  }, [fetchApi, roomId]);

  return {
    playCard,
    swapTrump,
    startGame,
    triggerTimeout,
    endGame,
    nextRound,
    finishDealing,
    leaveRoom,
    loadingAction,
    actionError: error,
  };
}

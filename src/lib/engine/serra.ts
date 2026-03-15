import { Player, SerraState } from './types';

/**
 * Inicializa o estado do Serra definindo o jogador atual (normalmente à direita de quem embaralhou/traçou).
 */
export function initSerra(players: Player[], dealerIndex: number): SerraState {
  if (players.length < 2) {
    throw new Error('Número insuficiente de jogadores para iniciar o Serra');
  }

  // Ordenar jogadores do menor seatIndex pro maior (sentido horário)
  const sortedPlayers = [...players].sort((a, b) => a.seatIndex - b.seatIndex);
  
  const dealerPos = sortedPlayers.findIndex(p => p.seatIndex === dealerIndex);
  if (dealerPos === -1) {
    throw new Error('Dealer não encontrado na mesa');
  }

  // O jogador à direita do dealer (índice + 1 no sentido horário)
  const nextPlayerIndex = (dealerPos + 1) % sortedPlayers.length;
  const serraPlayer = sortedPlayers[nextPlayerIndex];

  return {
    playerInSerra: serraPlayer,
    rodadasAttempted: 0,
    rodadasWon: 0,
    isSerraded: false,
    isSerraEscaped: false,
  };
}

/**
 * Atualiza o status do Serra baseado no ganhador da RODADA.
 */
export function updateSerraAfterRodada(
  serraState: SerraState,
  rodadaWinnerTeam: string,
  players: Player[]
): SerraState {
  if (!serraState.playerInSerra || serraState.isSerraded || serraState.isSerraEscaped) {
    return serraState;
  }

  const newState = { ...serraState };
  const serraPlayer = serraState.playerInSerra;

  // 1. O Jogador no Serra (ou sua equipe) ganhou a Rodada? Se sim, ele escapa.
  if (rodadaWinnerTeam === serraPlayer.team) {
    newState.isSerraEscaped = true;
    newState.rodadasWon += 1;
    return newState;
  }

  // 2. Se não ganhou, ele consumiu uma tentativa (rodada)
  newState.rodadasAttempted += 1;

  // 3. Se atingiu 3 tentativas e não escapou: Foi Serrado!
  if (newState.rodadasAttempted >= 3 && !newState.isSerraEscaped) {
    newState.isSerraded = true;
  }

  return newState;
}

/**
 * Retorna o próximo jogador da mesma equipe para assumir o Serra.
 * Muito útil para os modos 2v2 e 4v4. Retorna null no 1v1 ou no Game Over.
 */
export function getNextSerraPlayer(
  serradedPlayer: Player,
  players: Player[]
): Player | null {
  const teamMates = players.filter(
    p => p.team === serradedPlayer.team && p.id !== serradedPlayer.id
  );

  if (teamMates.length === 0) {
    return null; // Caso 1v1 ou o último da equipe caiu
  }

  // Tem que passar pro próximo sentadinho à direita dele (mesma equipe)
  const sortedPlayers = [...players].sort((a, b) => a.seatIndex - b.seatIndex);
  const currentIndex = sortedPlayers.findIndex(p => p.id === serradedPlayer.id);

  // Procurar no sentido horário o primeiro aliado
  for (let i = 1; i < sortedPlayers.length; i++) {
    const checkIndex = (currentIndex + i) % sortedPlayers.length;
    const candidate = sortedPlayers[checkIndex];
    if (candidate.team === serradedPlayer.team) {
      return candidate;
    }
  }

  return null;
}

/**
 * Verifica se o estado do Serra na rodada atual já foi resolvido.
 */
export function isSerraResolved(serraState: SerraState): boolean {
  if (!serraState.playerInSerra) return true; // Não tem rodada Serra

  return serraState.isSerraded || serraState.isSerraEscaped === true;
}

import { isValidPlay, getValidCards, isTrumpCard } from './rules';
import { Card, Suit } from './types';

describe('Regra A Trunfada', () => {
  const trumpSuit: Suit = 'OUROS';
  
  // Cartas de teste
  const leadTrump: Card = { id: 't1', rank: 'K', suit: 'OUROS' }; // Trunfo regular
  const leadManilha: Card = { id: 'm1', rank: 'Q', suit: 'ESPADAS' }; // Manilha global
  const nonTrump: Card = { id: 'n1', rank: 'K', suit: 'COPAS' }; // Carta comum
  
  const handWithTrump: Card[] = [
    { id: 'h1', rank: '3', suit: 'OUROS' }, // Trunfo
    { id: 'h2', rank: 'J', suit: 'PAUS' }   // Não trunfo
  ];

  const handWithoutTrump: Card[] = [
    { id: 'h3', rank: 'J', suit: 'PAUS' },
    { id: 'h4', rank: '6', suit: 'COPAS' }
  ];

  test('Deve obrigar o jogador a trunfar se puxarem trunfo e o deck estiver vazio', () => {
    // 1. Caso com trunfo na mão
    const validWithTrump = isValidPlay(handWithTrump[0], handWithTrump, leadTrump, trumpSuit, true);
    const invalidNonTrump = isValidPlay(handWithTrump[1], handWithTrump, leadTrump, trumpSuit, true);
    
    expect(validWithTrump).toBe(true);
    expect(invalidNonTrump).toBe(false);

    // 2. Caso com manilha global puxada
    const invalidWithManilha = isValidPlay(handWithTrump[1], handWithTrump, leadManilha, trumpSuit, true);
    expect(invalidWithManilha).toBe(false);
  });

  test('Deve permitir qualquer carta se o jogador não tiver trunfo, mesmo na trunfada', () => {
    const validAny = isValidPlay(handWithoutTrump[0], handWithoutTrump, leadTrump, trumpSuit, true);
    expect(validAny).toBe(true);
  });

  test('Não deve obrigar a trunfar se o deck NÃO estiver vazio', () => {
    const validNonTrump = isValidPlay(handWithTrump[1], handWithTrump, leadTrump, trumpSuit, false);
    expect(validNonTrump).toBe(true);
  });

  test('Não deve obrigar a trunfar se a carta puxada NÃO for trunfo', () => {
    const validNonTrump = isValidPlay(handWithTrump[1], handWithTrump, nonTrump, trumpSuit, true);
    expect(validNonTrump).toBe(true);
  });

  test('getValidCards deve retornar apenas trunfos na situação de trunfada', () => {
    const validCards = getValidCards(handWithTrump, leadTrump, trumpSuit, true);
    expect(validCards).toHaveLength(1);
    expect(validCards[0].id).toBe('h1');

    const allCards = getValidCards(handWithoutTrump, leadTrump, trumpSuit, true);
    expect(allCards).toHaveLength(2);
  });
});

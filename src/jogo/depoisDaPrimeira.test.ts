import { describe, expect, it } from 'vitest';
import { LANCES } from '../dados/lances';
import { TIMES } from '../dados/times';
import { ehPrimeiraPartida, lanceDepoisDaPrimeira } from './depoisDaPrimeira';

const l = (id: string, clube: string, tipo: 'falta' | 'finalizacao', faixaUnificada: 'dificil' | 'craque') => ({ id, clube, tipo, faixaUnificada });

describe('depois da 1ª partida: um lance rápido do time', () => {
  it('só na 1ª partida do aparelho e fora de desafio recebido', () => {
    expect(ehPrimeiraPartida({}, false)).toBe(true);
    expect(ehPrimeiraPartida({}, true)).toBe(false);
    expect(ehPrimeiraPartida({ resultados: 1 }, false)).toBe(false);
  });

  it('quem já jogava antes da contagem não é da 1ª partida', () => {
    expect(ehPrimeiraPartida({ cidadeConvite: '2026-12-01' }, false)).toBe(false);
  });

  it('escolhe o lance mais fácil do time, o cara a cara antes da falta', () => {
    const catalogo = [l('a', 'vasco', 'falta', 'craque'), l('b', 'vasco', 'finalizacao', 'craque'), l('c', 'vasco', 'finalizacao', 'dificil'), l('d', 'remo', 'finalizacao', 'dificil')];
    expect(lanceDepoisDaPrimeira(catalogo, 'vasco')?.id).toBe('c');
    expect(lanceDepoisDaPrimeira(catalogo.slice(0, 2), 'vasco')?.id).toBe('b');
  });

  it('empate: vale a ordem do catálogo', () => {
    const catalogo = [l('a', 'vasco', 'finalizacao', 'dificil'), l('b', 'vasco', 'finalizacao', 'dificil')];
    expect(lanceDepoisDaPrimeira(catalogo, 'vasco')?.id).toBe('a');
  });

  it('time sem lance vai à Seleção, nunca ao lance de outro clube', () => {
    const catalogo = [l('a', 'vasco', 'finalizacao', 'dificil'), l('s', 'selecao', 'falta', 'craque')];
    expect(lanceDepoisDaPrimeira(catalogo, 'fortaleza')?.id).toBe('s');
    expect(lanceDepoisDaPrimeira(catalogo, undefined)?.id).toBe('s');
  });

  it('com o catálogo de verdade, todo time tem um lance, do próprio time ou da Seleção', () => {
    for (const t of TIMES) expect([t.id, 'selecao']).toContain(lanceDepoisDaPrimeira(LANCES, t.id)?.clube);
  });
});

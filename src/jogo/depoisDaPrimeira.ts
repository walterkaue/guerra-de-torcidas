// Depois da 1ª partida do aparelho: o botão amarelo do resultado chama um lance rápido do time (uns 16 s) em vez de outra
// disputa inteira, e uma linha lembra do Time do Dia de amanhã. Uma vez só; da 2ª em diante vale o de sempre. Puro.

import { resultadosVistos, type EstadoDoCurtiu } from './curtiu';
import { ID_SELECAO } from './disputas';

/** Rótulo do botão amarelo e a linha do rodapé no resultado da 1ª partida. */
export const BOTAO_DEPOIS_DA_PRIMEIRA = 'Próximo lance';
export const LINHA_DE_AMANHA = 'Amanhã tem Time do Dia novo. Volta aí!';

/**
 * É a 1ª partida deste aparelho? Perguntar antes de `ligarResultado`, que conta o resultado. Quem recebeu um desafio
 * fica com o de sempre: ali o botão é a revanche.
 */
export const ehPrimeiraPartida = (e: EstadoDoCurtiu, desafioRecebido: boolean): boolean => !desafioRecebido && resultadosVistos(e) === 0;

interface LanceDoCatalogo {
  id: string;
  clube: string;
  tipo: 'falta' | 'finalizacao';
  faixaUnificada?: string;
}

/** Do mais fácil ao mais difícil; na mesma faixa, o cara a cara antes da falta. */
const peso = (l: LanceDoCatalogo): number => (l.faixaUnificada === 'craque' ? 2 : 0) + (l.tipo === 'falta' ? 1 : 0);

/** O lance mais fácil do time; sem lance do time (ou em "Outro time"), o da Seleção. Empate: a ordem do catálogo. */
export function lanceDepoisDaPrimeira<L extends LanceDoCatalogo>(catalogo: readonly L[], timeId: string | undefined): L | undefined {
  const maisFacil = (clube: string | undefined) => catalogo.filter((l) => l.clube === clube).sort((a, b) => peso(a) - peso(b))[0];
  return maisFacil(timeId) ?? maisFacil(ID_SELECAO);
}

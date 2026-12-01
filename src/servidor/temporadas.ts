// A leitura das temporadas recentes, uma só para o app inteiro: o bloco das divisões, a placa de fim do mês e o selo
// da pré-temporada (jogo/preTemporada.ts) usam a mesma, em cache por 10 minutos.

import { anotarTemporadas } from '../jogo/preTemporada';
import type { Temporada } from '../jogo/temporada';

type Servidor = Pick<typeof import('./api'), 'temporadasRecentes' | 'classificacaoDoMes' | 'semanasFechadasDoMes'>;

// Em desenvolvimento, ?temporadaFalsa=... troca o servidor por um de mentira (src/dev/temporadaFalsa.ts).
const FALSA = import.meta.env.DEV && new URLSearchParams(location.search).has('temporadaFalsa');
export const servidorDaTemporada = async (): Promise<Servidor> => (FALSA ? import('../dev/temporadaFalsa') : import('./api'));
export const temporadaFalsaLigada = (): boolean => FALSA;

/**
 * Quanto tempo uma leitura vale. O app pode ficar aberto dias (PWA, aba restaurada): a semana trava na segunda 12h e o
 * mês fecha às 12h01, e a Home que volta depois disso tem de ler de novo (revisão de 07/11/2026).
 */
export const VALIDADE_DA_LEITURA_MS = 10 * 60_000;

let leitura: { em: number; p: Promise<Temporada[]> } | null = null;

/** As temporadas recentes, lidas uma vez a cada 10 min; cada resposta atualiza o estado da pré-temporada. */
export function lerTemporadas(): Promise<Temporada[]> {
  if (!leitura || Date.now() - leitura.em > VALIDADE_DA_LEITURA_MS) {
    const p = servidorDaTemporada()
      .then((s) => s.temporadasRecentes())
      .then((t) => {
        anotarTemporadas(t);
        return t;
      });
    leitura = { em: Date.now(), p };
    p.catch(() => {
      if (leitura?.p === p) leitura = null; // sem internet: a próxima Home tenta de novo
    });
  }
  return leitura.p;
}

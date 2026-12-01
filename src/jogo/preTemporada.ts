// Estado único "em pré-temporada" (docs/jogos/rankings.md, "Pré-temporada"): vem do banco, pela mesma leitura das
// temporadas recentes que a Home já faz (servidor/temporadas.ts), e fica em memória. Selo, aviso e cards leem daqui.
// Sem a resposta do banco (offline ou ainda carregando), não há selo nem aviso: o jogo nunca diz que zera sem saber.

import { AVISO_PRE_TEMPORADA } from './posicao';

/** `null`: o banco ainda não respondeu nesta abertura do app. */
let estado: boolean | null = null;

/** Pré-temporada quando a temporada mais recente (maior `mes`) tem `pre_temporada`; sem temporada, não. */
export function maisRecenteEmPre(temporadas: readonly { mes: string; pre_temporada: boolean }[]): boolean {
  if (temporadas.length === 0) return false;
  return temporadas.reduce((a, b) => (b.mes > a.mes ? b : a)).pre_temporada;
}

/** Guarda a resposta do banco. */
export function anotarTemporadas(temporadas: readonly { mes: string; pre_temporada: boolean }[]): void {
  estado = maisRecenteEmPre(temporadas);
}

/** Já sabe (o banco respondeu)? */
export const preTemporadaConhecida = (): boolean => estado !== null;

/** Em pré-temporada, com certeza (o banco respondeu e disse que sim). */
export const emPreTemporada = (): boolean => estado === true;

/** O aviso dos cards e do selo, ou nulo fora da pré-temporada. */
export const avisoPreTemporada = (): string | null => (estado === true ? AVISO_PRE_TEMPORADA : null);

/** Só para testes e telas de desenvolvimento. */
export function definirPreTemporada(valor: boolean | null): void {
  estado = valor;
}

// Textos que acompanham o link no WhatsApp (glossário de 08/11/2026: "desafio").
// Texto fixo, sem sorteio do narrador. Sem link de desafio (a partida já era um desafio), vira "Vem pro jogo".
// No máximo 2 linhas antes da linha do link.

import { notaNoConvite } from './suaNota';

const quanto = (pontos: number, paraTime: string | null) =>
  paraTime ? `${pontos} ${paraTime}` : `${pontos} ${pontos === 1 ? 'ponto' : 'pontos'}`;

/** "Te desafio nos pênaltis: fiz 47 pro Flamengo, nota 6,5. Faz mais?" (a nota só quando a partida valeu). */
export function conviteX1Penaltis(pontos: number, paraTime: string | null, comX1: boolean, nota?: number | null): string {
  return comX1
    ? `Te desafio nos pênaltis: fiz ${quanto(pontos, paraTime)}${notaNoConvite(nota)}. Faz mais?`
    : `Fiz ${quanto(pontos, paraTime)} nos Pênaltis${notaNoConvite(nota)}. Vem pro jogo:`;
}

/** "Te desafio na Prova de Boleiro: fiz 58 pontos. Faz mais?" */
export function conviteX1Prova(pontos: number, comX1: boolean): string {
  return comX1
    ? `Te desafio na Prova de Boleiro: fiz ${pontos} ${pontos === 1 ? 'ponto' : 'pontos'}. Faz mais?`
    : 'Vem pro jogo:';
}

/** "Time do Dia na rede em 4 chutes. Faz melhor?" */
export function conviteDia(tentativas: number, acertou: boolean): string {
  if (!acertou) return 'Não achei o Time do Dia hoje. E você?';
  return `Time do Dia na rede em ${tentativas} ${tentativas === 1 ? 'chute' : 'chutes'}. Faz melhor?`;
}

// Texto completo de cada convite, como vai ao WhatsApp. O link fica na última linha (ou no fim dela).

/** Pênaltis: convite e link numa linha só; com a nota, a zoeira dela vai na linha de baixo e o link fecha. */
export const textoSharePenaltis = (convite: string, link: string, zoeira?: string | null): string =>
  zoeira ? [convite, zoeira, link].join('\n') : `${convite} ${link}`;

/** Prova: com desafio, convite, escada e link; sem, a linha do card, a escada e convite com link. */
export function textoShareProva(o: { codigo: boolean; convite: string; linha: string; escada: string; link: string }): string {
  return o.codigo ? [o.convite, o.escada, o.link].join('\n') : [o.linha, o.escada, `${o.convite} ${o.link}`].join('\n');
}

/** Time do Dia: linha do card, grade de emoji e convite com link. */
export const textoShareDia = (linha: string, grade: string, convite: string, link: string): string => [linha, grade, `${convite} ${link}`].join('\n');

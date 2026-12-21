// "Curtiu o jogo?": a partir do resultado da 2ª partida, uma vez por aparelho, no lugar dos convites (um por vez, nunca
// na primeira dobra). Um toque responde, pelo mesmo envio do "Achei um erro". Puro: sem DOM e sem servidor.

import type { JogoFunil, TipoX1 } from './funil';

/** O que o aparelho guarda em gdt:prefs para isto. */
export interface EstadoDoCurtiu {
  /** Quantos resultados de partida este aparelho já mostrou (até 99). */
  resultados?: number;
  /** A pergunta já apareceu na tela ou já foi respondida. */
  curtiuVisto?: boolean;
  /** Dia do convite da cidade, que sai no resultado da 1ª partida (telas/conviteCidade.ts). */
  cidadeConvite?: string;
}

const TETO = 99;

/** Resultados já vistos. Quem jogava antes desta contagem, e por isso já viu o convite da cidade, conta como 1. */
export const resultadosVistos = (e: EstadoDoCurtiu): number => e.resultados ?? (e.cidadeConvite ? 1 : 0);

/** O número novo, com este resultado. */
export const contarResultado = (e: EstadoDoCurtiu): number => Math.min(TETO, resultadosVistos(e) + 1);

/** Pergunta neste resultado? `cidadePendente`: o convite da cidade ainda vai aparecer, e é um convite por vez. */
export const perguntaCurtiu = (e: EstadoDoCurtiu, cidadePendente: boolean): boolean =>
  !e.curtiuVisto && !cidadePendente && resultadosVistos(e) >= 2;

export interface RespostaCurtiu {
  id: 'curti' | 'faltou' | 'problema';
  rotulo: string;
  /** Tipo da mensagem na tabela `feedbacks`. */
  tipo: 'bug' | 'ideia' | 'outro';
  /** O que vai escrito na mensagem do toque. */
  texto: string;
  /** Depois do toque, abre o "Achei um erro" para quem quiser contar mais. */
  abreTexto: boolean;
  /** Depois do toque, mostra no mesmo lugar os motivos de um toque (MOTIVOS_PROBLEMA). */
  mostraMotivos?: boolean;
}

export const RESPOSTAS_CURTIU: readonly RespostaCurtiu[] = [
  { id: 'curti', rotulo: 'Curti', tipo: 'outro', texto: 'Curtiu o jogo? Curti.', abreTexto: false },
  { id: 'faltou', rotulo: 'Faltou algo', tipo: 'ideia', texto: 'Curtiu o jogo? Faltou algo.', abreTexto: true },
  { id: 'problema', rotulo: 'Deu problema', tipo: 'bug', texto: 'Curtiu o jogo? Deu problema.', abreTexto: false, mostraMotivos: true },
];

export interface MotivoProblema {
  id: 'travou' | 'pontos' | 'errado' | 'outra';
  rotulo: string;
  /** Texto fixo da mensagem (tipo bug). "Outra coisa" não manda nada: abre o campo de texto. */
  texto?: string;
  abreTexto: boolean;
}

/**
 * Depois do toque em "Deu problema" (que já mandou o aviso curto), um toque diz o que foi. Escrever nunca é
 * obrigatório: só "Outra coisa" abre o campo de texto.
 */
export const MOTIVOS_PROBLEMA: readonly MotivoProblema[] = [
  { id: 'travou', rotulo: 'Travou ou ficou em branco', texto: 'Curtiu o jogo? Deu problema: travou ou ficou em branco.', abreTexto: false },
  { id: 'pontos', rotulo: 'Não contou os pontos', texto: 'Curtiu o jogo? Deu problema: não contou os pontos.', abreTexto: false },
  { id: 'errado', rotulo: 'Pergunta ou placar errado', texto: 'Curtiu o jogo? Deu problema: pergunta ou placar errado.', abreTexto: false },
  { id: 'outra', rotulo: 'Outra coisa', abreTexto: true },
];

const NOME_DO_JOGO: Record<JogoFunil, string> = {
  penaltis: 'Pênaltis',
  lances: 'Lances',
  prova: 'Prova',
  time_do_dia: 'Time do Dia',
};

const JOGO_DO_X1: Record<TipoX1, JogoFunil> = { x1_penaltis: 'penaltis', x1_lances: 'lances', x1_prova: 'prova' };

/** O jogo do resultado, pelo que a tela de resultado já passa para a contagem de uso. */
export const jogoDoFunil = (f: { tipo: 'resultado'; jogo: JogoFunil } | { tipo: TipoX1 }): JogoFunil =>
  f.tipo === 'resultado' ? (f as { jogo: JogoFunil }).jogo : JOGO_DO_X1[f.tipo];

/** O campo `tela` da mensagem (até 40 caracteres no banco): "resultado · Prova". Sem jogo, só "resultado". */
export const telaDoCurtiu = (jogo: JogoFunil | null): string => (jogo ? `resultado · ${NOME_DO_JOGO[jogo]}` : 'resultado');

// "Curtiu o jogo?": a partir do resultado da 2ª partida, uma vez por aparelho, no lugar dos convites (um por vez, nunca
// na primeira dobra). Um toque responde, pelo mesmo envio do "Achei um erro". Puro: sem DOM e sem servidor.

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
}

export const RESPOSTAS_CURTIU: readonly RespostaCurtiu[] = [
  { id: 'curti', rotulo: 'Curti', tipo: 'outro', texto: 'Curtiu o jogo? Curti.', abreTexto: false },
  { id: 'faltou', rotulo: 'Faltou algo', tipo: 'ideia', texto: 'Curtiu o jogo? Faltou algo.', abreTexto: true },
  { id: 'problema', rotulo: 'Deu problema', tipo: 'bug', texto: 'Curtiu o jogo? Deu problema.', abreTexto: true },
];

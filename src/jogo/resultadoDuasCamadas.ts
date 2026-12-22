// Resultado em duas camadas (docs/visual.md, "Resultado"): o que fica na primeira dobra, o que desce para "Ver detalhes
// da partida" e a prévia da mensagem que o "Desafiar a galera" manda. Puro, sem DOM.

/** Novidade da partida: desce para o topo de "Ver detalhes da partida", uma por linha, nesta ordem. */
export const ORDEM_DAS_NOVIDADES = ['medalha', 'recorde', 'top3'] as const;
export type TipoNovidade = (typeof ORDEM_DAS_NOVIDADES)[number];

const lugar = (t: TipoNovidade) => ORDEM_DAS_NOVIDADES.indexOf(t);

export const ordenarNovidades = <T extends { tipo: TipoNovidade }>(lista: readonly T[]): T[] =>
  [...lista].sort((a, b) => lugar(a.tipo) - lugar(b.tipo));

/** Estrela no "Ver detalhes da partida": tem medalha ou recorde lá dentro. Entrar nas 3 melhores do dia é comum demais. */
export const temEstrela = (lista: readonly { tipo: TipoNovidade }[]): boolean => lista.some((n) => n.tipo !== 'top3');

/**
 * Uma frase só na placa dos pontos: a zoeira da "Sua nota" ou, sem nota, a melhor do narrador. No desafio recebido, o
 * placar do desafio ocupa esse lugar. As que sobram vão para os detalhes.
 */
export function dividirFrases(o: { zoeira: string | null; frases: readonly string[]; comDuelo: boolean }): {
  naPlaca: string | null;
  nosDetalhes: string[];
} {
  const todas = o.zoeira ? [o.zoeira, ...o.frases] : [...o.frases];
  return o.comDuelo ? { naPlaca: null, nosDetalhes: todas } : { naPlaca: todas[0] ?? null, nosDetalhes: todas.slice(1) };
}

// ---------------------------------------------------------------- a mensagem

/** Pedaço da mensagem: texto corrido ou o link (que o balão mostra sem o "https://"). */
export type Pedaco = { texto: string } | { link: string; mostra: string };

const LINK = /https?:\/\/\S+/g;

/** Corta a mensagem em texto e links, na ordem. Juntar os pedaços (com o link inteiro) devolve a mensagem igual. */
export function pedacosDaMensagem(mensagem: string): Pedaco[] {
  const pedacos: Pedaco[] = [];
  let i = 0;
  for (const m of mensagem.matchAll(LINK)) {
    if (m.index > i) pedacos.push({ texto: mensagem.slice(i, m.index) });
    pedacos.push({ link: m[0], mostra: m[0].replace(/^https?:\/\//, '') });
    i = m.index + m[0].length;
  }
  if (i < mensagem.length) pedacos.push({ texto: mensagem.slice(i) });
  return pedacos;
}

/** A mensagem de volta, a partir dos pedaços (o que o teste compara com o link do WhatsApp). */
export const juntarPedacos = (pedacos: readonly Pedaco[]): string => pedacos.map((p) => ('link' in p ? p.link : p.texto)).join('');

/** O link do "Desafiar a galera": o wa.me com a mensagem inteira. */
export const linkDoWhatsApp = (mensagem: string): string => `https://wa.me/?text=${encodeURIComponent(mensagem)}`;

/** O que o leitor de tela lê, uma vez, antes do botão: o link vira "link do desafio" (nunca letra por letra). */
export const mensagemParaLeitor = (mensagem: string): string =>
  `Mensagem que vai junto: ${pedacosDaMensagem(mensagem)
    .map((p) => ('link' in p ? 'link do desafio' : p.texto))
    .join('')
    .replace(/\s*\n\s*/g, ' ')
    .trim()}`;

/** O balão (só o texto, sem o "agora"): quebras de linha como vieram, o link em destaque e sem o "https://". */
export function htmlDoBalao(mensagem: string, esc: (s: string) => string): string {
  return pedacosDaMensagem(mensagem)
    .map((p) => ('link' in p ? `<span class="res-msg-link">${esc(p.mostra)}</span>` : esc(p.texto)))
    .join('');
}

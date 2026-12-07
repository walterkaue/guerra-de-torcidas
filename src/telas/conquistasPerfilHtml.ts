// HTML do bloco "Conquistas" do Perfil (docs/visual.md, seção 3.1). Só texto, sem DOM nem servidor: o Perfil pinta o
// esqueleto daqui na hora (mesma estrutura e altura do bloco pronto) e o pedaço que baixa sob demanda
// (telas/conquistasPerfil.ts) pinta o resto. Desenhos do jogo: as bolinhas das medalhas das Conquistas e a taça, a
// flâmula ou o megafone da Galeria; nunca taça real, escudo ou camisa.

import { esc } from '../app';
import type { ConquistasNoPerfil, TorcidaNoPerfil } from '../jogo/conquistasPerfil';
import { TIPOS_DE_MEDALHA } from '../jogo/conquistasPerfil';
import type { Medalha } from '../jogo/lances';
import { NOME_DA_MEDALHA } from '../jogo/lancesTextos';
import { estado } from './blocos';
import { svgFlamula, svgMegafone, svgTaca } from './trofeusDesenho';

/** Para onde cada metade leva: Tabela > Conquistas, na sub-aba certa. */
export type DestinoDasConquistas = 'medalhas' | 'galeria';

const ROTULO_TORCIDA = 'Troféus da torcida no jogo';

/** Uma medalha em bloco: a bolinha das Conquistas e o número. Zero: tracejada e apagada. */
function medalhaEmBloco(m: Medalha, n: number | null, brilho: boolean): string {
  const zero = !n;
  const classes = ['medalha', m, zero ? 'vazia' : '', brilho && m === 'ouro' && !zero ? 'brilha' : ''].filter(Boolean).join(' ');
  return `<span class="numero${zero ? ' apagado' : ''}"><strong><span class="${classes}" aria-hidden="true"></span>${
    n === null ? '—' : n.toLocaleString('pt-BR')
  }</strong><span>${NOME_DA_MEDALHA[m]}</span></span>`;
}

function desenhoDaTorcida(t: TorcidaNoPerfil, cores: readonly string[]): string {
  if (t.desenho === 'taca') return svgTaca({ rotulo: 'Taça' });
  if (t.desenho === 'flamula') return svgFlamula(cores, 'Flâmula', { contorno: true });
  if (t.desenho === 'megafone') return svgMegafone('Megafone');
  return svgTaca({ vazia: true, rotulo: 'Taça: ainda não' });
}

export interface OpcoesDoBloco {
  /** Cores do time do coração (a flâmula sai nelas). */
  cores: readonly string[];
  /** Brilho curto no ouro: só sem movimento reduzido e fora do modo Leve (quem chama decide). */
  brilho?: boolean;
}

/** O bloco pronto: as duas metades, cada uma um botão de pelo menos 44 px que abre a sub-aba dela. */
export function htmlConquistasProntas(c: ConquistasNoPerfil, o: OpcoesDoBloco): string {
  const linha = c.linha
    ? `<span class="cperf-linha${c.semMedalha ? ' convite' : ''}">${esc(c.linha.texto)}${c.linha.titulo ? `<small>${esc(c.linha.titulo)}</small>` : ''}</span>`
    : '<span class="cperf-linha"></span>';
  const medalhas = `<button type="button" class="cperf-area" data-conq-ir="medalhas">
      <span class="cperf-rotulo">Suas medalhas</span>
      <span class="cperf-medalhas">${TIPOS_DE_MEDALHA.map((m) => medalhaEmBloco(m, c.medalhas[m], !!o.brilho)).join('')}</span>
      ${linha}
      <span class="cperf-ver">Ver medalhas</span>
    </button>`;
  const torcida = c.torcida
    ? `<button type="button" class="cperf-area cperf-torcida" data-conq-ir="galeria">
      <span class="cperf-desenho${c.torcida.total ? '' : ' vazio'}" aria-hidden="true">${desenhoDaTorcida(c.torcida, o.cores)}</span>
      <span class="cperf-txt"><span class="cperf-rotulo">${ROTULO_TORCIDA}</span><strong class="${c.torcida.total ? '' : 'apagado'}">${esc(c.torcida.texto)}</strong></span>
      <span class="cperf-ver">Ver galeria</span>
    </button>`
    : '';
  return medalhas + torcida;
}

/** Esqueleto parado, com a mesma estrutura e altura do bloco pronto. `comTorcida` falso para "Outro time". */
export function htmlConquistasCarregando(comTorcida: boolean): string {
  const medalhas = `<div class="cperf-area cperf-parado" aria-hidden="true">
      <span class="cperf-rotulo">Suas medalhas</span>
      <span class="cperf-medalhas">${TIPOS_DE_MEDALHA.map((m) => medalhaEmBloco(m, null, false)).join('')}</span>
      <span class="cperf-linha"><span class="cperf-esq"></span></span>
      <span class="cperf-ver">Ver medalhas</span>
    </div>`;
  const torcida = comTorcida
    ? `<div class="cperf-area cperf-torcida cperf-parado" aria-hidden="true">
      <span class="cperf-desenho vazio">${svgTaca({ vazia: true, rotulo: '' })}</span>
      <span class="cperf-txt"><span class="cperf-rotulo">${ROTULO_TORCIDA}</span><strong><span class="cperf-esq"></span></strong></span>
      <span class="cperf-ver">Ver galeria</span>
    </div>`
    : '';
  return `${medalhas}${torcida}<p class="so-leitor">Buscando suas conquistas…</p>`;
}

/** Sem rede: o estado de erro de sempre, com "Tentar de novo" (quem chama liga o botão). */
export const htmlConquistasErro = (): string => estado('erro', 'Sem conexão com as conquistas agora.');

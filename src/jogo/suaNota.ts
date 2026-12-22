// Sua nota: de 0 a 10, no resultado dos pênaltis e dos Lances, com uma zoeira sobre a jogada (docs/visual.md, "Resultado";
// frases em docs/narrador.md, "Sua nota"). É brincadeira para mandar no grupo: sai do resultado que o servidor já
// validou, não vale ponto, não vai para ranking nem banco. Zoa o lance, nunca a pessoa. Puro, sem DOM e sem sorteio.

import type { DesfechoLance } from './lances';
import type { DesfechoDefesa, FaixaDoGol } from './penaltis';

/** O que a nota olha em cada chute: serve para a cobrança dos pênaltis e para a tentativa dos Lances. */
export interface ChuteDaNota {
  desfecho: DesfechoLance;
  angulo: boolean;
  cavadinha: boolean;
  /** Pênaltis (goleiro com alcance): a colocação da bola no gol. */
  faixa?: FaixaDoGol | null;
  /** Lances: gol no canto do lance de verdade. */
  recriou?: boolean;
}

export interface DefesaDaNota {
  desfecho: DesfechoDefesa;
  pontos: number;
}

export interface SuaNota {
  /** De 0 a 10, de meio em meio. */
  valor: number;
  zoeira: string;
}

/** As frases, pela situação. Cada uma tem de ser verdade com um chute só daquele tipo. */
export const ZOEIRAS_DA_NOTA = {
  gala: ['Essa vai pra moldura.', 'A rede ainda tá balançando.', 'Dá pra passar no telão.'],
  boa: ['A rede trabalhou hoje.', 'Faltou pouco pra moldura.', 'Goleiro buscando bola no fundo.'],
  fora: ['A arquibancada ganhou uma bola.', 'Teve bola indo parar na rua.', 'Teve bola errando o endereço.'],
  goleiro: ['O goleiro saiu de luva quente.', 'A luva do goleiro trabalhou.', 'Teve bola no colo do goleiro.'],
  trave: ['A trave entrou na marcação.', 'Teve beijo na trave.', 'A trave jogou contra.'],
  barreira: ['A barreira fez hora extra.', 'Teve bola cumprimentando a barreira.', 'A barreira não abriu nem com jeitinho.'],
  raspando: ['Passou de ano raspando.', 'Deu pro gasto.', 'Entrou, mas sem moldura.'],
  sufoco: ['A bola pediu substituição.', 'Bola pro centro que tem jogo de volta.', 'Dia de treino. Amanhã tem mais.'],
} as const;
type Situacao = keyof typeof ZOEIRAS_DA_NOTA;

const NOTA_DO_GOL: Record<FaixaDoGol, number> = { angulo: 10, canto: 9, colocado: 8, meio: 7 };
const NOTA_DO_ERRO: Record<Exclude<DesfechoLance, 'gol'>, number> = { trave: 4, defesa: 3, barreira: 2, fora: 1 };

function notaDoChute(c: ChuteDaNota): number {
  if (c.desfecho !== 'gol') return NOTA_DO_ERRO[c.desfecho];
  if (c.angulo || c.cavadinha || c.recriou) return 10;
  return c.faixa ? NOTA_DO_GOL[c.faixa] : 8;
}

/** Defendeu: 10 (chute fraco de cobrança gravada, 6). Sofreu o gol: 3. A máquina errou sozinha: não conta. */
function notaDaDefesa(d: DefesaDaNota): number | null {
  if (d.desfecho === 'fora') return null;
  return d.desfecho === 'defesa' ? (d.pontos > 0 ? 10 : 6) : 3;
}

/** O erro que mais apareceu; empate, o mais engraçado primeiro. Sem erro nos chutes, null. */
function erroDaVez(chutes: readonly ChuteDaNota[]): Situacao | null {
  const ordem = ['fora', 'barreira', 'trave', 'defesa'] as const;
  const quantos = (d: DesfechoLance) => chutes.filter((c) => c.desfecho === d).length;
  const [pior] = [...ordem].sort((a, b) => quantos(b) - quantos(a));
  if (!quantos(pior)) return null;
  return pior === 'defesa' ? 'goleiro' : pior;
}

function fechar(notas: readonly number[], chutes: readonly ChuteDaNota[]): SuaNota | null {
  if (!notas.length) return null;
  const soma = notas.reduce((s, n) => s + n, 0);
  const valor = Math.round((soma / notas.length) * 2) / 2;
  const situacao: Situacao = valor >= 9 ? 'gala' : valor <= 2.5 ? 'sufoco' : (erroDaVez(chutes) ?? (valor >= 7 ? 'boa' : 'raspando'));
  // Sem sorteio: a mesma partida mostra a mesma frase na tela e na mensagem, mesmo se a tela for refeita.
  const frases = ZOEIRAS_DA_NOTA[situacao];
  return { valor, zoeira: frases[(soma + chutes.filter((c) => c.desfecho === 'gol').length) % frases.length] };
}

/** Pênaltis: a média das cobranças e das defesas. */
export function notaDosPenaltis(cobrancas: readonly ChuteDaNota[], defesas: readonly DefesaDaNota[]): SuaNota | null {
  const nasDefesas = defesas.map(notaDaDefesa).filter((n): n is number => n !== null);
  return fechar([...cobrancas.map(notaDoChute), ...nasDefesas], cobrancas);
}

/** Lances: a média das tentativas. */
export const notaDosLances = (tentativas: readonly ChuteDaNota[]): SuaNota | null => fechar(tentativas.map(notaDoChute), tentativas);

/** "4,5", "7", "10". */
export const escreverNota = (valor: number): string => String(valor).replace('.', ',');

/** ", nota 4,5" no convite que vai com o link; sem nota, nada. */
export const notaNoConvite = (valor: number | null | undefined): string => (valor == null ? '' : `, nota ${escreverNota(valor)}`);

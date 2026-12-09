// Regras da Home nova (docs/visual.md, seção 3): luz da arquibancada, para onde vai o "Jogar agora", linhas de
// estado dos cards e frases do giro da semana. Puro: sem DOM nem relógio.
// Só torcidas, nunca apelido. Textos neutros de gênero, com do/da e no/na pelo artigo do time.

import { ID_OUTRO, type Artigo, type Time } from '../dados/times';
import { faseDoJogo, rodadaEmFoco, type JogoBasico } from './cravaTela';
import { PERGUNTAS, levar } from './prova';
import { formatarFecha, formatarVolta, linhaLancesUnificados } from './statusJogos';
import { MELHORES_DO_DIA } from './regraLances';
import { NOMES_PISTAS, TENTATIVAS, type Pistas, type Tom } from './timeDoDia';

// ---------- Casa ----------

/** Título da seção da Casa: a do seu time; sem time, ou em "Outro time", o índice dos clubes. */
export function tituloDaCasa(time: Pick<Time, 'id' | 'nome' | 'artigo'> | undefined): string {
  if (!time || time.id === ID_OUTRO) return 'Casa dos clubes';
  return `Casa ${time.artigo === 'a' ? 'da' : 'do'} ${time.nome}`;
}

// ---------- card dos Lances ----------

/** Texto do card: os tipos de lance e, numa segunda linha, quantos são do time, se ele tiver lance no catálogo. */
export function linhaDosLances(time: Pick<Time, 'id' | 'nome' | 'artigo'> | undefined, porClube: Readonly<Record<string, number>>): string {
  const n = time ? (porClube[time.id] ?? 0) : 0;
  if (!time || !n) return 'Pênaltis, faltas e cara a cara';
  return `Pênaltis, faltas e cara a cara\n${n} ${n === 1 ? 'lance histórico' : 'lances históricos'} ${time.artigo === 'a' ? 'da' : 'do'} ${time.nome}`;
}

// ---------- Lance do Dia e X1 dos Lances (regra de 08/11/2026, docs/jogo.md 14.7) ----------

/** O botão da Home: "Lance do Dia · Gol do título · Flamengo". Sem promessa de bônus: o lance é só um convite. */
export function rotuloDoLanceDoDia(titulo: string, clube: string): string {
  return `Lance do Dia · ${titulo} · ${clube}`;
}

/** O que o convite do desafio dos Lances (link ?l=) diz; `titulo` null quando o lance não está no catálogo. */
export function textoDoConviteLances(d: { quem?: string | null; time?: string | null; pontos: number; titulo: string | null }): string {
  const quem = d.quem || 'Alguém';
  const noLance = d.titulo ? `no lance ${d.titulo}` : 'num lance';
  return `${quem}${d.time ? ` (${d.time})` : ''}: ${d.pontos} pontos ${noLance}. Mesmo lance, 3 tentativas. Faz mais?`;
}

/** Título do convite do desafio dos Lances: "Camisa10 te desafiou nos Lances do Jogo"; sem apelido, "Te desafiaram nos Lances do Jogo". */
export const tituloDoConviteLances = (apelido?: string | null): string =>
  `${apelido?.trim() ? `${apelido.trim()} te desafiou` : 'Te desafiaram'} nos Lances do Jogo`;

// ---------- luz da arquibancada ----------

export type Luz = 'dia' | 'entardecer' | 'noite';

/** Pelo horário de Brasília: dia das 6h às 17h, entardecer até as 19h e noite (refletores acesos) no resto. */
export function luzDoHorario(hora: number): Luz {
  if (hora >= 6 && hora < 17) return 'dia';
  if (hora >= 17 && hora < 19) return 'entardecer';
  return 'noite';
}

// ---------- "Jogar agora" ----------

export type JogoDaHome = 'penaltis' | 'prova' | 'dia' | 'crava';

/** Para onde o "Jogar agora" leva: um dos jogos ou, para quem ainda não fechou partida de Lances, a 1ª disputa do time. */
export type DestinoDoBotao = JogoDaHome | 'primeiroLance';

/** O que a Home sabe do dia da pessoa. Null = não sabe (ainda carregando ou sem conexão): pula para o próximo. */
export interface SituacaoDoDia {
  /** Quanto falta para a rodada fechar, se a pessoa ainda não palpitou nela. */
  cravaFechaEm: number | null;
  /** Chutes já usados no Time do Dia, enquanto o dia dela não terminou. */
  chutesDoDia: number | null;
  /** Partidas que ainda contam hoje. */
  faltamPartidas: number | null;
  /** O aparelho ainda não fechou nenhuma partida de Lances: o botão vai à 1ª disputa do time. */
  novato?: boolean;
  /** O time, quando a 1ª disputa é dele (a linha diz "o 1º lance do [time]"); senão, a linha não cita time. */
  timeDaDisputa?: Pick<Time, 'nome' | 'artigo'> | null;
}

const UM_DIA_MS = 24 * 3600_000;

/**
 * Quem ainda não fechou partida de Lances vai à 1ª disputa do time (um toque e joga). Depois:
 * Crava perto de fechar → Time do Dia → Lances (se ainda contam partidas) → Prova.
 */
export function proximoJogo(s: SituacaoDoDia): DestinoDoBotao {
  if (s.novato) return 'primeiroLance';
  if (s.cravaFechaEm !== null && s.cravaFechaEm < UM_DIA_MS) return 'crava';
  if (s.chutesDoDia !== null) return 'dia';
  if (s.faltamPartidas !== null && s.faltamPartidas > 0) return 'penaltis';
  return 'prova';
}

/** A linha de baixo do botão: só informa o motivo, sem pressa nem cobrança. */
export function motivoDoJogo(jogo: DestinoDoBotao, s: SituacaoDoDia): string {
  if (jogo === 'primeiroLance') {
    const t = s.timeDaDisputa;
    return t ? `Lances do Jogo: o 1º lance ${t.artigo === 'a' ? 'da' : 'do'} ${t.nome}` : 'Lances do Jogo: seu 1º lance, nos pênaltis';
  }
  if (jogo === 'crava') return `Palpite da Rodada: fecha em ${formatarFecha(s.cravaFechaEm ?? 0)}, sem palpite seu`;
  if (jogo === 'dia') {
    return s.chutesDoDia ? `Time do Dia: ${linhaChutes(s.chutesDoDia)}` : 'Time do Dia: ainda não jogou hoje';
  }
  if (jogo === 'penaltis') {
    return `Lances do Jogo: ${linhaLancesUnificados(s.faltamPartidas, MELHORES_DO_DIA)}`;
  }
  return 'Prova de Boleiro: 8 perguntas, para quando quiser';
}

/**
 * Quanto falta para a rodada em foco fechar (o próximo palpite trancar), só para quem não palpitou
 * em nenhum jogo dela. Null: rodada sem jogo aberto, ou já tem palpite, ou não sabemos os palpites.
 */
export function fechaSemPalpite(
  jogos: readonly JogoBasico[],
  palpites: ReadonlySet<string> | null,
  agora: Date,
): number | null {
  const rodada = rodadaEmFoco(jogos, agora);
  if (rodada === null || !palpites) return null;
  const daRodada = jogos.filter((j) => j.rodada === rodada);
  if (daRodada.some((j) => palpites.has(j.id))) return null;
  const abertos = daRodada.filter((j) => faseDoJogo(j, agora) === 'aberto');
  return abertos.length ? Math.min(...abertos.map((j) => Date.parse(j.inicio))) - agora.getTime() : null;
}

// ---------- estado dos cards ----------

/** O palpite que vai na tarja do card: o do próximo jogo aberto da rodada em foco que já tem placar. */
export function placarCravado<P>(
  jogos: readonly JogoBasico[],
  palpites: ReadonlyMap<string, P> | null,
  agora: Date,
): P | null {
  const rodada = rodadaEmFoco(jogos, agora);
  const abertos = jogos.filter((j) => j.rodada === rodada && faseDoJogo(j, agora) === 'aberto');
  const jogo = abertos.find((j) => palpites?.has(j.id));
  return jogo ? palpites!.get(jogo.id)! : null;
}

/** "2 de 6 chutes hoje". */
export const linhaChutes = (usados: number) => `${usados} de ${TENTATIVAS} chutes hoje`;

/** Linha do Time do Dia: chutes usados ou, quando terminou, o resultado e a volta. */
export function linhaDoDia(d: { chutes: number; fim: boolean; acertou: boolean }, msAteVoltar: number): string {
  if (!d.fim) return linhaChutes(d.chutes);
  const volta = `volta em ${formatarVolta(msAteVoltar)}`;
  return d.acertou ? `Acertou na ${d.chutes}ª · ${volta}` : `Não foi hoje · ${volta}`;
}

/** Degraus da escada que o recorde alcança: até onde os pontos garantidos cabem nele. */
export function degrausDoRecorde(recorde: number | null): number {
  if (recorde === null) return 0;
  let degraus = 0;
  while (degraus < PERGUNTAS && levar(degraus + 1) <= recorde) degraus++;
  return degraus;
}

/** Os tons de cada chute, na ordem da grade do Time do Dia, sem nome de clube (nada de spoiler). */
export const tonsDosChutes = (chutes: readonly { pistas: Pistas }[]): Tom[][] =>
  chutes.map((c) => NOMES_PISTAS.map((n) => c.pistas[n].tom));

// ---------- giro da semana ----------

export interface LinhaDoGiro {
  time_id: string;
  ativos: number;
  media30: number;
  posicao_campeao: number;
}

export interface TimeDoGiro {
  nome: string;
  artigo: Artigo;
}

const MAX_FRASES = 6;
const de = (t: TimeDoGiro) => `${t.artigo === 'a' ? 'da' : 'do'} ${t.nome}`;
const colado = (t: TimeDoGiro, de: TimeDoGiro) => `${t.nome} ${t.artigo === 'a' ? 'colada' : 'colado'} ${de.artigo === 'a' ? 'na' : 'no'} ${de.nome}`;

/**
 * Frases de posição das torcidas, da mais interessante para a menos: quem mudou de posição desde a
 * última visita, o líder e as disputas entre vizinhos da tabela (a do seu time primeiro).
 */
export function frasesDoGiro(
  linhas: readonly LinhaDoGiro[],
  antes: Readonly<Record<string, number>>,
  timeDe: (id: string) => TimeDoGiro | undefined,
  meuTime?: string,
): string[] {
  const jogando = linhas
    .filter((l) => l.ativos > 0 && timeDe(l.time_id))
    .sort((a, b) => a.posicao_campeao - b.posicao_campeao);
  const nome = (l: LinhaDoGiro) => timeDe(l.time_id)!;

  const mudaram = jogando.flatMap((l) => {
    const anterior = antes[l.time_id];
    if (anterior === undefined || anterior === l.posicao_campeao) return [];
    const subiu = anterior > l.posicao_campeao;
    return [`${nome(l).nome} ${subiu ? 'subiu' : 'caiu'} pro ${l.posicao_campeao}º`];
  });

  const lider = jogando.length ? [`${nome(jogando[0]).nome} lidera a semana`] : [];

  const vizinhos = jogando.slice(1).map((l, i) => {
    const acima = jogando[i];
    const dif = Math.round(acima.media30 - l.media30);
    const meu = l.time_id === meuTime || acima.time_id === meuTime;
    const texto = dif > 0 ? `${nome(l).nome} a ${dif} ${de(nome(acima))}` : colado(nome(l), nome(acima));
    return { texto, meu, dif };
  });
  vizinhos.sort((a, b) => Number(b.meu) - Number(a.meu) || a.dif - b.dif);

  return [...mudaram, ...lider, ...vizinhos.map((v) => v.texto)].slice(0, MAX_FRASES);
}

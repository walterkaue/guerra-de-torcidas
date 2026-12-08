// Bloco "Conquistas" do Perfil (docs/visual.md, seção 3.1): duas metades que não se misturam.
//   - "Suas medalhas": os três totais da pessoa (a mesma soma do topo de Tabela > Conquistas) e a medalha mais perto
//     de sair, na linha do resultado ("Rumo ao ouro · 24/50").
//   - "Troféus da torcida": o "N troféus" do topo da Galeria do time do coração (a mesma conta, montarEstante).
// Módulo puro: recebe o que minhas_medalhas() e galeria_trofeus() já devolvem, sem DOM nem servidor.

import type { Medalha } from './lances';
import { MEDALHAS } from './lances';
import { type Estante, type TimeDoTexto } from './galeria';
import {
  linhaRumo,
  linhaRumoDisputa,
  type MedalhaDoLanceMontada,
  type MedalhasDoClube,
} from './lancesTextos';

export const TIPOS_DE_MEDALHA: readonly Medalha[] = ['ouro', 'prata', 'bronze'];

/** Soma das medalhas da pessoa (os três números do topo de "Suas medalhas"). */
export function totaisDasMedalhas(porClube: readonly MedalhasDoClube[]): Record<Medalha, number> {
  const t: Record<Medalha, number> = { ouro: 0, prata: 0, bronze: 0 };
  for (const c of porClube) for (const m of TIPOS_DE_MEDALHA) t[m] += c[m];
  return t;
}

/** Quanto falta para a próxima medalha do item (gols; na disputa com os gols feitos, as vitórias). Ouro completo: nulo. */
function falta(l: MedalhaDoLanceMontada): number | null {
  const p = l.progresso.proxima;
  if (!p) return null;
  return p.faltamGols || p.faltamVitorias || 0;
}

/**
 * A medalha mais perto de sair, pelo mesmo critério do filtro "Perto do próximo" dos Lances: menos falta, depois mais
 * gols. A linha é a do resultado com zero gol na partida ("Rumo ao ouro · 24/50"). Nula se tudo é ouro completo.
 */
export function rumoMaisPerto(porLance: readonly MedalhaDoLanceMontada[]): { texto: string; titulo: string } | null {
  let melhor: MedalhaDoLanceMontada | null = null;
  for (const l of porLance) {
    const f = falta(l);
    if (f === null) continue;
    const fm = melhor ? falta(melhor)! : Infinity;
    if (f < fm || (f === fm && l.gols > melhor!.gols)) melhor = l;
  }
  if (!melhor) return null;
  const texto = melhor.penaltis
    ? linhaRumoDisputa({ gols: melhor.gols, vitorias: melhor.vitorias }, { gols: melhor.gols, vitorias: melhor.vitorias }).texto
    : linhaRumo({ gols: melhor.gols, recriados: melhor.recriados }, { gols: melhor.gols, recriados: melhor.recriados }).texto;
  return { texto, titulo: melhor.titulo };
}

/** Convite de quem ainda não tem medalha (docs/narrador.md, "Conquistas no Perfil"). O número vem da régua dos Lances. */
export const CONVITE_SEM_MEDALHA = `Medalheiro vazio por enquanto. ${MEDALHAS[0].acertos} gols valendo no mesmo lance e o bronze é seu.`;

/** Desenho da metade da torcida: a taça se já tem taça, senão a flâmula, senão o megafone; sem troféu, a taça tracejada. */
export type DesenhoDaTorcida = 'taca' | 'flamula' | 'megafone' | 'vazio';

export interface TorcidaNoPerfil {
  total: number;
  desenho: DesenhoDaTorcida;
  /** "1 troféu do São Paulo"; sem troféu, "Ainda não". */
  texto: string;
}

/** "N troféus do [time]" com o artigo certo; zero vira "Ainda não" (como as taças que faltam na Galeria). */
export function textoDosTrofeus(total: number, time: TimeDoTexto): string {
  if (total <= 0) return 'Ainda não';
  return `${total} ${total === 1 ? 'troféu' : 'troféus'} ${time.artigo === 'a' ? 'da' : 'do'} ${time.nome}`;
}

/**
 * A metade da torcida. `estante` nula = pré-temporada (a Galeria mostra só as prateleiras-fantasma e conta 0).
 */
export function torcidaNoPerfil(estante: Estante | null, time: TimeDoTexto): TorcidaNoPerfil {
  const total = estante?.total ?? 0;
  const desenho: DesenhoDaTorcida = !estante || total === 0
    ? 'vazio'
    : estante.tacas.some((t) => t.vezes > 0)
      ? 'taca'
      : estante.flamulas.length
        ? 'flamula'
        : 'megafone';
  return { total, desenho, texto: textoDosTrofeus(total, time) };
}

export interface ConquistasNoPerfil {
  medalhas: Record<Medalha, number>;
  /** Nenhuma medalha: as três tracejadas e o convite. */
  semMedalha: boolean;
  /** A linha embaixo das medalhas: o rumo da mais perto, ou o convite de quem não tem nenhuma. */
  linha: { texto: string; titulo?: string } | null;
  /** Nula para quem é de "Outro time": a Galeria não tem estante própria para essa torcida, e a metade não aparece. */
  torcida: TorcidaNoPerfil | null;
}

/**
 * Monta o bloco. `medalhas` é a saída de montarMedalhas (a mesma da aba Conquistas). `torcida` é nula para "Outro time".
 */
export function montarConquistasDoPerfil(
  medalhas: { porClube: readonly MedalhasDoClube[]; porLance: readonly MedalhaDoLanceMontada[] },
  torcida: TorcidaNoPerfil | null,
): ConquistasNoPerfil {
  const t = totaisDasMedalhas(medalhas.porClube);
  const semMedalha = TIPOS_DE_MEDALHA.every((m) => t[m] === 0);
  const linha = semMedalha ? { texto: CONVITE_SEM_MEDALHA } : rumoMaisPerto(medalhas.porLance);
  return { medalhas: t, semMedalha, linha, torcida };
}

// Troca de telas. Cada tela desenha no #app e devolve uma função de limpeza.

import type { Disputa } from './jogo/disputas';
import type { Gestos, ResultadoPartida } from './jogo/penaltis';
import type { DesafioRecebido, FechamentoDoServidor } from './servidor/api';
import type { DadosResultadoProva } from './telas/prova';
import { faixaDoAparelho } from './estado';
import { precisaDaTriagem } from './jogo/faixaEtaria';
import { qualidade } from './telas/qualidade';
import { sairDaEtapa } from './servidor/funil';

export interface DadosResultado {
  timeId: string;
  semente: number;
  dificuldade: number;
  gestos: Gestos;
  resultado: ResultadoPartida;
  /** Só quando a disputa foi ao par ou ímpar. */
  numeroNarrador?: number;
  /** A partida foi registrada no servidor e conta para a torcida (se passar no teto e na detecção). */
  valendo: boolean;
  aviso?: string;
  servidor?: FechamentoDoServidor;
  /** Partida de desafio por link: dados de quem desafiou. */
  desafio?: DesafioRecebido;
  /** Disputa histórica jogada (só cenário). */
  disputa?: Disputa;
  /** Até 2 frases do narrador para a tela final (5 de 5, depois o resultado). */
  frasesFinais: string[];
}

/** O gol do chute de abertura: a foto do campo com a bola na rede (só na memória, telas/chuteCena.ts). */
export interface GolDeAbertura {
  foto: string;
  /** A bola entrou na metade esquerda: o adesivo vai para a direita, sem cobrir. */
  naEsquerda: boolean;
}

export type Rota =
  | { tela: 'inicio' }
  /** Chute de abertura (docs/jogo.md, "Primeiro acesso"): a 1ª tela de quem é novo. Não é partida: não passa pela triagem. */
  | { tela: 'chute' }
  /** `aba`: abre direto numa aba do Ranking; `sub`, na sub-aba (o bloco Conquistas do Perfil abre Medalhas ou Galeria). */
  | { tela: 'ranking'; aba?: 'conquistas' | 'cidades' | 'temporada'; sub?: 'galeria' | 'campeas' | '52semanas' }
  | { tela: 'palpites' }
  | { tela: 'perfil' }
  /** Código do torcedor (docs/jogo.md, seção 14.1): mostrar o código deste aparelho. */
  | { tela: 'outroAparelho' }
  /** Entrar com o código de outro aparelho; `codigo` vem do QR (nunca fica no endereço); `de` é para onde o voltar leva. */
  | { tela: 'entrar'; codigo?: string; de?: 'perfil' | 'times' | 'convite' | 'chute' }
  | { tela: 'admin' }
  | { tela: 'apoie' }
  /** Faixa etária (docs/jogo.md, seção 13): depois de responder, segue para `depois`. */
  | { tela: 'triagem'; depois: Rota }
  /** Termos e privacidade: `de` é para onde o voltar leva (sem ela, a Home); `apagar` abre já em "Apagar meus dados". */
  | { tela: 'termos'; de?: Rota; apagar?: boolean; ver?: boolean }
  | { tela: 'feedback'; de?: string; tipo?: 'bug' | 'ideia' | 'outro' }
  /** `apelido` já leva ao campo do apelido (Perfil, "Escolher apelido"). */
  /** `desafio`: o código do X1 que segue junto (pênaltis com `partida`, Prova com `prova`, Lances com `lances`). */
  /** `primeira`: primeiro acesso (docs/jogo.md 14.8): sem voltar; um toque no time já entra. `gol`: veio do chute de abertura. */
  | {
      tela: 'times';
      depois?: 'partida' | 'primeiraDisputa' | 'inicio' | 'palpites' | 'prova' | 'timeDoDia' | 'lances' | 'perfil';
      desafio?: string;
      /** `lance`: id do item (link `#lance/…`/`#disputa/…`) que abre a ficha depois da escolha do time (com `depois: 'lances'`). */
      lance?: string;
      apelido?: boolean;
      primeira?: boolean;
      gol?: GolDeAbertura;
      /** Aberta pelo convite do desafio ("Outro time" ou "Escolher meu time"): "Bora pro jogo" conta o "aceitou". */
      convite?: boolean;
    }
  /** `disputa`: disputa histórica escolhida na aba Pênaltis (só cenário; sem ela, a Disputa livre até 07/11; desde 08/11 é obrigatória). */
  /** `primeira`: a "1ª disputa do time" (jogo/disputas.ts, primeiraDisputa), que a partida escolhe com o time do aparelho. */
  | { tela: 'partida'; desafio?: string; disputa?: Disputa; primeira?: boolean }
  | { tela: 'resultado'; dados: DadosResultado }
  /** `contagem`: a Prova vinda do convite do desafio começa sozinha, com 3, 2, 1 no lugar do "Encarar o desafio". */
  | { tela: 'prova'; desafio?: string; contagem?: boolean }
  /**
   * Convite do desafio por link (C06, jogo/conviteDesafio.ts): a tela própria que ?d=, ?l= e ?p= abrem, sem a Home
   * atrás. Quem é novo escolhe a torcida numa faixa e isso aceita o desafio; quem já joga encara com 1 toque.
   */
  | { tela: 'convite'; tipo: 'penaltis' | 'lances' | 'prova'; codigo: string }
  | { tela: 'provaResultado'; dados: DadosResultadoProva }
  | { tela: 'timeDoDia' }
  /** Aquecimento (docs/jogo.md, 14.4): 5 estações de um toque; ao terminar ou pular, segue para `depois` (sem ela, a Home). */
  | { tela: 'aquecimento'; depois?: Rota }
  /** Escolher a cidade (docs/jogo.md, seção 3); ao escolher ou voltar, segue para `depois` (sem ela, o Perfil). */
  | { tela: 'cidade'; depois?: Rota }
  /**
   * Lances do Jogo. `aba`: o tipo que abre (na tela única, o filtro de tipo). Regra nova (seção 14.7): `desafio` é o
   * código do X1 dos Lances (link ?l=), que começa a partida direto; `lance` abre a ficha desse lance (Lance do Dia).
   */
  | { tela: 'lances'; aba?: 'penaltis' | 'falta' | 'finalizacao'; desafio?: string; lance?: string; jogar?: boolean }
  /** Casa do [time]: sem id, o índice dos clubes. */
  | { tela: 'casa'; id?: string }
  /** Vestiário do boneco montável (docs/jogo.md 14.5): escolher peças, cores e número, e salvar. */
  | { tela: 'vestiario' };

type Limpeza = (() => void) | void;
type Renderizador = (root: HTMLElement, rota: Rota) => Limpeza;

const telas = new Map<Rota['tela'], Renderizador>();
let limparAtual: Limpeza;
let raiz: HTMLElement;

export function registrarTela(nome: Rota['tela'], fn: Renderizador): void {
  telas.set(nome, fn);
}

export function iniciarApp(root: HTMLElement): void {
  raiz = root;
}

let primeiraTela = true;
/** A tela que está aberta (só o nome da rota), para o registro de erros (src/servidor/erros.ts). */
let telaAberta: Rota['tela'] | null = null;

/** Nome da tela aberta agora; null antes da 1ª. */
export const telaDeAgora = (): Rota['tela'] | null => telaAberta;

/**
 * Troca de tela. Com a transição nativa do navegador (View Transitions), a tela nova entra numa
 * varrida inclinada, como a tarja de TV (docs/visual.md, seção 4.5); sem ela, na qualidade Leve,
 * com movimento reduzido ou na primeira tela, troca direto. A troca em si continua igual.
 * Toda entrada em jogo passa por aqui, então é aqui que a triagem de faixa etária segura a 1ª partida.
 */
export function irPara(pedida: Rota): void {
  const rota: Rota = precisaDaTriagem(pedida.tela, faixaDoAparelho()) ? { tela: 'triagem', depois: pedida } : pedida;
  const trocar = () => {
    sairDaEtapa();
    if (typeof limparAtual === 'function') limparAtual();
    raiz.innerHTML = '';
    window.scrollTo(0, 0);
    telaAberta = rota.tela;
    limparAtual = telas.get(rota.tela)?.(raiz, rota);
  };
  const doc = document as Document & { startViewTransition?: (fn: () => void) => unknown };
  const semTransicao =
    primeiraTela || !doc.startViewTransition || qualidade().nivel === 'leve' || matchMedia('(prefers-reduced-motion: reduce)').matches;
  primeiraTela = false;
  if (semTransicao) trocar();
  else doc.startViewTransition!(trocar);
}

/** Código de desafio que veio no link (?d=), até ser aceito. */
export function desafioDoLink(): string | undefined {
  const d = new URLSearchParams(location.search).get('d');
  return d && /^[a-z0-9]{8}$/i.test(d) ? d.toLowerCase() : undefined;
}

/** Código de desafio da Prova de Boleiro que veio no link (?p=). */
export function desafioProvaDoLink(): string | undefined {
  const p = new URLSearchParams(location.search).get('p');
  return p && /^[a-z0-9]{8}$/i.test(p) ? p.toLowerCase() : undefined;
}

/** Código do X1 dos Lances que veio no link (?l=), até ser aceito (regra nova, seção 14.7). */
export function desafioLancesDoLink(): string | undefined {
  const l = new URLSearchParams(location.search).get('l');
  return l && /^[a-z0-9]{8}$/i.test(l) ? l.toLowerCase() : undefined;
}

/** Código do X1 que veio no link e ainda está no endereço (funil: a etapa de quem chegou por um X1). */
export const x1DoLink = (): string | undefined => desafioDoLink() ?? desafioLancesDoLink() ?? desafioProvaDoLink();

/** O link do Time do Dia (?dia) abre direto no jogo. */
export function linkDoTimeDoDia(): boolean {
  return new URLSearchParams(location.search).has('dia');
}

/** Escapa texto do usuário (apelido) antes de colocar no HTML. */
export function esc(s: string): string {
  return s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
}

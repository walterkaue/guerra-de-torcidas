// Primeiro acesso (docs/jogo.md 14.8): quem ainda não escolheu o time começa pelo chute de abertura
// (telas/chuteDeAbertura.ts) e pela escolha do time (sem apelido: ele é do Perfil). Um toque no time já entra: a triagem de idade e a 1ª disputa de pênaltis do time; o aquecimento vira o
// aviso "Conheça os outros jogos". Quem chega por link de desafio vai à tela
// do convite (telas/convite.ts, C06), que oferece as faixas de time; os links do Time do Dia e do lance já passam pela
// escolha por conta própria (main.ts). Puro: sem DOM.

import type { Rota } from '../app';
import { ID_OUTRO, proTime, timePorId, type Time } from '../dados/times';
import { abreSozinho, type EstadoDoAquecimento } from './aquecimento';

/** A pergunta e a dica da escolha do time de quem é novo e não veio do chute (voltou do código, saiu da conta). */
export const PERGUNTA_DO_TIME = 'Qual é a sua torcida?';
export const DICA_DO_PRIMEIRO_ACESSO = 'Toque no seu time e já bate o 1º pênalti. Sem cadastro, sem baixar.';

/** Depois do chute de abertura, a pergunta é sobre o gol. Com o time do link (`?time=`), já com o nome dele. */
export const perguntaDoGol = (time?: Time): string => `Esse gol vai ${(time && proTime(time)) ?? 'pra qual torcida'}?`;

/** O gol da abertura não vale ponto, e a tela diz isso. */
export const DICA_DO_GOL = 'Esse foi o chute de abertura. Os próximos já valem ponto pro seu time.';

/** Embaixo da faixa, quando a pessoa veio do chute. */
export const dicaDoLink = (t: Pick<Time, 'nome' | 'artigo'>): string => `O link veio com ${t.artigo} ${t.nome}. ${DICA_DA_FAIXA}`;

/** Embaixo da faixa do time que veio no link (?time=). */
export const DICA_DA_FAIXA = 'Dá pra trocar depois no Perfil.';

/** "Entrar pelo Flamengo" / "Entrar pela Chapecoense". */
export const entrarPelo = (t: Pick<Time, 'nome' | 'artigo'>): string => `Entrar ${t.artigo === 'a' ? 'pela' : 'pelo'} ${t.nome}`;

/**
 * No primeiro acesso com `?time=` no link (main.ts guarda o time do link como sugestão), a tela troca a grade pela
 * faixa desse time, com "Outro time". Sem link, com time que não existe ou com "Outro time": a grade de sempre.
 */
export function timeDaFaixa(primeira: boolean, id: string | undefined): Time | undefined {
  if (!primeira || id === ID_OUTRO) return undefined;
  return timePorId(id);
}

/**
 * O aquecimento depois da escolha do time: abre sozinho só quando a pessoa escolheu o time por conta própria fora do
 * primeiro acesso (o "Jogar agora" do Início de quem não tinha time). No primeiro acesso e em link de desafio, ele sai
 * do caminho e fica como o aviso "Conheça os outros jogos" (avisosCaixa.ts), até abrir.
 */
export function aquecimentoDepoisDoTime(e: EstadoDoAquecimento, o: { primeira: boolean; veioPorDesafio: boolean }): 'abrir' | 'aviso' | 'nada' {
  const foraDoCaminho = o.primeira || o.veioPorDesafio;
  if (abreSozinho(e, foraDoCaminho)) return 'abrir';
  return foraDoCaminho && !e.visto && !e.cardNaHome ? 'aviso' : 'nada';
}

/** A placa da triagem no primeiro acesso, para a pergunta de idade não parecer um corte: o time escolhido e o que vem. */
export function placaDaEntrada(depois: Rota, time: Time | undefined): { titulo: string; linha: string } | null {
  if (depois.tela !== 'partida' || !depois.primeira || !time || time.id === ID_OUTRO) return null;
  return { titulo: `Você entra ${time.artigo === 'a' ? 'pela' : 'pelo'} ${time.nome}`, linha: 'O próximo pênalti já vale ponto.' };
}

type DepoisDoTime = Extract<Rota, { tela: 'times' }>['depois'];

/**
 * O "Jogar agora" de quem ainda não fechou partida de Lances (fim do aquecimento e Início): a partida da 1ª disputa
 * do time (jogo/disputas.ts, primeiraDisputa), sem lista nem ficha. A triagem segura em irPara; o teto do dia e as
 * partidas que contam, na própria partida.
 */
export const PRIMEIRA_DISPUTA: Rota = { tela: 'partida', primeira: true };

/**
 * Para onde a escolha do time leva. O código do X1 (`desafio`) e o item do link do lance (`lance`) atravessam a
 * escolha e a triagem: sem eles, o link `#lance/…` abriria só a lista dos Lances e perderia a ficha. A Prova vinda do
 * convite (com `desafio`) começa sozinha, com a contagem 3, 2, 1.
 */
export function destinoDepoisDoTime(depois: DepoisDoTime, desafio?: string, lance?: string): Rota {
  const d = depois ?? 'partida';
  if (d === 'partida') return { tela: 'partida', desafio };
  // O "Jogar agora" do Início de quem ainda não tinha time: a 1ª disputa do time que acabou de escolher.
  if (d === 'primeiraDisputa') return PRIMEIRA_DISPUTA;
  if (d === 'prova') return desafio ? { tela: 'prova', desafio, contagem: true } : { tela: 'prova' };
  if (d === 'lances') return { tela: 'lances', desafio, lance };
  return { tela: d };
}

/** Telas de jogo: cada uma já chama `sincronizarTorcedor` antes de pedir a partida ao servidor. */
const JOGO_SINCRONIZA: readonly DepoisDoTime[] = ['primeiraDisputa', 'partida', 'prova', 'lances', 'timeDoDia'];

/**
 * A escolha do time espera a resposta do servidor antes de trocar de tela? Para quem vai jogar, não: a entrada anônima
 * (com o CAPTCHA) corre por trás enquanto a pessoa responde a idade, e o próprio jogo espera o que faltar. Espera quem
 * mandou apelido (o servidor é que diz se passa) e quem volta ao Perfil, aos Palpites ou ao Início com outro time.
 */
export const esperaOServidor = (o: { depois: DepoisDoTime; comApelido: boolean }): boolean =>
  o.comApelido || !JOGO_SINCRONIZA.includes(o.depois ?? 'partida');

export interface Entrada {
  /** Já tinha time neste aparelho antes desta visita (o `?time=` do link não conta: só sugere). */
  jaTinhaTime: boolean;
  /** Tela que a abertura ia mostrar. */
  tela: string;
  /** Veio por link de desafio (?d=, ?p= ou ?l=): vai ao convite, não à Home. */
  comDesafio: boolean;
}

/** A abertura vira a escolha do time? Só para quem é novo e ia cair na Home sem nenhum link de desafio. */
export const comecaPelaEscolha = (e: Entrada): boolean => !e.jaTinhaTime && e.tela === 'inicio' && !e.comDesafio;

/**
 * A escolha do time confirmada vale um "entrou" na contagem de uso? Sim para aparelho sem time, e também no primeiro
 * acesso com `?time=` no link: ali o time guardado é só a sugestão do link (main.ts), não de quem já jogava.
 */
export const contaComoEntrada = (o: { timeAntes: string | undefined; primeira: boolean }): boolean => o.primeira || !o.timeAntes;

// Só em desenvolvimento (npm run dev, com ?homeFalsa na URL): imita o servidor da Home e do Perfil no próprio
// navegador, para conferir as telas sem banco nem login. Nunca entra no build de produção (import atrás de
// import.meta.env.DEV).
// ?crava= (fim do Brasileirão e jogos especiais, os mesmos cenários da aba Palpites em src/dev/cravaFalsa.ts) troca os jogos do
// card do Palpite da Rodada: confirmada, entressafra, entressafra-especial, especial, especial-rolando; &semPosicao.
// ?cenario= escolhe o "Jogar agora": crava (rodada fecha em 5 h sem palpite), dia (ainda não jogou, é o padrão),
// chutes (2 chutes usados), lances (Time do Dia feito), prova (nada mais conta hoje) ou cravado (tudo feito).
// meusLancesHoje falso (4 de 10; prova e cravado esgotam as 10; ?semMelhores zera o dia) e ?l=codigo (X1 dos Lances).
// Tela do convite (?d=, ?l= e ?p=, telas/convite.ts): os três falsos de resumo aceitam os mesmos parâmetros,
//   &chamouTime=<id>  o time de quem chamou (define as faixas do convite: ele e o rival dele; &chamouTime=outro: sem faixas)
//   &x1Vencido        o resumo vem com vencido (a placa vira o aviso de 7 dias)
//   &x1NaoExiste      o resumo vem null (o código não existe)
//   &x1SemGols, &x1SemTentativas   as tentativas de quem chamou nos Lances (src/dev/tentativasFalsas.ts)
//   &chamouSemApelido  quem chamou nos Lances não tem apelido (menos de 16 ou sem apelido): "de quem te chamou"
// Bloco Conquistas do Perfil: &conquistas= cheia (o padrão: ouro, prata e bronze e 1 flâmula do time), vazia (nenhuma
//   medalha e nenhum troféu), semTrofeu (medalhas, Galeria vazia), pre (Galeria em pré-temporada), carregando ou erro.

import { ID_OUTRO, TIMES } from '../dados/times';
import { bonecoFalsoDeQuemChamou, timeFalsoDeQuemChamou } from './bonecoDeCampoFalso'; // o boneco falso em campo (&boneco=, &semBoneco, &emCampo=0, &chamouBoneco=, &chamouSemBoneco)
import { NOMES_PISTAS, type Pistas, type Tentativa, type Tom } from '../jogo/timeDoDia';
import type { Carreira } from '../jogo/carreira';
import type { PosicaoSemana } from '../jogo/posicao';
import { ErroServidor, type LancesHoje, type LinhaRanking, type MinigameDoRecorde, type RespostaDoDia, type ResumoDesafioLances } from '../servidor/api';
import type { Jogo, LinhaRankingCrava, MeusDados, MinhaPosicao } from '../servidor/crava';
import { estadoFalso } from '../telas/vestiario/fonteFalsa';

const params = new URLSearchParams(location.search);
const cenario = params.get('cenario') ?? 'dia';
const espera = <T>(v: T) => new Promise<T>((ok) => setTimeout(() => ok(v), 120));

// A semana falsa anda a cada window.__mexerTabela() (Tabela, aba Semana): dois times sobem algumas posições e o
// líder ganha pontos sem mudar de lugar, nos dois modos. Depois, quem ouve o ranking é avisado e relê a tabela,
// como no aviso ao vivo de verdade (docs/visual.md, seção 4).
type LinhaFalsa = Pick<LinhaRanking, 'time_id' | 'ativos' | 'soma' | 'media30'>;
let semanaFalsa: LinhaFalsa[] | null = null;
let mexidas = 0;
const ouvintesDoRanking = new Set<() => void>();

function linhasDaSemanaFalsa(): LinhaFalsa[] {
  const vazio = params.has('semRanking');
  semanaFalsa ??= TIMES.filter((t) => t.id !== ID_OUTRO).map((t, i) => ({
    time_id: t.id,
    ativos: vazio ? 0 : 10 + ((i * 7) % 5),
    // A soma não segue a média (é vitrine), mas a posição dela sempre segue a soma, como no servidor.
    soma: vazio ? 0 : 600 + ((i * 7919) % 1200),
    media30: vazio ? 0 : 240 - i * 12 - (i % 3),
  }));
  return semanaFalsa;
}

function mexerModo(linhas: LinhaFalsa[], campo: 'media30' | 'soma', ganhoDoLider: number): void {
  const ordem = () => [...linhas].sort((a, b) => b[campo] - a[campo]);
  const subir = (de: number, casas: number) => {
    const o = ordem();
    const alvo = o[de - casas][campo];
    const acima = o[de - casas - 1][campo];
    const t = o[de];
    t[campo] = alvo + Math.max(1, Math.floor((acima - alvo) / 2));
    t.ativos += 1;
  };
  const n = linhas.length;
  subir(n - 1 - (mexidas % 4), 4); // um do fim da tabela pula 4 posições
  subir(9 - (mexidas % 3), 2); // um do meio pula 2
  ordem()[0][campo] += ganhoDoLider; // o líder ganha pontos e segue líder
}

(window as unknown as { __mexerTabela: () => void }).__mexerTabela = () => {
  const linhas = linhasDaSemanaFalsa();
  if (linhas.every((l) => l.ativos === 0)) return;
  mexerModo(linhas, 'media30', 6);
  mexerModo(linhas, 'soma', 45);
  mexidas++;
  ouvintesDoRanking.forEach((f) => f());
};

export function ouvirRanking(_semana: string, aoMudar: () => void, aoEntrar?: () => void): Promise<() => void> {
  ouvintesDoRanking.add(aoMudar);
  aoEntrar?.();
  return Promise.resolve(() => {
    ouvintesDoRanking.delete(aoMudar);
  });
}

export function rankingDaSemana(): Promise<LinhaRanking[]> {
  // ?semRanking: semana sem ninguém jogando. ?rankingErro: sem conexão. ?rankingDemora: fica carregando.
  if (params.has('rankingErro')) return new Promise((_, falha) => setTimeout(() => falha(new Error('rede')), 120));
  if (params.has('rankingDemora')) return new Promise(() => {});
  const linhas: LinhaRanking[] = linhasDaSemanaFalsa().map((l) => ({ ...l, posicao_campeao: 0, posicao_soma: 0 }));
  [...linhas].sort((a, b) => b.media30 - a.media30).forEach((l, i) => (l.posicao_campeao = i + 1));
  [...linhas].sort((a, b) => b.soma - a.soma).forEach((l, i) => (l.posicao_soma = i + 1));
  return espera(linhas);
}

export const minhaPosicaoSemana = (): Promise<PosicaoSemana | null> =>
  espera(params.has('semRanking') ? { posicao: null, total: 0, pontos: 0 } : { posicao: 3, total: 4, pontos: 230 });

export const partidasFechadasHoje = () => espera(cenario === 'prova' || cenario === 'cravado' ? 5 : 2);

const tons: Tom[][] = [
  ['longe', 'perto', 'longe', 'certo', 'longe', 'perto'],
  ['perto', 'certo', 'longe', 'certo', 'perto', 'certo'],
  ['certo', 'certo', 'certo', 'certo', 'certo', 'certo'],
];
const tentativa = (linha: Tom[]) =>
  ({ pistas: Object.fromEntries(NOMES_PISTAS.map((n, i) => [n, { tom: linha[i] }])) as Pistas, acertou: false }) as Tentativa;

export function estadoDoDia(): Promise<RespostaDoDia> {
  const feito = cenario !== 'dia' && cenario !== 'chutes' && cenario !== 'crava';
  const chutes = feito ? 3 : cenario === 'chutes' ? 2 : 0;
  return espera({
    pronto: true,
    dia: '2026-10-31',
    numero: 34,
    tentativas: tons.slice(0, chutes).map(tentativa),
    maxTentativas: 6,
    fim: feito,
    acertou: feito,
    pontos: feito ? 70 : 0,
    secreto: null,
    desempenho: null,
    proximoEm: new Date(Date.now() + 5.2 * 3600_000).toISOString(),
  });
}

const jogo = (id: string, rodada: number, horas: number): Jogo => ({
  id,
  rodada,
  mandante_id: 'flamengo',
  visitante_id: 'palmeiras',
  mandante_fora: null,
  visitante_fora: null,
  competicao: null,
  fase: null,
  inicio: new Date(Date.now() + horas * 3600_000).toISOString(),
  status_api: 'TIMED',
  gols_api_mandante: null,
  gols_api_visitante: null,
  gols_mandante: null,
  gols_visitante: null,
  confirmado_em: null,
  corrigido_em: null,
  anulado: false,
});

// ?crava=confirmada, entressafra, entressafra-especial, especial ou especial-rolando (&semPosicao): os cenários do
// fim do Brasileirão e dos jogos especiais, vindos de src/dev/cravaFalsa.ts (a mesma aba Palpites usa os mesmos).
const cenarioDeCrava = params.has('crava');

export const jogosDoCrava = (): Promise<Jogo[]> =>
  cenarioDeCrava
    ? import('./cravaFalsa').then((m) => m.jogosDoCrava())
    : espera([jogo('a', 33, cenario === 'crava' ? 5 : 30), jogo('b', 33, 32), jogo('c', 33, 34)]);

export const meusDadosDoCrava = (): Promise<MeusDados> =>
  cenarioDeCrava
    ? import('./cravaFalsa').then((m) => m.meusDadosDoCrava())
    : espera({
    palpites: new Map(cenario === 'cravado' ? [['a', { m: 2, v: 1 }], ['b', { m: 0, v: 0 }], ['c', { m: 1, v: 1 }]] : []),
    certezas: new Map(),
    pontos: new Map(),
  });

export const meusRecordes = (): Promise<Partial<Record<MinigameDoRecorde, number | null>>> =>
  espera(params.has('semRanking') ? { penaltis: null, prova: null, dia: null, crava: null, lances: null } : { penaltis: 85, prova: 58, dia: 70, crava: 44, lances: 62 });

// Com &nivel= (o mesmo do boneco falso), o XP acompanha o nível; sem ele, 770 (Reserva). &nuncaJogou: XP 0 (a barra do time sem número).
export const minhaCarreira = (): Promise<Carreira> =>
  espera({ xp: params.has('nuncaJogou') ? 0 : params.has('nivel') ? estadoFalso(params).xp : 770, partidasHoje: 3, bonus: null });

export const minhaPosicaoMinigame = (minigame: 'penaltis' | 'prova' | 'dia' | 'lances'): Promise<PosicaoSemana | null> =>
  espera({ penaltis: { posicao: 2, total: 9, pontos: 85 }, prova: { posicao: null, total: 6, pontos: 0 }, dia: { posicao: 1, total: 5, pontos: 70 }, lances: { posicao: 4, total: 9, pontos: 62 } }[minigame]);

export const minhaPosicaoCrava = (rodada: number | null = null): Promise<MinhaPosicao | null> =>
  cenarioDeCrava ? import('./cravaFalsa').then((m) => m.minhaPosicaoCrava(rodada)) : espera({ posicao: 37, total: 412, pontos: 44 });

export const rankingCrava = (rodada: number | null): Promise<LinhaRankingCrava[]> => import('./cravaFalsa').then((m) => m.rankingCrava(rodada));

// As partidas valendo de hoje dos Lances. ?cenario=prova ou cravado esgota as 10.
// ?semMelhores mostra o dia sem nenhuma partida ainda.
export const meusLancesHoje = (): Promise<LancesHoje | null> => {
  if (params.has('semMelhores')) return espera({ feitas: 0, limite: 10, melhor: null, melhores: [] });
  const esgotado = cenario === 'prova' || cenario === 'cravado';
  return espera({ feitas: esgotado ? 10 : 4, limite: 10, melhor: 96, melhores: [96, 72, 54] });
};

// ?l=qualquercodigo: o X1 dos Lances de mentira (o lance é o primeiro do catálogo). ?l=naoexiste não acha nada.
export async function verDesafioLances(id: string): Promise<ResumoDesafioLances | null> {
  if (id === 'naoexiste' || params.has('x1NaoExiste')) return espera(null);
  const [{ LANCES }, { comTentativasFalsas }] = await Promise.all([import('../dados/lances'), import('./tentativasFalsas')]);
  const resumo = { id, time_id: timeFalsoDeQuemChamou('flamengo'), apelido: params.has('chamouSemApelido') ? null : 'Zé da Geral', lance_id: LANCES[0].id, pontos: 96, gols: 3, recriados: 1, faixa: 'dificil', boneco: bonecoFalsoDeQuemChamou(), vencido: params.has('x1Vencido') };
  return espera(comTentativasFalsas(resumo, LANCES[0], params));
}

/** "Meu boneco em campo" do Perfil. &emCampoFalha faz o servidor recusar (confere a volta do interruptor e o aviso). */
export async function salvarEmCampo(ligado: boolean): Promise<{ emCampo: boolean }> {
  await new Promise((ok) => setTimeout(ok, 300));
  if (params.has('emCampoFalha')) throw new ErroServidor('limite');
  return { emCampo: ligado };
}

// ---------- bloco Conquistas do Perfil (&conquistas=) ----------

const conquistas = params.get('conquistas') ?? 'cheia';
const lerConquistas = async <T>(v: () => Promise<T>): Promise<T> => {
  if (conquistas === 'carregando') return new Promise<T>(() => {});
  if (conquistas === 'erro') {
    await espera(null);
    throw new ErroServidor('falha');
  }
  return v();
};

/** Medalhas da pessoa: um ouro, uma prata (rumo ao ouro · 24/50), um bronze (rumo à prata · 7/20) e uma disputa de pênaltis com bronze. */
export const minhasMedalhas = () =>
  lerConquistas(async () => {
    if (conquistas === 'vazia') return espera([]);
    const [{ LANCES }, { DISPUTAS }, { itemPenaltis }] = await Promise.all([import('../dados/lances'), import('../dados/disputas'), import('../jogo/regraLances')]);
    return espera([
      { lance_id: LANCES[0].id, gols: 52, recriados: 11, vitorias: 0, medalha: 'ouro' as const },
      { lance_id: LANCES[1].id, gols: 24, recriados: 3, vitorias: 0, medalha: 'prata' as const },
      { lance_id: LANCES[2].id, gols: 7, recriados: 0, vitorias: 0, medalha: 'bronze' as const },
      { lance_id: itemPenaltis(DISPUTAS[0].id), gols: 12, recriados: 0, vitorias: 2, medalha: 'bronze' as const },
    ]);
  });

export const temporadas = () =>
  lerConquistas(() => espera([{ mes: '2026-12-01', pre_temporada: conquistas === 'pre' }]));

/** Troféus do time: 1 flâmula (campeão da semana de 30/11), ou nenhum em &conquistas=vazia e semTrofeu. */
export const trofeusDoTime = (timeId: string) =>
  lerConquistas(() =>
    espera(
      conquistas === 'vazia' || conquistas === 'semTrofeu'
        ? []
        : [{ trofeu: 'campeao_semana' as const, prateleira: 'trofeus' as const, time_id: timeId, semana: '2026-11-30', mes: null, serie: null }],
    ),
  );

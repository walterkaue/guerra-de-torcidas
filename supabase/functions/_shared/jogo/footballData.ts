// CÓPIA GERADA de src/jogo por scripts/compartilhar.mjs. Não edite aqui: mude em src/jogo e rode `npm run compartilhar`.
// Leitura dos jogos da API v4 do football-data.org (competição BSA). Puro: a função
// sincronizar-jogos usa uma cópia deste arquivo; o teste garante que nenhum time fica sem par.

import { ANO_INICIAL, anoDaRodada, numeroDaRodada, primeiraRodada, ULTIMA_RODADA } from './crava.ts';

/**
 * Palavras que identificam cada time no nome da API (sem acento, minúsculas).
 * Um nome casa com um time se contém todas as palavras de alguma das opções, e só de um time.
 * Palavra com "!" na frente não pode estar no nome: o Grêmio não casa com "Grêmio Novorizontino".
 * "atletico" sozinho não serve (Athletico-PR e Atlético-MG).
 */
export const CHAVES_API: Record<string, readonly string[][]> = {
  'athletico-pr': [['paranaense'], ['athletico']],
  'atletico-mg': [['mineiro'], ['atletico', 'mg']],
  bahia: [['bahia']],
  botafogo: [['botafogo']],
  bragantino: [['bragantino']],
  chapecoense: [['chapecoense']],
  corinthians: [['corinthians']],
  coritiba: [['coritiba']],
  cruzeiro: [['cruzeiro']],
  flamengo: [['flamengo']],
  fluminense: [['fluminense']],
  fortaleza: [['fortaleza']],
  gremio: [['gremio', '!novorizontino']],
  internacional: [['internacional']],
  juventude: [['juventude']],
  mirassol: [['mirassol']],
  novorizontino: [['novorizontino']],
  palmeiras: [['palmeiras']],
  remo: [['remo']],
  santos: [['santos']],
  'sao-paulo': [['sao', 'paulo']],
  vasco: [['vasco']],
  'vila-nova': [['vila', 'nova']],
  vitoria: [['vitoria']],
};

export function palavras(nome: string): string[] {
  return nome
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
}

/** Id do time (src/dados/times.ts) para um nome da API, ou null se não casar com exatamente um. */
export function timeDoNome(nome: string): string | null {
  const ps = new Set(palavras(nome));
  const achados = Object.entries(CHAVES_API)
    .filter(([, opcoes]) => opcoes.some((op) => op.every((p) => (p.startsWith('!') ? !ps.has(p.slice(1)) : ps.has(p)))))
    .map(([id]) => id);
  return achados.length === 1 ? achados[0] : null;
}

export interface TimeApi {
  id?: number;
  name?: string | null;
  shortName?: string | null;
  tla?: string | null;
}

/** Tenta o nome completo e depois o curto. */
export function timeDaApi(t: TimeApi): string | null {
  for (const n of [t.name, t.shortName]) {
    const id = n ? timeDoNome(n) : null;
    if (id) return id;
  }
  return null;
}

export interface PartidaApi {
  id: number;
  utcDate: string;
  status: string;
  matchday: number | null;
  /** Temporada da partida na API; `startDate` é "AAAA-MM-DD". */
  season?: { startDate?: string | null } | null;
  homeTeam: TimeApi;
  awayTeam: TimeApi;
  score?: { fullTime?: { home: number | null; away: number | null } | null } | null;
}

export interface JogoSincronizado {
  api_id: number;
  rodada: number;
  mandante_id: string;
  visitante_id: string;
  inicio: string;
  status_api: string;
  gols_api_mandante: number | null;
  gols_api_visitante: number | null;
}

export interface LeituraDaApi {
  jogos: JogoSincronizado[];
  /** Nomes da API que não casaram com nenhum time (ou com mais de um). */
  semPar: string[];
}

/** No máximo este tanto de anos por sincronização (uma chamada à API por ano; o plano permite 10 por minuto). */
export const MAX_ANOS_POR_SINCRONIZACAO = 3;

/**
 * Anos a buscar na API: o da configuração e cada ano anterior que ainda tenha jogo pendente (adiado e não
 * disputado). `rodada` é o número (chave) da rodada do jogo; jogo especial (sem ano) é ignorado.
 * Sem repetir, em ordem crescente; passando do máximo, ficam o ano da configuração e os mais antigos.
 */
export function anosParaBuscar(anoConfig: number, pendentes: readonly { rodada: number }[]): number[] {
  const anteriores = new Set<number>();
  for (const j of pendentes) {
    const ano = anoDaRodada(j.rodada);
    if (ano !== null && ano < anoConfig) anteriores.add(ano);
  }
  const lista = [...anteriores].sort((a, b) => a - b).slice(0, MAX_ANOS_POR_SINCRONIZACAO - 1);
  return [...lista, anoConfig];
}

/**
 * Como a sincronização fecha o registro: deu certo se algum ano respondeu. A mensagem leva a falha de cada ano
 * ("API 2027 respondeu 404") e o "Time sem par", mesmo quando deu certo: o #admin mostra a mensagem nos dois casos.
 */
export function fechoDaSincronizacao(
  respondeu: number,
  falhas: readonly string[],
  semPar: readonly string[],
): { ok: boolean; mensagem: string | null } {
  const mensagem = [...falhas, ...(semPar.length ? ['Time sem par'] : [])].join('; ') || null;
  return { ok: respondeu > 0, mensagem };
}

/** Valor de `config_crava.ano_brasileirao` como ano; ausente ou inválido vira o ano inicial (2026). */
export function anoDaConfig(valor: unknown): number {
  const n = Number(valor);
  return Number.isInteger(n) && n >= ANO_INICIAL && n <= 2099 ? n : ANO_INICIAL;
}

/**
 * A partida é mesmo do ano pedido? Trava contra a API responder outra temporada (a atual, por exemplo, quando a
 * pedida ainda não existe): sem ela, os jogos de um ano seriam regravados nas rodadas do outro. Vale o início da
 * temporada que a API informa; sem ele, o ano do jogo (o Brasileirão começa e acaba no mesmo ano).
 */
export function partidaDoAno(p: PartidaApi, ano: number): boolean {
  const inicio = p.season?.startDate;
  if (inicio) return Number(inicio.slice(0, 4)) === ano;
  const quando = Date.parse(p.utcDate);
  return !Number.isNaN(quando) && new Date(quando - 3 * 3600_000).getUTCFullYear() === ano;
}

/**
 * Converte as partidas da API de um ano nos jogos das rodadas que o Palpite cobre (em 2026, 32 a 38; depois, 1 a 38),
 * com o número (chave) da rodada já com o ano. Jogo com time sem par fica de fora.
 */
export function lerPartidas(partidas: readonly PartidaApi[], ano: number): LeituraDaApi {
  const jogos: JogoSincronizado[] = [];
  const semPar = new Set<string>();
  for (const p of partidas) {
    const matchday = p.matchday ?? 0;
    if (matchday < primeiraRodada(ano) || matchday > ULTIMA_RODADA || !partidaDoAno(p, ano)) continue;
    const rodada = numeroDaRodada(ano, matchday);
    const mandante = timeDaApi(p.homeTeam);
    const visitante = timeDaApi(p.awayTeam);
    if (!mandante) semPar.add(p.homeTeam.name ?? p.homeTeam.shortName ?? `id ${p.homeTeam.id}`);
    if (!visitante) semPar.add(p.awayTeam.name ?? p.awayTeam.shortName ?? `id ${p.awayTeam.id}`);
    if (!mandante || !visitante || Number.isNaN(Date.parse(p.utcDate))) continue;
    const gols = p.score?.fullTime;
    jogos.push({
      api_id: p.id,
      rodada,
      mandante_id: mandante,
      visitante_id: visitante,
      inicio: new Date(p.utcDate).toISOString(),
      status_api: p.status,
      gols_api_mandante: gols?.home ?? null,
      gols_api_visitante: gols?.away ?? null,
    });
  }
  return { jogos, semPar: [...semPar].sort() };
}

/** Status da API em que o jogo não acontece no horário marcado. */
export const STATUS_ADIADO = ['POSTPONED', 'SUSPENDED', 'CANCELLED'];

export interface ResultadoTemporada {
  api_id: number;
  /** Ano do campeonato. */
  ano: number;
  /** A rodada dentro do campeonato (1 a 38), sem o ano. */
  rodada: number;
  mandante_id: string;
  visitante_id: string;
  inicio: string;
  gols_mandante: number;
  gols_visitante: number;
}

/** Jogos já terminados da temporada inteira (qualquer rodada), para a tabela e os indicadores. */
export function lerResultados(partidas: readonly PartidaApi[], ano: number): ResultadoTemporada[] {
  const lista: ResultadoTemporada[] = [];
  for (const p of partidas) {
    const gols = p.score?.fullTime;
    if ((p.status !== 'FINISHED' && p.status !== 'AWARDED') || gols?.home == null || gols?.away == null) continue;
    if (!partidaDoAno(p, ano)) continue;
    const mandante = timeDaApi(p.homeTeam);
    const visitante = timeDaApi(p.awayTeam);
    if (!mandante || !visitante || !p.matchday || Number.isNaN(Date.parse(p.utcDate))) continue;
    lista.push({
      api_id: p.id,
      ano,
      rodada: p.matchday,
      mandante_id: mandante,
      visitante_id: visitante,
      inicio: new Date(p.utcDate).toISOString(),
      gols_mandante: gols.home,
      gols_visitante: gols.away,
    });
  }
  return lista;
}

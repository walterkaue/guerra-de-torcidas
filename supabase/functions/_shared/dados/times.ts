// CÓPIA GERADA de src/dados por scripts/compartilhar.mjs. Não edite aqui: mude em src/jogo e rode `npm run compartilhar`.
// Times do jogo: os 20 da Série A 2026 e os 4 que subiram para a Série A 2027 (quem entra não sai), mais
// "Outro time". Só nome, 2 cores, artigo e rival. O id é estável (está no banco); nunca renomeie um id já publicado.
// Os 4 de 2027 entram nas divisões das torcidas em 01/02/2027 (times.entra_nas_divisoes, migração 20261201000000).
// Cores dos 4 de 2027: Wikipédia em português, consultada em 01/12/2026 (hex aproximado, a página não traz hex):
//   Novorizontino: "Suas cores são o amarelo e o preto" (pt.wikipedia.org/wiki/Grêmio_Novorizontino);
//   Juventude: "Suas cores oficiais [...] são o verde e branco" (pt.wikipedia.org/wiki/Esporte_Clube_Juventude);
//   Vila Nova: "Suas cores tradicionais são o vermelho e branco" (pt.wikipedia.org/wiki/Vila_Nova_Futebol_Clube);
//   Fortaleza: "adotou as cores azul, branca e vermelha"; uniforme 1 com "listras horizontais com as cores vermelha,
//   branca e azul" (pt.wikipedia.org/wiki/Fortaleza_Esporte_Clube). Tricolor: o branco é o filete do card.

/** "o" ou "a": o narrador usa para acertar do/da, pro/pra. Mora aqui para o servidor copiar só este arquivo. */
export type Artigo = 'o' | 'a';

export interface Time {
  id: string;
  nome: string;
  /** Cor principal e cor de apoio. */
  cores: [string, string];
  /** 3ª cor opcional: filete entre as duas cores no card do time (faixa de placar). */
  cor3?: string;
  /** "o" ou "a": o narrador usa para acertar do/da, pro/pra. */
  artigo: Artigo;
  /**
   * Id do clássico. null = sem clássico na lista: o rival passa a ser o vizinho no
   * ranking geral da semana (seções 5 e 8 do jogo.md). Não precisa ser recíproco.
   */
  rival: string | null;
  uf?: string;
}

export const ID_OUTRO = 'outro';

export const TIMES: Time[] = [
  { id: 'athletico-pr', nome: 'Athletico-PR', cores: ['#c8102e', '#111111'], artigo: 'o', rival: 'coritiba', uf: 'PR' },
  { id: 'atletico-mg', nome: 'Atlético-MG', cores: ['#111111', '#ffffff'], artigo: 'o', rival: 'cruzeiro', uf: 'MG' },
  { id: 'bahia', nome: 'Bahia', cores: ['#0050a0', '#d4002a'], cor3: '#ffffff', artigo: 'o', rival: 'vitoria', uf: 'BA' },
  { id: 'botafogo', nome: 'Botafogo', cores: ['#111111', '#ffffff'], artigo: 'o', rival: 'flamengo', uf: 'RJ' },
  { id: 'bragantino', nome: 'Bragantino', cores: ['#ffffff', '#d4002a'], artigo: 'o', rival: null, uf: 'SP' },
  { id: 'chapecoense', nome: 'Chapecoense', cores: ['#00843d', '#ffffff'], artigo: 'a', rival: null, uf: 'SC' },
  { id: 'corinthians', nome: 'Corinthians', cores: ['#111111', '#ffffff'], artigo: 'o', rival: 'palmeiras', uf: 'SP' },
  { id: 'coritiba', nome: 'Coritiba', cores: ['#00544f', '#ffffff'], artigo: 'o', rival: 'athletico-pr', uf: 'PR' },
  { id: 'cruzeiro', nome: 'Cruzeiro', cores: ['#003da5', '#ffffff'], artigo: 'o', rival: 'atletico-mg', uf: 'MG' },
  { id: 'flamengo', nome: 'Flamengo', cores: ['#c8102e', '#111111'], artigo: 'o', rival: 'fluminense', uf: 'RJ' },
  { id: 'fluminense', nome: 'Fluminense', cores: ['#7a1c2e', '#006341'], cor3: '#ffffff', artigo: 'o', rival: 'flamengo', uf: 'RJ' },
  { id: 'fortaleza', nome: 'Fortaleza', cores: ['#c8102e', '#0b3d91'], cor3: '#ffffff', artigo: 'o', rival: null, uf: 'CE' },
  { id: 'gremio', nome: 'Grêmio', cores: ['#0d80bf', '#111111'], cor3: '#ffffff', artigo: 'o', rival: 'internacional', uf: 'RS' },
  { id: 'internacional', nome: 'Internacional', cores: ['#e30613', '#ffffff'], artigo: 'o', rival: 'gremio', uf: 'RS' },
  { id: 'juventude', nome: 'Juventude', cores: ['#007a3d', '#ffffff'], artigo: 'o', rival: null, uf: 'RS' },
  { id: 'mirassol', nome: 'Mirassol', cores: ['#ffd200', '#00843d'], artigo: 'o', rival: null, uf: 'SP' },
  { id: 'novorizontino', nome: 'Novorizontino', cores: ['#ffd200', '#111111'], artigo: 'o', rival: null, uf: 'SP' },
  { id: 'palmeiras', nome: 'Palmeiras', cores: ['#006437', '#ffffff'], artigo: 'o', rival: 'corinthians', uf: 'SP' },
  { id: 'remo', nome: 'Remo', cores: ['#0b2a5b', '#ffffff'], artigo: 'o', rival: null, uf: 'PA' },
  { id: 'santos', nome: 'Santos', cores: ['#ffffff', '#111111'], artigo: 'o', rival: 'corinthians', uf: 'SP' },
  { id: 'sao-paulo', nome: 'São Paulo', cores: ['#ffffff', '#e30613'], cor3: '#111111', artigo: 'o', rival: 'palmeiras', uf: 'SP' },
  { id: 'vasco', nome: 'Vasco', cores: ['#111111', '#ffffff'], artigo: 'o', rival: 'flamengo', uf: 'RJ' },
  { id: 'vila-nova', nome: 'Vila Nova', cores: ['#c8102e', '#ffffff'], artigo: 'o', rival: null, uf: 'GO' },
  { id: 'vitoria', nome: 'Vitória', cores: ['#e30613', '#111111'], artigo: 'o', rival: 'bahia', uf: 'BA' },
  { id: ID_OUTRO, nome: 'Outro time', cores: ['#6b7280', '#f5f5f0'], artigo: 'o', rival: null },
];

export function timePorId(id: string | null | undefined): Time | undefined {
  return TIMES.find((t) => t.id === id);
}

/** "pro Flamengo" / "pra Chapecoense"; null para "Outro time". */
export function proTime(t: Time): string | null {
  if (t.id === ID_OUTRO) return null;
  return `${t.artigo === 'a' ? 'pra' : 'pro'} ${t.nome}`;
}

export function rivalDe(t: Time): Time | undefined {
  return t.rival ? timePorId(t.rival) : undefined;
}

/** Distância entre duas cores (0 a 441). Abaixo de ~110, duas cores lado a lado viram uma só. */
export function distanciaDeCor(a: string, b: string): number {
  const x = parseInt(a.slice(1), 16);
  const y = parseInt(b.slice(1), 16);
  return Math.hypot(((x >> 16) & 255) - ((y >> 16) & 255), ((x >> 8) & 255) - ((y >> 8) & 255), (x & 255) - (y & 255));
}

/** Cor mínima entre dois lados (camisetas em campo, metades do duelo da Home). */
export const CONTRASTE_ENTRE_TIMES = 110;

/** Cores neutras do rival no duelo quando nenhuma das duas cores dele se distingue da nossa. */
const NEUTROS_DO_DUELO = ['#d9d9d2', '#2b2b2b'] as const;

/**
 * Cor do rival na barra do duelo: a 1ª cor dele, a 2ª se a 1ª for parecida com a nossa
 * (Flamengo × Fluminense: vermelho e grená viram uma barra só), ou um neutro (claro ou escuro).
 */
export function corDoRivalNoDuelo(minha: string, rival: readonly [string, string]): string {
  const longe = (c: string) => distanciaDeCor(minha, c) >= CONTRASTE_ENTRE_TIMES;
  return rival.find(longe) ?? NEUTROS_DO_DUELO.find(longe) ?? NEUTROS_DO_DUELO[0];
}

/** Cor de texto legível sobre a cor principal do time. */
export function corDeTexto(fundo: string): string {
  const n = parseInt(fundo.slice(1), 16);
  const r = (n >> 16) & 255;
  const g = (n >> 8) & 255;
  const b = n & 255;
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? '#111111' : '#ffffff';
}

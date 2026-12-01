// Jogos especiais (rodada de um jogo só) e o encerramento do Brasileirão: título, time de fora, rodada em foco e o
// resumo do card "Resultado do Brasileirão".

import { describe, expect, it } from 'vitest';
import { brasileiraoEncerrado } from './statusJogos';
import type { Placar } from './crava';
import {
  AVISO_RESENHA,
  FAIXA_DE_FORA,
  anoDaTemporada,
  posicaoDoBrasileirao,
  ladoDoJogo,
  linhaAcertosDoBrasileirao,
  linhaPosicaoFinal,
  nomeDaRodada,
  palpiteContraNoJogo,
  resumoDoBrasileirao,
  rodadaEmFoco,
  rodadasNoTempo,
  rotuloDoPalpite,
  textoMeusPalpites,
  textoResultadoBrasileirao,
  textoResultadoRodada,
  tituloDaRodadaEspecial,
  tituloDoEspecial,
  torcidaQueMaisPontuou,
  type JogoComPlacar,
} from './cravaTela';

const utc = (s: string) => new Date(`${s}Z`);
const agora = utc('2026-12-10T12:00:00');
const dia = (n: number) => new Date(agora.getTime() + n * 24 * 3600_000).toISOString();
const bras = (rodada: number, inicio: string) => ({ rodada, inicio });
const esp = (rodada: number, inicio: string) => ({ rodada, inicio, competicao: 'Copa do Brasil' });

describe('título do jogo especial', () => {
  it('com e sem fase', () => {
    expect(tituloDoEspecial('Copa do Brasil', 'Final')).toBe('Copa do Brasil · Final');
    expect(tituloDoEspecial('Copa Intercontinental', 'Quartas')).toBe('Copa Intercontinental · Quartas');
    expect(tituloDoEspecial('Supercopa', null)).toBe('Supercopa');
    expect(tituloDoEspecial('Supercopa', '  ')).toBe('Supercopa');
  });

  it('nome da rodada: o título do especial, nunca "1001ª rodada"', () => {
    const jogos = [{ rodada: 33 }, { rodada: 1001, competicao: 'Copa do Brasil', fase: 'Final' }];
    expect(nomeDaRodada(jogos, 33)).toBe('33ª rodada');
    expect(nomeDaRodada(jogos, 1001)).toBe('Copa do Brasil · Final');
    expect(tituloDaRodadaEspecial(jogos, 33)).toBeNull();
  });

  it('rótulo da posição no Perfil: "Palpite 33ª" na rodada, só "Palpite" no jogo especial (nunca "Palpite 1001ª")', () => {
    const jogos = [{ rodada: 33 }, { rodada: 1001, competicao: 'Copa do Brasil', fase: 'Final' }];
    expect(rotuloDoPalpite(jogos, 33)).toBe('Palpite 33ª');
    expect(rotuloDoPalpite(jogos, 1001)).toBe('Palpite');
  });
});

describe('time de fora', () => {
  const nomeDoTime = (id: string) => `Time ${id}`;

  it('um time do jogo usa o nome do time; o de fora, só o nome vindo do servidor', () => {
    const j = { mandante_id: 'flamengo', visitante_id: null, mandante_fora: null, visitante_fora: 'Estrela do Norte' };
    expect(ladoDoJogo(j, 'm', nomeDoTime)).toEqual({ id: 'flamengo', nome: 'Time flamengo', fora: false });
    expect(ladoDoJogo(j, 'v', nomeDoTime)).toEqual({ id: null, nome: 'Estrela do Norte', fora: true });
  });

  it('o lado de fora não tem id (sem cor nem escudo de clube) e sem nome cai num rótulo neutro', () => {
    const j = { mandante_id: null, visitante_id: 'bahia', mandante_fora: '  ', visitante_fora: null };
    expect(ladoDoJogo(j, 'm', nomeDoTime)).toEqual({ id: null, nome: 'Time de fora', fora: true });
  });

  it('a faixa neutra tem contraste de pelo menos 4,5:1', () => {
    const lum = (hex: string) => {
      const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
      return 0.2126 * r + 0.7152 * g + 0.0722 * b;
    };
    const [a, b] = [lum(FAIXA_DE_FORA.fundo), lum(FAIXA_DE_FORA.texto)].sort((x, y) => y - x);
    expect((a + 0.05) / (b + 0.05)).toBeGreaterThanOrEqual(4.5);
  });

  it('palpite contra o próprio time só vale com o seu time no jogo', () => {
    const p: Placar = { m: 0, v: 1 };
    expect(palpiteContraNoJogo(p, { mandante_id: 'flamengo', visitante_id: null }, 'flamengo')).toBe(true);
    expect(palpiteContraNoJogo(p, { mandante_id: 'bahia', visitante_id: null }, 'flamengo')).toBe(false);
    expect(palpiteContraNoJogo(p, { mandante_id: null, visitante_id: null }, null)).toBe(false);
    expect(palpiteContraNoJogo({ m: 1, v: 0 }, { mandante_id: null, visitante_id: 'flamengo' }, 'flamengo')).toBe(true);
  });
});

describe('rodada em foco com jogo especial', () => {
  const brasileirao = [bras(37, dia(-14)), bras(38, dia(-7))];

  it('especial a menos de 7 dias entra na ordem do tempo e vira o foco', () => {
    expect(rodadaEmFoco([...brasileirao, esp(1001, dia(6))], agora)).toBe(1001);
    expect(rodadaEmFoco([...brasileirao, esp(1001, dia(7))], agora)).toBe(1001);
  });

  it('especial a mais de 7 dias não conta: o foco segue na última do Brasileirão', () => {
    expect(rodadaEmFoco([...brasileirao, esp(1001, dia(8))], agora)).toBe(38);
  });

  it('especial já jogado (mais de 36 h) deixa o foco na última candidata', () => {
    expect(rodadaEmFoco([...brasileirao, esp(1001, dia(-2))], agora)).toBe(1001);
    expect(rodadaEmFoco([...brasileirao, esp(1001, dia(-9))], agora)).toBe(38); // o especial foi antes da 38ª: a última candidata é a 38ª
    expect(rodadaEmFoco([...brasileirao, esp(1001, dia(-9)), bras(1, dia(-100))], agora)).toBe(38);
  });

  it('especial entre duas rodadas do Brasileirão: vale a ordem do tempo, não o número', () => {
    const jogos = [bras(33, dia(-1)), bras(34, dia(3)), esp(1001, dia(1))];
    expect(rodadasNoTempo(jogos)).toEqual([33, 1001, 34]);
    // 33 passou há 24 h (<36 h): segue em foco; passadas 36 h, vai para o especial e depois a 34
    expect(rodadaEmFoco(jogos, agora)).toBe(33);
    expect(rodadaEmFoco(jogos, new Date(agora.getTime() + 20 * 3600_000))).toBe(1001);
    expect(rodadaEmFoco(jogos, new Date(agora.getTime() + 4 * 24 * 3600_000))).toBe(34);
  });

  it('empate de mediana desempata pelo número; sem jogos, null', () => {
    expect(rodadasNoTempo([esp(1002, dia(2)), esp(1001, dia(2))])).toEqual([1001, 1002]);
    expect(rodadaEmFoco([], agora)).toBeNull();
    expect(rodadaEmFoco([esp(1001, dia(30))], agora)).toBeNull();
  });
});

describe('textos do jogo especial', () => {
  it('meus palpites e resultado levam o título do especial', () => {
    const linhas = [{ mandante: 'Flamengo', visitante: 'Estrela do Norte', placar: { m: 2, v: 1 }, certeza: false }];
    const meus = textoMeusPalpites('Copa do Brasil · Final', linhas, 'x');
    expect(meus).toContain('Meus palpites, Copa do Brasil · Final:');
    expect(meus).toContain('Flamengo 2 x 1 Estrela do Norte');
    expect(meus).not.toContain('⭐');
    const res = textoResultadoRodada('Copa do Brasil · Final', 40, 'pro Flamengo', [{ acerto: 'exato', certeza: false }], 'x');
    expect(res).toContain('Palpite da Rodada, Copa do Brasil · Final: 40 pontos pro Flamengo');
    expect(res).toContain(AVISO_RESENHA);
  });
});

describe('Resultado do Brasileirão', () => {
  const j = (id: string, rodada: number, gols: [number, number] | null, extra: Partial<JogoComPlacar> = {}): JogoComPlacar => ({
    id,
    rodada,
    inicio: dia(-10),
    status_api: 'FINISHED',
    confirmado_em: gols ? dia(-9) : null,
    anulado: false,
    gols_mandante: gols?.[0] ?? null,
    gols_visitante: gols?.[1] ?? null,
    ...extra,
  });
  const jogos = [
    j('a', 37, [1, 0]),
    j('b', 37, [2, 2]),
    j('c', 38, [2, 1]),
    j('d', 38, [0, 0]),
    j('e', 38, [3, 0]),
    j('f', 38, null, { anulado: true }),
    j('g', 39, null), // sem resultado: a rodada não conta
    j('esp', 1001, [1, 0], { competicao: 'Copa do Brasil' }),
  ];
  const palpites = new Map<string, Placar>([
    ['a', { m: 1, v: 0 }], // exato
    ['b', { m: 1, v: 1 }], // empate com outro placar: saldo
    ['c', { m: 3, v: 0 }], // só o vencedor
    ['d', { m: 1, v: 0 }], // errou
    ['f', { m: 1, v: 0 }], // anulado: não conta
    ['g', { m: 1, v: 0 }],
    ['esp', { m: 1, v: 0 }], // especial fica fora
  ]);
  const pos = { posicao: 37, total: 412, pontos: 74 };

  it('conta as rodadas palpitadas e 🎯 ✅ 👍, só do Brasileirão, e usa a posição do servidor', () => {
    const r = resumoDoBrasileirao(jogos, palpites, new Map([[37, 'a']]), pos, 2026)!;
    expect(r).toEqual({ pontos: 74, rodadas: 2, exatos: 1, saldos: 1, vencedores: 1, posicao: 37, total: 412 });
    expect(linhaAcertosDoBrasileirao(r)).toBe('🎯 1 ✅ 1 👍 1');
  });

  it('quem nunca palpitou no Brasileirão (sem posição) não tem card', () => {
    expect(resumoDoBrasileirao(jogos, new Map(), new Map(), null, 2026)).toBeNull();
  });

  it('texto de WhatsApp em 1ª pessoa, 2 linhas, com o aviso fixo e sem palavra de aposta', () => {
    const r = resumoDoBrasileirao(jogos, palpites, new Map(), pos, 2026)!;
    const t = textoResultadoBrasileirao(r, 'pro Flamengo', 'link');
    const linhas = t.split('\n');
    expect(linhas[0]).toBe('Fechei o Palpite da Rodada no Brasileirão: 74 pontos pro Flamengo');
    expect(linhas[1]).toBe('🎯 1 ✅ 1 👍 1 · 37º de 412');
    expect(linhas[2]).toBe('');
    expect(t).toContain(AVISO_RESENHA);
    expect(linhas.slice(0, 2).join(' ')).not.toMatch(/valendo|prêmio|lucro|cravar|placar exato/i);
    expect(textoResultadoBrasileirao(r, null, 'link')).toContain('74 pontos\n');
  });

  it('posição final e torcida que mais pontuou', () => {
    expect(linhaPosicaoFinal(pos)).toBe('Você foi o 37º de 412');
    const ranking = [
      { time_id: 'bahia', palpiteiros: 0, media30: 0, posicao: 1 },
      { time_id: 'flamengo', palpiteiros: 30, media30: 80, posicao: 3 },
      { time_id: 'vasco', palpiteiros: 25, media30: 90, posicao: 2 },
    ];
    expect(torcidaQueMaisPontuou(ranking)).toBe('vasco');
    expect(torcidaQueMaisPontuou([{ time_id: 'bahia', palpiteiros: 0, media30: 0, posicao: 1 }])).toBeNull();
    expect(torcidaQueMaisPontuou([])).toBeNull();
  });
});

// Brasileirão por ano: 2026 = 32 a 38; 2027 = 2701 a 2738; especiais = 1001 a 2700.
describe('rodada em foco com o Brasileirão de 2027', () => {
  const t = (s: string) => `${s}Z`;
  const jogo = (id: string, rodada: number, inicio: string, extra: Record<string, unknown> = {}) => ({
    id,
    rodada,
    inicio: t(inicio),
    status_api: 'TIMED',
    confirmado_em: null,
    anulado: false,
    ...extra,
  });
  const esp27 = (id: string, rodada: number, inicio: string, competicao: string) => jogo(id, rodada, inicio, { competicao });

  it('(a) fim de semana: clássico no sábado, rodada no domingo, semifinal no domingo à noite (regra das 36 h)', () => {
    const jogos = [
      esp27('classico', 1010, '2027-02-06T19:00:00', 'Paulistão'),
      jogo('r5a', 2705, '2027-02-07T19:00:00'),
      jogo('r5b', 2705, '2027-02-07T21:00:00'),
      jogo('r5c', 2705, '2027-02-07T22:00:00'),
      esp27('semi', 1011, '2027-02-07T23:30:00', 'Carioca'),
      jogo('r6a', 2706, '2027-02-14T19:00:00'),
    ];
    const foco = (s: string) => rodadaEmFoco(jogos, utc(s));
    expect(foco('2027-02-04T12:00:00')).toBe(1010); // quinta: o clássico a 2 dias
    expect(foco('2027-02-06T20:00:00')).toBe(1010); // sábado, logo depois do início
    expect(foco('2027-02-07T12:00:00')).toBe(1010); // domingo de manhã: o clássico só passou 17 h
    expect(foco('2027-02-08T09:00:00')).toBe(2705); // segunda 9h: o clássico passou de 36 h; a rodada (mediana 21h) ainda não
    expect(foco('2027-02-08T20:00:00')).toBe(2705); // segunda à noite: a rodada (mediana de domingo 21h) ainda em foco
    expect(foco('2027-02-09T10:00:00')).toBe(1011); // terça 10h: a rodada passou de 36 h, a semifinal (domingo 23h30) ainda não
    expect(foco('2027-02-09T12:00:00')).toBe(2706);
  });

  it('(b) Supercopa (24/01/2027) antes da 1ª rodada (27/01): em foco até 36 h depois, e então entra a 1ª', () => {
    const jogos = [
      jogo('r38', 38, '2026-12-02T22:00:00', { confirmado_em: t('2026-12-03T00:30:00') }),
      esp27('super', 1500, '2027-01-24T21:00:00', 'Supercopa Rei'),
      jogo('r1a', 2701, '2027-01-27T19:00:00'),
      jogo('r1b', 2701, '2027-01-27T21:30:00'),
    ];
    expect(rodadaEmFoco(jogos, utc('2027-01-20T12:00:00'))).toBe(1500);
    expect(rodadaEmFoco(jogos, utc('2027-01-24T21:30:00'))).toBe(1500);
    expect(rodadaEmFoco(jogos, utc('2027-01-26T08:00:00'))).toBe(1500); // 35 h depois
    expect(rodadaEmFoco(jogos, utc('2027-01-26T10:00:00'))).toBe(2701); // 37 h depois
  });

  it('(c) tabela de 2027 em dezembro: o foco segue em 2026 e o encerramento vale; a 1ª de 2027 entra em janeiro', () => {
    const jogos = [
      jogo('r37', 37, '2026-11-25T22:00:00', { confirmado_em: t('2026-11-26T00:30:00') }),
      jogo('r38a', 38, '2026-12-02T22:00:00', { confirmado_em: t('2026-12-03T00:30:00') }),
      jogo('r38b', 38, '2026-12-02T22:00:00', { anulado: true }),
      jogo('r1a', 2701, '2027-01-27T19:00:00'),
      jogo('r1b', 2701, '2027-01-27T21:30:00'),
      jogo('r2a', 2702, '2027-02-03T19:00:00'),
    ];
    for (const quando of ['2026-12-10T12:00:00', '2027-01-05T12:00:00']) {
      expect(rodadaEmFoco(jogos, utc(quando))).toBe(38);
      expect(brasileiraoEncerrado(jogos as never, utc(quando))).toBe(true);
    }
    // 19/01: faltam mais de 7 dias para o 1º jogo (27/01, 19h); 20/01 às 20h: faltam menos, a 1ª de 2027 vira candidata e entra em foco.
    expect(rodadaEmFoco(jogos, utc('2027-01-19T12:00:00'))).toBe(38);
    expect(brasileiraoEncerrado(jogos as never, utc('2027-01-19T12:00:00'))).toBe(true);
    expect(rodadaEmFoco(jogos, utc('2027-01-20T12:00:00'))).toBe(38); // ainda faltam 7 dias e 7 horas
    expect(rodadaEmFoco(jogos, utc('2027-01-20T20:00:00'))).toBe(2701);
    expect(brasileiraoEncerrado(jogos as never, utc('2027-01-20T20:00:00'))).toBe(false);
  });

  it('(c) o especial a até 7 dias segura o foco, e o encerramento é do ano dele (2026)', () => {
    const jogos = [
      jogo('r38', 38, '2026-12-02T22:00:00', { confirmado_em: t('2026-12-03T00:30:00') }),
      jogo('r1', 2701, '2027-01-27T19:00:00'),
      esp27('estadual', 1020, '2027-01-12T21:00:00', 'Paulistão'),
    ];
    expect(rodadaEmFoco(jogos, utc('2027-01-06T12:00:00'))).toBe(1020);
    expect(anoDaTemporada(jogos, 1020)).toBe(2026);
    expect(rodadaEmFoco(jogos, utc('2027-01-04T12:00:00'))).toBe(38);
  });

  it('(d) a 32ª de 2027 (2732) e a 32ª de 2026 (32) não se misturam', () => {
    const jogos = [
      { rodada: 32, inicio: '2026-11-04T22:00:00Z' },
      { rodada: 2732, inicio: '2027-11-03T22:00:00Z' },
      { rodada: 1001, inicio: '2026-12-06T19:00:00Z', competicao: 'Copa do Brasil', fase: 'Final' },
    ];
    expect(rodadasNoTempo(jogos)).toEqual([32, 1001, 2732]);
    expect(nomeDaRodada(jogos, 32)).toBe('32ª rodada');
    expect(nomeDaRodada(jogos, 2732)).toBe('32ª rodada');
    expect(anoDaTemporada(jogos, 32)).toBe(2026);
    expect(anoDaTemporada(jogos, 2732)).toBe(2027);
  });
});

describe('ano da temporada de uma rodada', () => {
  const jogos = [
    { rodada: 38, inicio: '2026-12-02T22:00:00Z' },
    { rodada: 2701, inicio: '2027-01-27T19:00:00Z' },
    { rodada: 2702, inicio: '2027-02-03T19:00:00Z' },
    { rodada: 1001, inicio: '2027-01-10T19:00:00Z', competicao: 'Paulistão' }, // antes da 1ª de 2027
    { rodada: 1002, inicio: '2027-06-10T19:00:00Z', competicao: 'Copa do Brasil' }, // no meio de 2027
    { rodada: 1003, inicio: '2026-12-06T19:00:00Z', competicao: 'Copa do Brasil' },
  ];
  it('rodada do Brasileirão: o ano dela; especial: o da última rodada do Brasileirão até a data dele', () => {
    expect(anoDaTemporada(jogos, 38)).toBe(2026);
    expect(anoDaTemporada(jogos, 2702)).toBe(2027);
    expect(anoDaTemporada(jogos, 1001)).toBe(2026);
    expect(anoDaTemporada(jogos, 1002)).toBe(2027);
    expect(anoDaTemporada(jogos, 1003)).toBe(2026);
  });
  it('sem rodada do Brasileirão antes: o menor ano presente; sem Brasileirão: null', () => {
    const so27 = [{ rodada: 2701, inicio: '2027-01-27T19:00:00Z' }, { rodada: 1001, inicio: '2027-01-10T19:00:00Z', competicao: 'Paulistão' }];
    expect(anoDaTemporada(so27, 1001)).toBe(2027);
    expect(anoDaTemporada([{ rodada: 1001, inicio: '2027-01-10T19:00:00Z', competicao: 'Paulistão' }], 1001)).toBeNull();
  });
});

describe('resumo do Brasileirão por ano e posição sem ponto', () => {
  const jogo = (id: string, rodada: number): JogoComPlacar => ({
    id,
    rodada,
    inicio: '2027-02-01T20:00:00Z',
    status_api: 'FINISHED',
    confirmado_em: '2027-02-01T22:00:00Z',
    anulado: false,
    gols_mandante: 1,
    gols_visitante: 0,
  });
  it('conta só as rodadas do ano pedido', () => {
    const jogos = [jogo('a', 38), jogo('b', 2701), jogo('c', 2702)];
    const palpites = new Map<string, Placar>([['a', { m: 1, v: 0 }], ['b', { m: 1, v: 0 }], ['c', { m: 2, v: 0 }]]);
    const pos = { posicao: 3, total: 50, pontos: 17 };
    expect(resumoDoBrasileirao(jogos, palpites, new Map(), pos, 2027)).toMatchObject({ rodadas: 2, exatos: 1, vencedores: 1 });
    expect(resumoDoBrasileirao(jogos, palpites, new Map(), pos, 2026)).toMatchObject({ rodadas: 1, exatos: 1, vencedores: 0 });
  });
  it('0 ponto no Brasileirão vale como sem posição', () => {
    expect(posicaoDoBrasileirao({ posicao: 9, total: 50, pontos: 0 })).toBeNull();
    expect(posicaoDoBrasileirao({ posicao: 9, total: 50, pontos: 4 })).toEqual({ posicao: 9, total: 50, pontos: 4 });
    expect(posicaoDoBrasileirao(null)).toBeNull();
  });
  it('torcida que mais pontuou: ninguém com ponto, sem torcida', () => {
    expect(torcidaQueMaisPontuou([{ time_id: 'bahia', palpiteiros: 12, media30: 0, posicao: 1 }])).toBeNull();
    expect(
      torcidaQueMaisPontuou([
        { time_id: 'bahia', palpiteiros: 12, media30: 0, posicao: 1 },
        { time_id: 'vasco', palpiteiros: 9, media30: 3, posicao: 2 },
      ]),
    ).toBe('vasco');
  });
});

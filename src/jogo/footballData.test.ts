import { describe, expect, it } from 'vitest';
import { ID_OUTRO, TIMES } from '../dados/times';
import { anoDaConfig, anosParaBuscar, CHAVES_API, fechoDaSincronizacao, lerPartidas, lerResultados, timeDaApi, timeDoNome, type PartidaApi } from './footballData';

// Nomes do football-data.org para a Série A (nome completo e curto). Ao sincronizar,
// nome novo que não casar aparece no #admin; acrescente aqui e em CHAVES_API.
const NOMES_DA_API: [nome: string, curto: string, id: string][] = [
  ['CA Paranaense', 'Athletico-PR', 'athletico-pr'],
  ['CA Mineiro', 'Atlético Mineiro', 'atletico-mg'],
  ['EC Bahia', 'Bahia', 'bahia'],
  ['Botafogo FR', 'Botafogo', 'botafogo'],
  ['RB Bragantino', 'Bragantino', 'bragantino'],
  ['Chapecoense AF', 'Chapecoense', 'chapecoense'],
  ['SC Corinthians Paulista', 'Corinthians', 'corinthians'],
  ['Coritiba FBC', 'Coritiba', 'coritiba'],
  ['Cruzeiro EC', 'Cruzeiro', 'cruzeiro'],
  ['CR Flamengo', 'Flamengo', 'flamengo'],
  ['Fluminense FC', 'Fluminense', 'fluminense'],
  ['Grêmio FBPA', 'Grêmio', 'gremio'],
  ['SC Internacional', 'Internacional', 'internacional'],
  ['Mirassol FC', 'Mirassol', 'mirassol'],
  ['SE Palmeiras', 'Palmeiras', 'palmeiras'],
  ['Clube do Remo', 'Remo', 'remo'],
  ['Santos FC', 'Santos', 'santos'],
  ['São Paulo FC', 'São Paulo', 'sao-paulo'],
  ['CR Vasco da Gama', 'Vasco da Gama', 'vasco'],
  ['EC Vitória', 'Vitória', 'vitoria'],
  // Os 4 de 2027: nomes prováveis (a API pede chave; confira no "Time sem par" do #admin na 1ª sincronização de 2027).
  ['Grêmio Novorizontino', 'Novorizontino', 'novorizontino'],
  ['EC Juventude', 'Juventude', 'juventude'],
  ['Vila Nova FC', 'Vila Nova', 'vila-nova'],
  ['Fortaleza EC', 'Fortaleza', 'fortaleza'],
];

const oficiais = TIMES.filter((t) => t.id !== ID_OUTRO).map((t) => t.id);

describe('times da API', () => {
  it('todo time oficial tem par na API (e só os oficiais)', () => {
    expect(Object.keys(CHAVES_API).sort()).toEqual([...oficiais].sort());
    const achados = NOMES_DA_API.map(([nome]) => timeDoNome(nome));
    expect(achados.filter((id) => id === null)).toEqual([]);
    expect(new Set(achados).size).toBe(oficiais.length);
    expect([...achados].sort()).toEqual([...oficiais].sort());
  });

  it('nome completo e curto dão o mesmo time', () => {
    for (const [nome, curto, id] of NOMES_DA_API) {
      expect(timeDoNome(nome), nome).toBe(id);
      expect(timeDoNome(curto), curto).toBe(id);
    }
  });

  it('o nome do próprio jogo também casa', () => {
    for (const t of TIMES.filter((x) => x.id !== ID_OUTRO)) expect(timeDoNome(t.nome), t.nome).toBe(t.id);
  });

  it('o Grêmio e o Grêmio Novorizontino casam cada um com um time só', () => {
    for (const nome of ['Grêmio Novorizontino', 'Gremio Novorizontino', 'GRÊMIO NOVORIZONTINO', 'Novorizontino', 'G. Novorizontino']) {
      expect(timeDoNome(nome), nome).toBe('novorizontino');
    }
    for (const nome of ['Grêmio', 'Grêmio FBPA', 'Grêmio Foot-Ball Porto Alegrense', 'Gremio']) expect(timeDoNome(nome), nome).toBe('gremio');
    expect(timeDaApi({ name: 'Grêmio Novorizontino', shortName: 'Grêmio Novorizontino' })).toBe('novorizontino');
  });

  it('Juventude, Vila Nova e Fortaleza nas variantes prováveis', () => {
    for (const [nome, id] of [
      ['Esporte Clube Juventude', 'juventude'], ['Juventude RS', 'juventude'],
      ['Vila Nova Futebol Clube', 'vila-nova'], ['Vila Nova GO', 'vila-nova'], ['Vila Nova-GO', 'vila-nova'],
      ['Fortaleza Esporte Clube', 'fortaleza'], ['Fortaleza CE', 'fortaleza'],
    ]) expect(timeDoNome(nome), nome).toBe(id);
    // "Nova" ou "Vila" sozinho não é o Vila Nova.
    expect(timeDoNome('Nova Iguaçu')).toBeNull();
  });

  it('nome ambíguo ou desconhecido fica sem par', () => {
    expect(timeDoNome('Atlético')).toBeNull();
    expect(timeDoNome('Clube Atlético')).toBeNull();
    expect(timeDoNome('Sport Recife')).toBeNull();
    expect(timeDaApi({ name: null, shortName: 'Palmeiras' })).toBe('palmeiras');
  });
});

describe('leitura das partidas', () => {
  const partida = (o: Partial<PartidaApi>): PartidaApi => ({
    id: 1,
    utcDate: '2026-10-24T21:30:00Z',
    status: 'TIMED',
    matchday: 32,
    homeTeam: { id: 1, name: 'CR Flamengo', shortName: 'Flamengo' },
    awayTeam: { id: 2, name: 'SE Palmeiras', shortName: 'Palmeiras' },
    score: { fullTime: { home: null, away: null } },
    ...o,
  });

  it('2026: só rodadas 32 a 38, com o número puro', () => {
    const r = lerPartidas([partida({ id: 1, matchday: 31 }), partida({ id: 2 }), partida({ id: 3, matchday: 38 })], 2026);
    expect(r.jogos.map((j) => j.api_id)).toEqual([2, 3]);
    expect(r.jogos.map((j) => j.rodada)).toEqual([32, 38]);
  });

  it('2027: rodadas 1 a 38, com o ano no número', () => {
    const de2027 = (o: Partial<PartidaApi>) => partida({ utcDate: '2027-01-27T22:00:00Z', ...o });
    const todas = Array.from({ length: 38 }, (_, i) => de2027({ id: i + 1, matchday: i + 1 }));
    const r = lerPartidas([...todas, de2027({ id: 99, matchday: 39 }), de2027({ id: 100, matchday: null })], 2027);
    expect(r.jogos).toHaveLength(38);
    expect(r.jogos.map((j) => j.rodada)).toEqual(Array.from({ length: 38 }, (_, i) => 2701 + i));
    expect(lerPartidas([de2027({ matchday: 32 })], 2027).jogos[0].rodada).toBe(2732);
  });

  it('Série A 2027: nenhum time do jogo fica sem par, em casa ou fora', () => {
    // Um jogo em casa e um fora para cada time da lista (com os que sobem em 2027, quando entram nela).
    const partidas = NOMES_DA_API.flatMap(([nome, curto], i) => {
      const [outroNome, outroCurto] = NOMES_DA_API[(i + 1) % NOMES_DA_API.length];
      const eu = { id: i, name: nome, shortName: curto };
      const outro = { id: 100 + i, name: outroNome, shortName: outroCurto };
      const base = { utcDate: '2027-01-27T22:00:00Z', matchday: (i % 38) + 1 };
      return [partida({ ...base, id: 1000 + i, homeTeam: eu, awayTeam: outro }), partida({ ...base, id: 2000 + i, homeTeam: outro, awayTeam: eu })];
    });
    const r = lerPartidas(partidas, 2027);
    expect(r.semPar).toEqual([]);
    expect(r.jogos).toHaveLength(NOMES_DA_API.length * 2);
    expect([...new Set(r.jogos.map((j) => j.mandante_id))].sort()).toEqual(NOMES_DA_API.map(([, , id]) => id).sort());
    expect(r.jogos.every((j) => j.rodada >= 2701 && j.rodada <= 2738)).toBe(true);
  });

  it('partida de outra temporada não entra (a API respondeu o ano errado)', () => {
    // Pediu 2027 e veio a temporada de 2026: nada é regravado nas rodadas de 2027.
    const de2026 = [partida({ id: 1, matchday: 32 }), partida({ id: 2, matchday: 38, season: { startDate: '2026-01-28' } })];
    expect(lerPartidas(de2026, 2027)).toEqual({ jogos: [], semPar: [] });
    expect(lerResultados([partida({ status: 'FINISHED', score: { fullTime: { home: 1, away: 0 } } })], 2027)).toEqual([]);
    // O início da temporada que a API informa vale mais que a data do jogo (jogo de 2026 adiado para janeiro).
    const adiado = partida({ id: 3, utcDate: '2027-01-06T22:00:00Z', season: { startDate: '2026-01-28' } });
    expect(lerPartidas([adiado], 2026).jogos.map((j) => j.rodada)).toEqual([32]);
    expect(lerPartidas([adiado], 2027).jogos).toEqual([]);
  });

  it('jogo fora da faixa não acusa time sem par', () => {
    const fora = partida({ matchday: 5, awayTeam: { id: 9, name: 'Clube Novo' } });
    expect(lerPartidas([fora], 2026)).toEqual({ jogos: [], semPar: [] });
  });

  it('traz horário, status e placar', () => {
    const r = lerPartidas([partida({ status: 'FINISHED', score: { fullTime: { home: 2, away: 1 } } })], 2026);
    expect(r.jogos[0]).toEqual({
      api_id: 1,
      rodada: 32,
      mandante_id: 'flamengo',
      visitante_id: 'palmeiras',
      inicio: '2026-10-24T21:30:00.000Z',
      status_api: 'FINISHED',
      gols_api_mandante: 2,
      gols_api_visitante: 1,
    });
  });

  it('time sem par é avisado e o jogo fica de fora', () => {
    const r = lerPartidas([partida({ awayTeam: { id: 9, name: 'Clube Novo', shortName: 'Novo' } })], 2026);
    expect(r.jogos).toEqual([]);
    expect(r.semPar).toEqual(['Clube Novo']);
  });
});

describe('resultados da temporada', () => {
  const p = (o: Partial<PartidaApi>): PartidaApi => ({
    id: 1,
    utcDate: '2027-05-10T19:00:00Z',
    status: 'FINISHED',
    matchday: 7,
    homeTeam: { name: 'CR Flamengo' },
    awayTeam: { name: 'SE Palmeiras' },
    score: { fullTime: { home: 2, away: 2 } },
    ...o,
  });

  it('pega só jogo terminado, de qualquer rodada', () => {
    const r = lerResultados([
      p({ id: 1 }),
      p({ id: 2, status: 'TIMED', score: { fullTime: { home: null, away: null } } }),
      p({ id: 3, matchday: 33, status: 'IN_PLAY', score: { fullTime: { home: 1, away: 0 } } }),
      p({ id: 4, matchday: 31, status: 'AWARDED', score: { fullTime: { home: 3, away: 0 } } }),
    ], 2027);
    expect(r.map((x) => x.api_id)).toEqual([1, 4]);
    expect(r[0]).toMatchObject({ ano: 2027, rodada: 7, mandante_id: 'flamengo', visitante_id: 'palmeiras', gols_mandante: 2, gols_visitante: 2 });
  });

  it('time sem par fica de fora', () => {
    expect(lerResultados([p({ awayTeam: { name: 'Clube Novo' } })], 2027)).toEqual([]);
  });
});

describe('fecho da sincronização', () => {
  it('um ano respondeu e o outro falhou: deu certo, com a falha na mensagem', () => {
    expect(fechoDaSincronizacao(1, ['API 2027 respondeu 404'], [])).toEqual({ ok: true, mensagem: 'API 2027 respondeu 404' });
  });

  it('nenhum ano respondeu: falhou', () => {
    expect(fechoDaSincronizacao(0, ['API 2027 respondeu 404'], [])).toEqual({ ok: false, mensagem: 'API 2027 respondeu 404' });
  });

  it('tudo certo: sem mensagem; com time sem par, avisa', () => {
    expect(fechoDaSincronizacao(2, [], [])).toEqual({ ok: true, mensagem: null });
    expect(fechoDaSincronizacao(1, ['API 2027 respondeu 403'], ['Clube Novo'])).toEqual({
      ok: true,
      mensagem: 'API 2027 respondeu 403; Time sem par',
    });
  });
});

describe('anos a buscar', () => {
  it('sem pendente, só o ano da configuração', () => {
    expect(anosParaBuscar(2027, [])).toEqual([2027]);
  });

  it('pendente de 2026 com configuração 2027 busca os dois', () => {
    expect(anosParaBuscar(2027, [{ rodada: 35 }, { rodada: 38 }])).toEqual([2026, 2027]);
  });

  it('pendente do próprio ano não repete', () => {
    expect(anosParaBuscar(2026, [{ rodada: 33 }])).toEqual([2026]);
    expect(anosParaBuscar(2027, [{ rodada: 2705 }])).toEqual([2027]);
  });

  it('jogo especial é ignorado', () => {
    expect(anosParaBuscar(2027, [{ rodada: 1001 }, { rodada: 2700 }])).toEqual([2027]);
  });

  it('em ordem crescente e no máximo 3 anos', () => {
    expect(anosParaBuscar(2029, [{ rodada: 2801 }, { rodada: 2701 }, { rodada: 36 }])).toEqual([2026, 2027, 2029]);
  });

  it('o ano da configuração: ausente ou inválido vira 2026', () => {
    expect(anoDaConfig(2027)).toBe(2027);
    expect(anoDaConfig(undefined)).toBe(2026);
    expect(anoDaConfig(null)).toBe(2026);
    expect(anoDaConfig(2027.5)).toBe(2026);
    expect(anoDaConfig(1999)).toBe(2026);
  });
});

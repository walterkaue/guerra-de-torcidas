import { describe, expect, it } from 'vitest';
import { ID_OUTRO, TIMES } from '../dados/times';
import { CHAVES_API, lerPartidas, lerResultados, timeDaApi, timeDoNome, type PartidaApi } from './footballData';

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

  it('só rodadas 32 a 38', () => {
    const r = lerPartidas([partida({ id: 1, matchday: 31 }), partida({ id: 2 }), partida({ id: 3, matchday: 38 })]);
    expect(r.jogos.map((j) => j.api_id)).toEqual([2, 3]);
  });

  it('traz horário, status e placar', () => {
    const r = lerPartidas([partida({ status: 'FINISHED', score: { fullTime: { home: 2, away: 1 } } })]);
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
    const r = lerPartidas([partida({ awayTeam: { id: 9, name: 'Clube Novo', shortName: 'Novo' } })]);
    expect(r.jogos).toEqual([]);
    expect(r.semPar).toEqual(['Clube Novo']);
  });
});

describe('resultados da temporada', () => {
  const p = (o: Partial<PartidaApi>): PartidaApi => ({
    id: 1,
    utcDate: '2026-05-10T19:00:00Z',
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
    ]);
    expect(r.map((x) => x.api_id)).toEqual([1, 4]);
    expect(r[0]).toMatchObject({ rodada: 7, mandante_id: 'flamengo', visitante_id: 'palmeiras', gols_mandante: 2, gols_visitante: 2 });
  });

  it('time sem par fica de fora', () => {
    expect(lerResultados([p({ awayTeam: { name: 'Clube Novo' } })])).toEqual([]);
  });
});

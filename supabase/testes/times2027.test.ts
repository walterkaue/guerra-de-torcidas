// Times de 2027 (20261201000000_times_2027.sql): os 4 que subiram são times do jogo desde já, ficam fora das divisões
// até 31/01/2027 e entram na Série B em 01/02/2027, com a estreia em dezembro (zerar até 06/12) ou em janeiro (zerar
// de 07/12 em diante). Roda o SQL de verdade (PGlite).

import type { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';
import { aplicarMigracao, bancoDeTeste } from './banco';

const TEMPO = 60_000;

const NOVOS = ['fortaleza', 'juventude', 'novorizontino', 'vila-nova'];
const DEZEMBRO = '2026-12-01';
const JANEIRO = '2027-01-01';
const FEVEREIRO = '2027-02-01';
const MARCO = '2027-03-01';
const SEMANAS: Record<string, string[]> = {
  [DEZEMBRO]: ['2026-12-07', '2026-12-14', '2026-12-21', '2026-12-28'],
  [JANEIRO]: ['2027-01-04', '2027-01-11', '2027-01-18', '2027-01-25'],
  [FEVEREIRO]: ['2027-02-01', '2027-02-08', '2027-02-15', '2027-02-22'],
};

/** Segunda 12h em que a semana trava. */
const trava = (semana: string) => {
  const d = new Date(`${semana}T12:00:00-03:00`);
  d.setUTCDate(d.getUTCDate() + 7);
  return d.toISOString();
};

async function oficiais(db: PGlite): Promise<string[]> {
  const { rows } = await db.query<{ id: string }>('select id from public.times where oficial order by id');
  return rows.map((r) => r.id);
}

/** Grava uma semana travada com a ordem pedida (todos com gente jogando); o resto vem depois, sem ninguém. */
async function semana(db: PGlite, data: string, ordem: string[]) {
  const resto = (await oficiais(db)).filter((t) => !ordem.includes(t));
  const linhas = [...ordem.map((t) => [t, 3]), ...resto.map((t) => [t, 0])] as [string, number][];
  for (const [i, [time, ativos]] of linhas.entries()) {
    await db.query(
      `insert into public.fechamento_semana
         (semana, time_id, ativos, soma, media30, posicao_campeao, posicao_soma, gravado_em, confirmada_em)
       values ($1, $2, $3, $4, 0, $5, $5, now(), $6)
       on conflict (semana, time_id) do update set
         ativos = excluded.ativos, soma = excluded.soma, posicao_campeao = excluded.posicao_campeao,
         posicao_soma = excluded.posicao_soma, confirmada_em = excluded.confirmada_em`,
      [data, time, ativos, ativos > 0 ? 100 - i : 0, i + 1, trava(data)],
    );
  }
}

async function series(db: PGlite, mes: string) {
  const { rows } = await db.query<{ time_id: string; serie: string; posicao_final: number | null; destino: string | null }>(
    'select time_id, serie, posicao_final, destino from public.temporada_serie where mes = $1 order by time_id',
    [mes],
  );
  return rows;
}

const daSerie = (linhas: { time_id: string; serie: string }[], serie: string) =>
  linhas.filter((l) => l.serie === serie).map((l) => l.time_id);

const fechar = (db: PGlite, agora: string) => db.query('select public.fechar_temporadas($1)', [agora]);

/** Banco depois do zerar: sem temporada de teste e com a estreia aberta pelo dia `agora`. */
async function depoisDoZerar(agora: string): Promise<PGlite> {
  const db = await bancoDeTeste();
  await db.query('delete from public.temporada');
  await db.query('select public.abrir_estreia($1)', [agora]);
  return db;
}

/** Os 4 na frente em todas as semanas do mês (o caso que mais tentaria pô-los na série). */
async function mesComOsNovosNaFrente(db: PGlite, mes: string) {
  for (const s of SEMANAS[mes]) await semana(db, s, [...NOVOS, 'remo', 'bahia', 'vasco']);
}

describe('os 4 de 2027 no banco', () => {
  it('são times do jogo (24 e "Outro time"), com entrada nas divisões em 01/02/2027', async () => {
    const db = await bancoDeTeste();
    const todos = await oficiais(db);
    expect(todos).toHaveLength(24);
    expect(todos).toEqual(expect.arrayContaining(NOVOS));
    const { rows } = await db.query<{ id: string; entra: string | null }>(
      'select id, entra_nas_divisoes::text as entra from public.times where entra_nas_divisoes is not null order by id',
    );
    expect(rows).toEqual(NOVOS.map((id) => ({ id, entra: FEVEREIRO })));
    expect((await db.query<{ oficial: boolean }>(`select oficial from public.times where id = 'outro'`)).rows[0].oficial).toBe(false);
  }, TEMPO);

  it('a migração roda de novo sem estragar', async () => {
    const db = await bancoDeTeste();
    await aplicarMigracao(db, '20261201000000_times_2027.sql');
    expect(await oficiais(db)).toHaveLength(24);
  }, TEMPO);

  it('publicada no meio da semana: a semana aberta vai para a fila e o ranking volta com os 24', async () => {
    const db = await bancoDeTeste('20261201000000_times_2027.sql');
    await db.query(`select public.recalcular_ranking('2027-03-01')`);
    await db.query('delete from public.ranking_fila');
    const linhas = async () =>
      (await db.query<{ n: number }>(`select count(*)::integer as n from public.ranking_semana where semana = '2027-03-01'`)).rows[0].n;
    expect(await linhas()).toBe(20);
    await aplicarMigracao(db, '20261201000000_times_2027.sql');
    const fila = (await db.query<{ semana: string }>('select semana::text from public.ranking_fila')).rows.map((r) => r.semana);
    expect(fila).toContain('2027-03-01');
    await db.query('select public.atualizar_rankings()');
    expect(await linhas()).toBe(24);
  }, TEMPO);

  it('o teste de novembro (aberto antes desta migração) segue com os 20', async () => {
    const db = await bancoDeTeste();
    const nov = await series(db, '2026-11-01');
    expect(nov).toHaveLength(20);
    expect(nov.some((l) => NOVOS.includes(l.time_id))).toBe(false);
  }, TEMPO);

  it('a série única abre com os 20, mesmo depois de publicada (sem os 4)', async () => {
    const db = await bancoDeTeste();
    await db.query('select public.abrir_serie_unica($1, false)', ['2026-12-01']);
    const dez = await series(db, DEZEMBRO);
    expect(dez).toHaveLength(20);
    expect(dez.some((l) => NOVOS.includes(l.time_id))).toBe(false);
    // Numa série única de fevereiro em diante (não há hoje), os 4 entrariam.
    await db.query('select public.abrir_serie_unica($1, false)', [MARCO]);
    expect(await series(db, MARCO)).toHaveLength(24);
  }, TEMPO);
});

describe('zerando até domingo 06/12: estreia em dezembro, A e B em janeiro, os 4 na B em fevereiro', () => {
  it('dezembro em série única com os 20, mesmo com os 4 na frente das semanas', async () => {
    const db = await depoisDoZerar('2026-12-06T20:00:00-03:00');
    const dez = await series(db, DEZEMBRO);
    expect(dez).toHaveLength(20);
    expect(daSerie(dez, 'unica')).toHaveLength(20);

    await mesComOsNovosNaFrente(db, DEZEMBRO);
    await fechar(db, '2027-01-04T12:01:00-03:00');
    const { rows } = await db.query<{ id: string | null }>('select campeao_estreia_id as id from public.temporada where mes = $1', [DEZEMBRO]);
    // O 1º entre os 20 é o Remo: os 4 ficaram na frente nas semanas, mas não estavam na série.
    expect(rows[0].id).toBe('remo');

    const jan = await series(db, JANEIRO);
    expect(daSerie(jan, 'a')).toHaveLength(10);
    expect(daSerie(jan, 'b')).toHaveLength(10);
    expect(jan.some((l) => NOVOS.includes(l.time_id))).toBe(false);

    await mesComOsNovosNaFrente(db, JANEIRO);
    await fechar(db, '2027-02-01T12:01:00-03:00');
    const fev = await series(db, FEVEREIRO);
    expect(daSerie(fev, 'a')).toHaveLength(10);
    expect(daSerie(fev, 'b')).toHaveLength(14);
    expect(daSerie(fev, 'b')).toEqual(expect.arrayContaining(NOVOS));
  }, TEMPO);

  it('antes de 01/02 o fechamento de dezembro não põe os 4 em janeiro', async () => {
    const db = await depoisDoZerar('2026-12-06T20:00:00-03:00');
    for (const s of SEMANAS[DEZEMBRO]) await semana(db, s, ['bahia']);
    await fechar(db, '2027-01-04T12:01:00-03:00');
    expect(await series(db, JANEIRO)).toHaveLength(20);
  }, TEMPO);
});

describe('zerando de 07/12 em diante: estreia em janeiro, A e B em fevereiro já com a B de 14', () => {
  it('janeiro em série única com os 20; fevereiro com A de 10 e B de 14', async () => {
    const db = await depoisDoZerar('2026-12-07T00:30:00-03:00');
    const jan = await series(db, JANEIRO);
    expect(jan).toHaveLength(20);
    expect(jan.some((l) => NOVOS.includes(l.time_id))).toBe(false);

    await mesComOsNovosNaFrente(db, JANEIRO);
    await fechar(db, '2027-02-01T12:01:00-03:00');
    const { rows } = await db.query<{ id: string | null }>('select campeao_estreia_id as id from public.temporada where mes = $1', [JANEIRO]);
    expect(rows[0].id).toBe('remo');

    const fev = await series(db, FEVEREIRO);
    expect(fev).toHaveLength(24);
    expect(daSerie(fev, 'a')).toHaveLength(10);
    expect(daSerie(fev, 'b')).toHaveLength(14);
    expect(daSerie(fev, 'b')).toEqual(expect.arrayContaining(NOVOS));
    // Remo e Bahia, 1º e 2º de janeiro entre os 20, vão para a A; os 4 não passam pela série única.
    expect(daSerie(fev, 'a')).toEqual(expect.arrayContaining(['remo', 'bahia']));
  }, TEMPO);
});

describe('mês com a Série B de 14', () => {
  it('a B classifica de 1º a 14º, do 11º em diante vale 0, sobem 2 e caem 2', async () => {
    const db = await depoisDoZerar('2026-12-07T00:30:00-03:00');
    for (const s of SEMANAS[JANEIRO]) await semana(db, s, ['bahia']);
    await fechar(db, '2027-02-01T12:01:00-03:00');
    const fev = await series(db, FEVEREIRO);
    const b = daSerie(fev, 'b');
    const a = daSerie(fev, 'a');
    expect(b).toHaveLength(14);

    // Na B, os 4 na frente; na A, a ordem de A.
    const ordemA = [...a].sort();
    const ordemB = ['fortaleza', 'juventude', ...b.filter((t) => !['fortaleza', 'juventude'].includes(t)).sort()];
    for (const s of SEMANAS[FEVEREIRO]) await semana(db, s, [...ordemA, ...ordemB]);

    const { rows: cls } = await db.query<{ time_id: string; posicao: number; pontos: number }>(
      `select time_id, posicao, pontos from public.classificacao_temporada where mes = $1 and serie = 'b' order by posicao`,
      [FEVEREIRO],
    );
    expect(cls.map((l) => l.posicao)).toEqual([...Array(14).keys()].map((i) => i + 1));
    expect(cls.map((l) => l.time_id)).toEqual(ordemB);
    // 4 semanas: 25 × 4 do 1º ... 1 × 4 do 10º, e 0 do 11º ao 14º.
    expect(cls[0].pontos).toBe(100);
    expect(cls[9].pontos).toBe(4);
    expect(cls.slice(10).map((l) => l.pontos)).toEqual([0, 0, 0, 0]);
    expect((await db.query<{ p: number }>(`select public.pontos_campeonato('b', 14) as p`)).rows[0].p).toBe(0);

    await fechar(db, '2027-03-01T12:01:00-03:00');
    const marco = await series(db, MARCO);
    expect(daSerie(marco, 'a')).toHaveLength(10);
    expect(daSerie(marco, 'b')).toHaveLength(14);
    expect(daSerie(marco, 'a')).toEqual(expect.arrayContaining(['fortaleza', 'juventude']));
    // Os 2 últimos da A (9º e 10º pela ordem alfabética das semanas) caem.
    expect(daSerie(marco, 'b')).toEqual(expect.arrayContaining(ordemA.slice(8)));
  }, TEMPO);
});

describe('ranking da semana, 52 semanas e Galeria com os 24', () => {
  it('52 semanas: os 24 aparecem e as posições 21 a 24 valem 0', async () => {
    const db = await bancoDeTeste();
    const todos = await oficiais(db);
    const ordem = [...todos.filter((t) => !NOVOS.includes(t)), ...NOVOS];
    await semana(db, '2027-03-01', ordem);
    for (const p of [19, 20, 21, 22, 23, 24]) {
      expect((await db.query<{ p: number }>(`select public.pontos_campeonato('unica', $1) as p`, [p])).rows[0].p).toBe(0);
    }
    const { rows } = await db.query<{ time_id: string; pontos: number }>('select time_id, pontos from public.ranking_52_semanas()');
    expect(rows).toHaveLength(24);
    for (const id of NOVOS) expect(rows.find((r) => r.time_id === id)?.pontos, id).toBe(0);
  }, TEMPO);

  it('semana sem ninguém jogando: o fechamento grava os 24, todos sem pontos', async () => {
    const db = await bancoDeTeste();
    await db.query(`select public.fechar_semana('2027-03-01', '2027-03-08T12:30:00-03:00')`);
    const { rows } = await db.query<{ time_id: string; ativos: number }>(
      `select time_id, ativos from public.fechamento_semana where semana = '2027-03-01'`,
    );
    expect(rows).toHaveLength(24);
    expect(rows.every((r) => r.ativos === 0)).toBe(true);
  }, TEMPO);

  it('em janeiro (A e B sem os 4), um dos 4 em 1º na semana não leva Campeão da semana; a Maior torcida vale', async () => {
    const db = await depoisDoZerar('2026-12-06T20:00:00-03:00');
    for (const s of SEMANAS[DEZEMBRO]) await semana(db, s, ['bahia']);
    await fechar(db, '2027-01-04T12:01:00-03:00');
    const jan = await series(db, JANEIRO);
    const a1 = daSerie(jan, 'a').sort()[0];
    const b1 = daSerie(jan, 'b').sort()[0];
    await semana(db, SEMANAS[JANEIRO][0], ['novorizontino', a1, b1]);
    const { rows } = await db.query<{ trofeu: string; time_id: string; serie: string | null }>(
      'select trofeu, time_id, serie from public.galeria_trofeus() where semana = $1 order by trofeu, time_id',
      [SEMANAS[JANEIRO][0]],
    );
    const campeoes = rows.filter((r) => r.trofeu === 'campeao_semana');
    expect(campeoes.map((r) => [r.time_id, r.serie]).sort()).toEqual([[a1, 'a'], [b1, 'b']].sort());
    expect(rows.find((r) => r.trofeu === 'maior_torcida')?.time_id).toBe('novorizontino');
  }, TEMPO);

  it('semana sem temporada (entre o zerar e a estreia): os 20 disputam; os 4 só depois de 01/02', async () => {
    const db = await depoisDoZerar('2026-12-16T15:00:00-03:00');
    await semana(db, '2026-12-14', ['juventude', 'bahia']);
    const campeao = async (s: string) =>
      (await db.query<{ time_id: string; serie: string }>(
        `select time_id, serie from public.galeria_trofeus() where trofeu = 'campeao_semana' and semana = $1`,
        [s],
      )).rows;
    expect(await campeao('2026-12-14')).toEqual([{ time_id: 'bahia', serie: 'unica' }]);
    // Mesma regra com a estreia em dezembro: a semana de dezembro não dá troféu aos 4.
    const dez = await depoisDoZerar('2026-12-06T20:00:00-03:00');
    await semana(dez, '2026-12-14', ['juventude', 'bahia']);
    const { rows } = await dez.query<{ time_id: string }>(
      `select time_id from public.galeria_trofeus() where trofeu = 'campeao_semana' and semana = '2026-12-14'`,
    );
    expect(rows).toEqual([{ time_id: 'bahia' }]);
  }, TEMPO);
});

describe('Prova: sorteio só entre clubes com pergunta ativa', () => {
  it('prova_clubes_com_perguntas lista só quem tem pergunta ativa (sem gerais), e só o servidor chama', async () => {
    const db = await bancoDeTeste();
    const pergunta = (id: string, clube: string | null, status: string) =>
      db.query(
        `insert into public.perguntas (id, clube, degrau, tema, texto, certa, errada1, errada2, errada3, fonte, verificada_em, status)
         values ($1, $2, 1, 'tema', 'Texto da pergunta de teste?', 'a', 'b', 'c', 'd', 'https://exemplo.org', '2026-12-01', $3)`,
        [id, clube, status],
      );
    await pergunta('p-remo', 'remo', 'ativa');
    await pergunta('p-bahia', 'bahia', 'aposentada');
    await pergunta('p-juventude', 'juventude', 'rascunho');
    await pergunta('p-geral', null, 'ativa');
    const { rows } = await db.query<{ c: string }>('select c from public.prova_clubes_com_perguntas() c');
    expect(rows.map((r) => r.c)).toEqual(['remo']);
    const { rows: grants } = await db.query<{ anon: boolean; auth: boolean }>(
      `select has_function_privilege('anon', 'public.prova_clubes_com_perguntas()', 'execute') as anon,
              has_function_privilege('authenticated', 'public.prova_clubes_com_perguntas()', 'execute') as auth`,
    );
    expect(grants[0]).toEqual({ anon: false, auth: false });
  }, TEMPO);
});

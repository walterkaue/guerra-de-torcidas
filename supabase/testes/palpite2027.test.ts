// Palpite 2027 (20261201200000): o ano do Brasileirão dentro do número da rodada. A migração não toca nos jogos
// e palpites de 2026; a 32ª de 2027 (2732) fica separada da 32ª de 2026 (32); o Palpiteiro do Brasileirão é por ano
// e quem tem 0 ponto não ganha posição; na virada, cada jogo soma uma vez só na semana. SQL de verdade.

import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { alvosDaRodada, anoDaRodada, ENSAIO, numeroDaRodada, rodadaDoAno, semanaDosPontos } from '../../src/jogo/crava';
import { aplicarMigracao, bancoDeTeste } from './banco';

const MIGRACAO = '20261201200000_palpite_2027.sql';
const TEMPO = 60_000;
let db: PGlite;
let seq = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;

async function servidor<T>(sql: string, params: unknown[] = []): Promise<T[]> {
  await db.exec('set role service_role');
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}

async function como<T>(papel: 'anon' | 'authenticated', uid: string | null, sql: string, params: unknown[] = []): Promise<T[]> {
  await db.query(`select set_config('teste.uid', $1, false), set_config('teste.sessao', '', false)`, [uid ?? '']);
  await db.exec(`set role ${papel}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}
const celular = <T>(uid: string, sql: string, params: unknown[] = []) => como<T>('authenticated', uid, sql, params);

const motivo = async (p: Promise<unknown>) => {
  try {
    await p;
    return 'passou';
  } catch (e) {
    return (e as Error).message;
  }
};

async function torcedor(time: string): Promise<string> {
  const id = uuid();
  await db.query('insert into auth.users (id) values ($1)', [id]);
  await db.query('insert into public.torcedores (id, time_id) values ($1, $2)', [id, time]);
  return id;
}

/**
 * Como a sincronização: garante a rodada e grava o jogo, que começa daqui a 2 dias. Gravação direta é do dono do
 * banco: aqui o papel service_role não fura o RLS como na Supabase.
 */
async function jogoDaRodada(numero: number, mandante = 'bahia', visitante = 'remo'): Promise<string> {
  await db.query('insert into public.rodadas (numero) values ($1) on conflict do nothing', [numero]);
  const { rows } = await db.query<{ id: string }>(
    `insert into public.jogos (rodada, mandante_id, visitante_id, inicio) values ($1, $2, $3, now() + interval '2 days') returning id`,
    [numero, mandante, visitante],
  );
  await servidor('select public.atualizar_travas()');
  return rows[0].id;
}

async function especial(competicao: string, fase: string | null, mandante: string, visitante: string): Promise<string> {
  const [r] = await servidor<{ id: string }>(
    `select public.especial_criar($1, $2, $3, null, $4, null, now() + interval '2 days') as id`,
    [competicao, fase, mandante, visitante],
  );
  return r.id;
}

const palpitar = (uid: string, jogo: string, m: number, v: number) =>
  celular(uid, 'insert into public.palpites (jogo_id, gols_mandante, gols_visitante) values ($1, $2, $3)', [jogo, m, v]);

const certeza = (uid: string, rodada: number, jogo: string) =>
  celular(uid, 'insert into public.certezas (rodada, jogo_id) values ($1, $2)', [rodada, jogo]);

const comecar = (jogo: string) => db.query(`update public.jogos set inicio = now() - interval '1 hour' where id = $1`, [jogo]);

const rodadaDe = async (jogo: string) =>
  (await db.query<{ rodada: number }>('select rodada from public.jogos where id = $1', [jogo])).rows[0].rodada;

/** Como a confirmar-placar: grava o placar e distribui com o mesmo crava.ts do servidor. */
async function confirmar(jogo: string, m: number, v: number): Promise<number> {
  await comecar(jogo);
  await db.query(
    `update public.jogos set gols_mandante = $2, gols_visitante = $3, anulado = false,
       confirmado_em = coalesce(confirmado_em, now()), atualizado_em = now() where id = $1`,
    [jogo, m, v],
  );
  return distribuir(await rodadaDe(jogo));
}

async function distribuir(rodada: number): Promise<number> {
  const jogos = (
    await db.query<{ id: string; inicio: Date; confirmado_em: Date | null; gols_mandante: number | null; gols_visitante: number | null; anulado: boolean }>(
      'select id, inicio, confirmado_em, gols_mandante, gols_visitante, anulado from public.jogos where rodada = $1',
      [rodada],
    )
  ).rows;
  const palpites = (
    await db.query<{ torcedor_id: string; jogo_id: string; gols_mandante: number; gols_visitante: number }>(
      'select torcedor_id, jogo_id, gols_mandante, gols_visitante from public.palpites where jogo_id = any ($1::uuid[])',
      [jogos.map((j) => j.id)],
    )
  ).rows;
  const certezas = (await db.query<{ torcedor_id: string; jogo_id: string }>('select torcedor_id, jogo_id from public.certezas where rodada = $1', [rodada])).rows;
  const inicio = new Map(jogos.map((j) => [j.id, new Date(j.inicio)]));
  const alvos = alvosDaRodada(
    jogos.map((j) => ({
      id: j.id,
      confirmadoEm: j.confirmado_em ? new Date(j.confirmado_em).toISOString() : null,
      placar: j.gols_mandante === null ? null : { m: j.gols_mandante, v: j.gols_visitante! },
      anulado: j.anulado,
    })),
    palpites.map((p) => ({ torcedorId: p.torcedor_id, jogoId: p.jogo_id, placar: { m: p.gols_mandante, v: p.gols_visitante } })),
    new Map(certezas.map((c) => [c.torcedor_id, c.jogo_id])),
  ).map((a) => ({ ...a, semana: semanaDosPontos(inicio.get(a.jogoId)!, new Date()) }));
  const [r] = await servidor<{ n: number }>('select public.aplicar_pontos_crava($1, $2::jsonb) as n', [rodada, JSON.stringify(alvos)]);
  return r.n;
}

const valendoDesde = (n: number) => db.query(`update public.config_crava set valor = $1 where chave = 'valendo_desde_rodada'`, [n]);

const pontosDoJogo = async (jogo: string) =>
  (await db.query<{ s: number }>('select coalesce(sum(pontos), 0)::int as s from public.crava_pontos where jogo_id = $1', [jogo])).rows[0].s;

/** Os jogos começam 1 h antes de agora: a semana dos pontos é a desse instante. */
const semanaDeAgora = () => semanaDosPontos(new Date(Date.now() - 3600_000), new Date());

/** O que o Palpite soma na semana para uma pessoa, jogo a jogo (pela função que monta o ranking). */
async function somaNaSemana(uid: string): Promise<number> {
  const { rows } = await db.query<{ s: number }>(
    `select coalesce(sum(pontos), 0)::int as s from public.pontos_semana($1) where minigame = 'crava' and torcedor_id = $2`,
    [semanaDeAgora(), uid],
  );
  return rows[0].s;
}

describe('a migração não toca em 2026', () => {
  it('jogos, palpites, certezas, pontos, resultados e especiais iguais; o ano aparece', async () => {
    db = await bancoDeTeste(MIGRACAO);
    const ana = await torcedor('bahia');
    const j32 = await jogoDaRodada(32);
    const j38 = await jogoDaRodada(38, 'santos', 'gremio');
    const esp = await especial('Final da Copa do Brasil', null, 'gremio', 'palmeiras');
    await palpitar(ana, j32, 2, 1);
    await palpitar(ana, j38, 0, 0);
    await palpitar(ana, esp, 1, 1);
    await certeza(ana, 32, j32);
    await confirmar(j32, 2, 1);
    await db.query(
      `insert into public.resultados_temporada (api_id, rodada, mandante_id, visitante_id, inicio, gols_mandante, gols_visitante)
       values (501, 1, 'bahia', 'remo', '2026-04-11 19:00-03', 1, 0), (502, 32, 'santos', 'gremio', '2026-10-24 16:00-03', 2, 2)`,
    );

    const retrato = async () => ({
      rodadas: (await db.query('select numero, especial, trava_certeza from public.rodadas order by numero')).rows,
      jogos: (await db.query('select * from public.jogos order by id')).rows,
      palpites: (await db.query('select * from public.palpites order by jogo_id')).rows,
      certezas: (await db.query('select * from public.certezas order by rodada')).rows,
      pontos: (await db.query('select * from public.crava_pontos order by id')).rows,
      resultados: (await db.query('select api_id, rodada, mandante_id, visitante_id, inicio, gols_mandante, gols_visitante from public.resultados_temporada order by api_id')).rows,
      valendo: (await db.query(`select valor::int as v from public.config_crava where chave = 'valendo_desde_rodada'`)).rows,
    });
    const antes = await retrato();
    expect(antes.jogos).toHaveLength(3);
    expect(antes.palpites).toHaveLength(3);
    expect(antes.pontos).toHaveLength(1);
    expect(antes.valendo).toEqual([{ v: 32 }]);

    await aplicarMigracao(db, MIGRACAO);
    expect(await retrato()).toEqual(antes);

    const anos = await db.query<{ numero: number; ano: number | null; rodada_do_ano: number | null }>(
      'select numero, ano, rodada_do_ano from public.rodadas where numero in (32, 38) or especial order by numero',
    );
    expect(anos.rows).toEqual([
      { numero: 32, ano: 2026, rodada_do_ano: 32 },
      { numero: 38, ano: 2026, rodada_do_ano: 38 },
      { numero: 1001, ano: null, rodada_do_ano: null },
    ]);
    expect((await db.query<{ ano: number }>('select distinct ano from public.resultados_temporada')).rows).toEqual([{ ano: 2026 }]);
    expect((await db.query<{ v: number }>(`select valor::int as v from public.config_crava where chave = 'ano_brasileirao'`)).rows).toEqual([{ v: 2027 }]);
    // O Palpiteiro de 2026 continua com os pontos que já tinha (a 32ª com a certeza: 10 × 2, × 2 na torcida).
    expect(await celular<{ posicao: number; total: number; pontos: number }>(ana, 'select * from public.minha_posicao_crava(null, 2026::smallint)')).toEqual([
      { posicao: 1, total: 1, pontos: 40 },
    ]);
    await db.close();
  }, TEMPO);

  it('modo ensaio antigo (acima de 38) vira 9999', async () => {
    db = await bancoDeTeste(MIGRACAO);
    await valendoDesde(99);
    await aplicarMigracao(db, MIGRACAO);
    expect((await db.query<{ v: number }>(`select valor::int as v from public.config_crava where chave = 'valendo_desde_rodada'`)).rows).toEqual([{ v: ENSAIO }]);
    await db.close();
  }, TEMPO);
});

describe('o ano dentro do número da rodada', () => {
  beforeAll(async () => {
    db = await bancoDeTeste();
    await valendoDesde(32);
  }, TEMPO);

  it('a faixa aceita 1 a 38 de cada ano e separa dos especiais', async () => {
    for (const n of [2701, 2738, 2801, 9938]) {
      expect(await motivo(db.query('insert into public.rodadas (numero) values ($1)', [n]))).toBe('passou');
    }
    for (const n of [39, 1001, 2700, 2739, 2800, 2799, 9939]) {
      expect(await motivo(db.query('insert into public.rodadas (numero) values ($1)', [n]))).toMatch(/rodadas_numero_check/);
    }
    expect(await motivo(db.query('insert into public.rodadas (numero, especial) values (2701, true)'))).toMatch(/rodadas_numero_check|duplicate/);
    expect(await motivo(db.query('insert into public.rodadas (numero, especial) values (2750, true)'))).toMatch(/rodadas_numero_check/);
    // A sequência dos especiais para antes da faixa de 2027.
    const [s] = (await db.query<{ max: string }>(`select seqmax::text as max from pg_sequence where seqrelid = 'public.rodadas_especiais'::regclass`)).rows;
    expect(s.max).toBe('2700');
  });

  it('as colunas calculadas batem com o crava.ts, e ninguém grava nelas', async () => {
    const { rows } = await db.query<{ numero: number; ano: number; rodada_do_ano: number }>(
      'select numero, ano, rodada_do_ano from public.rodadas where not especial order by numero',
    );
    expect(rows.length).toBeGreaterThanOrEqual(11);
    for (const r of rows) {
      expect({ numero: r.numero, ano: r.ano, rodada: r.rodada_do_ano }).toEqual({
        numero: r.numero,
        ano: anoDaRodada(r.numero),
        rodada: rodadaDoAno(r.numero),
      });
      expect(numeroDaRodada(r.ano, r.rodada_do_ano)).toBe(r.numero);
    }
    expect(numeroDaRodada(2027, 1)).toBe(2701);
    expect(numeroDaRodada(2026, 32)).toBe(32);
    expect(anoDaRodada(1001)).toBeNull();
    expect(await motivo(db.query('insert into public.rodadas (numero, ano) values (2702, 2026)'))).toMatch(/generated|ano/);
    expect(await motivo(db.query('update public.rodadas set ano = 2026 where numero = 2701'))).toMatch(/generated|ano/);
  });

  it('o celular lê o ano e não escreve em rodadas', async () => {
    const ana = await torcedor('bahia');
    expect(await como('anon', null, 'select ano, rodada_do_ano from public.rodadas where numero = 2701')).toEqual([{ ano: 2027, rodada_do_ano: 1 }]);
    expect(await motivo(celular(ana, 'insert into public.rodadas (numero) values (2705)'))).toMatch(/permission denied/);
    expect(await motivo(celular(ana, `update public.config_crava set valor = 2030 where chave = 'ano_brasileirao'`))).toMatch(/permission denied/);
  });

  it('resultados da temporada: a mesma rodada em dois anos', async () => {
    await db.query(
      `insert into public.resultados_temporada (api_id, ano, rodada, mandante_id, visitante_id, inicio, gols_mandante, gols_visitante)
       values (9001, 2026, 1, 'bahia', 'remo', '2026-04-11 19:00-03', 1, 0), (9002, 2027, 1, 'bahia', 'remo', '2027-01-27 19:00-03', 0, 3)`,
    );
    const r = await como<{ gols_visitante: number }>('anon', null, 'select gols_visitante from public.resultados_temporada where ano = 2027');
    expect(r).toEqual([{ gols_visitante: 3 }]);
    expect(
      await motivo(
        db.query(
          `insert into public.resultados_temporada (api_id, ano, rodada, mandante_id, visitante_id, inicio, gols_mandante, gols_visitante)
           values (9003, 27, 1, 'bahia', 'remo', now(), 1, 0)`,
        ),
      ),
    ).toMatch(/ano_check/);
  });
});

describe('a 32ª de 2027 separada da 32ª de 2026', () => {
  let ana: string;
  let beto: string;
  let caio: string;
  let de2026: string;
  let de2027: string;

  beforeAll(async () => {
    db = await bancoDeTeste();
    await valendoDesde(32);
    ana = await torcedor('bahia');
    beto = await torcedor('remo');
    caio = await torcedor('santos');
    de2026 = await jogoDaRodada(32);
    de2027 = await jogoDaRodada(numeroDaRodada(2027, 32));
  }, TEMPO);

  it('cada rodada com os seus palpites e a sua certeza', async () => {
    await palpitar(ana, de2026, 2, 1);
    await palpitar(ana, de2027, 0, 1);
    await palpitar(beto, de2027, 3, 3);
    await palpitar(caio, de2026, 0, 4);
    await certeza(ana, 32, de2026);
    await certeza(ana, 2732, de2027);
    // A certeza de uma rodada não aceita o jogo da outra.
    expect(await motivo(certeza(beto, 32, de2027))).toMatch(/row-level security/);
    expect(await motivo(certeza(beto, 2732, de2026))).toMatch(/row-level security/);
    const { rows } = await db.query<{ rodada: number; jogo_id: string }>('select rodada, jogo_id from public.certezas where torcedor_id = $1 order by rodada', [ana]);
    expect(rows).toEqual([
      { rodada: 32, jogo_id: de2026 },
      { rodada: 2732, jogo_id: de2027 },
    ]);
  });

  it('confirmar a de 2027 não mexe nos pontos da de 2026 (e vice-versa)', async () => {
    expect(await confirmar(de2026, 2, 1)).toBe(1); // Ana: exato com certeza = 40; Caio errou
    expect(await pontosDoJogo(de2026)).toBe(40);
    expect(await confirmar(de2027, 0, 1)).toBe(1); // Ana: 40; Beto errou
    expect(await pontosDoJogo(de2026)).toBe(40);
    expect(await pontosDoJogo(de2027)).toBe(40);
    // Confirmar de novo, nas duas, não grava nada.
    expect(await distribuir(32)).toBe(0);
    expect(await distribuir(2732)).toBe(0);
    // Corrigir a de 2027 grava só o ajuste dela.
    expect(await confirmar(de2027, 0, 2)).toBe(1); // Ana: só o vencedor com certeza = 20
    expect(await pontosDoJogo(de2027)).toBe(20);
    expect(await pontosDoJogo(de2026)).toBe(40);
    const { rows } = await db.query<{ rodada: number; s: number }>('select rodada, sum(pontos)::int as s from public.crava_pontos group by 1 order by 1');
    expect(rows).toEqual([
      { rodada: 32, s: 40 },
      { rodada: 2732, s: 20 },
    ]);
  });

  it('como a torcida cravou: só os jogos da rodada pedida', async () => {
    const de = async (n: number) => (await como<{ jogo_id: string }>('anon', null, 'select jogo_id from public.crava_rodada($1::smallint)', [n])).map((l) => l.jogo_id);
    expect(await de(32)).toEqual([de2026]);
    expect(await de(2732)).toEqual([de2027]);
  });

  it('Palpiteiro do Brasileirão por ano: 2027 começa do zero', async () => {
    const totais = async (ano: number | null) =>
      (await servidor<{ torcedor_id: string; total: number }>('select torcedor_id, total from public.crava_totais(null, $1::smallint) order by total desc, torcedor_id', [ano]));
    expect(await totais(2026)).toEqual([
      { torcedor_id: ana, total: 40 },
      { torcedor_id: caio, total: 0 },
    ]);
    expect(await totais(2027)).toEqual([
      { torcedor_id: ana, total: 20 },
      { torcedor_id: beto, total: 0 },
    ]);
    expect(await totais(2028)).toEqual([]);
    // Sem o ano: o mais recente com jogo confirmado.
    expect(await totais(null)).toEqual(await totais(2027));
    expect(await servidor('select torcedor_id, total from public.crava_totais(null) order by total desc, torcedor_id')).toEqual(await totais(2027));

    const lider = async (ano: number) =>
      como<{ time_id: string; palpiteiros: number }>('anon', null, 'select time_id, palpiteiros from public.ranking_crava(null, $1::smallint) where palpiteiros > 0 order by posicao', [ano]);
    expect(await lider(2026)).toEqual([
      { time_id: 'bahia', palpiteiros: 1 },
      { time_id: 'santos', palpiteiros: 1 },
    ]);
    expect(await lider(2027)).toEqual([
      { time_id: 'bahia', palpiteiros: 1 },
      { time_id: 'remo', palpiteiros: 1 },
    ]);
    // Chamada antiga (só p_rodada) continua valendo, pela rodada.
    expect(await como<{ time_id: string }>('anon', null, 'select time_id from public.ranking_crava(32::smallint) where palpiteiros > 0 order by posicao')).toEqual([
      { time_id: 'bahia' },
      { time_id: 'santos' },
    ]);
  });

  it('quem tem 0 ponto não ganha posição no Brasileirão; na rodada, sim', async () => {
    const pos = (uid: string, sql: string) => celular<{ posicao: number; total: number; pontos: number }>(uid, sql);
    expect(await pos(ana, 'select * from public.minha_posicao_crava(null, 2026::smallint)')).toEqual([{ posicao: 1, total: 1, pontos: 40 }]);
    expect(await pos(caio, 'select * from public.minha_posicao_crava(null, 2026::smallint)')).toEqual([]);
    expect(await pos(ana, 'select * from public.minha_posicao_crava(null, 2027::smallint)')).toEqual([{ posicao: 1, total: 1, pontos: 20 }]);
    expect(await pos(beto, 'select * from public.minha_posicao_crava(null, 2027::smallint)')).toEqual([]);
    expect(await pos(beto, 'select * from public.minha_posicao_crava(null, 2026::smallint)')).toEqual([]);
    expect(await pos(caio, 'select * from public.minha_posicao_crava(32::smallint)')).toEqual([{ posicao: 2, total: 2, pontos: 0 }]);
    expect(await pos(beto, 'select * from public.minha_posicao_crava(2732::smallint)')).toEqual([{ posicao: 2, total: 2, pontos: 0 }]);
  });

  it('permissões das funções recriadas', async () => {
    expect(await motivo(como('anon', null, 'select * from public.crava_totais(null)'))).toMatch(/permission denied/);
    expect(await motivo(celular(ana, 'select * from public.crava_totais(null, 2026::smallint)'))).toMatch(/permission denied/);
    expect(await motivo(como('anon', null, 'select * from public.minha_posicao_crava(null)'))).toMatch(/permission denied/);
    expect(await motivo(como('anon', null, 'select * from public.ranking_crava()'))).toBe('passou');
  });
});

describe('a virada de ano no ranking da semana', () => {
  let ana: string;
  let j38: string;
  let copa: string;
  let estadual: string;
  let rodada1: string;

  beforeAll(async () => {
    db = await bancoDeTeste();
    await valendoDesde(32);
    ana = await torcedor('gremio');
    // Pré-temporada: a 37ª de 2026 confirmada e pontuada antes do zerar.
    const j37 = await jogoDaRodada(37, 'gremio', 'remo');
    await palpitar(ana, j37, 1, 0);
    await confirmar(j37, 1, 0);
    j38 = await jogoDaRodada(38, 'gremio', 'santos');
    await palpitar(ana, j38, 2, 0);
    // O zerar da pré-temporada apaga os pontos do Palpite e mantém os palpites (scripts/zerar-pre-temporada.sql).
    await db.query('delete from public.crava_pontos');
    copa = await especial('Final da Copa do Brasil', null, 'gremio', 'palmeiras');
    estadual = await especial('Gauchão', 'Semifinal', 'gremio', 'internacional');
    rodada1 = await jogoDaRodada(numeroDaRodada(2027, 1), 'gremio', 'bahia');
    for (const j of [copa, estadual, rodada1]) await palpitar(ana, j, 1, 0);
  }, TEMPO);

  it('depois do zerar, nada de 2026 volta sozinho', async () => {
    expect(await somaNaSemana(ana)).toBe(0);
  });

  it('a 38ª de 2026, confirmada depois do zerar, soma na semana do jogo', async () => {
    await confirmar(j38, 2, 0);
    expect(await somaNaSemana(ana)).toBe(20);
    const { rows } = await db.query<{ semana: Date }>('select semana from public.crava_pontos where jogo_id = $1', [j38]);
    expect(rows.map((r) => new Date(r.semana).toISOString().slice(0, 10))).toEqual([semanaDeAgora()]);
  });

  it('a final da Copa, o especial estadual de 2027 e a 1ª rodada de 2027 somam', async () => {
    await confirmar(copa, 1, 0);
    expect(await somaNaSemana(ana)).toBe(40);
    await confirmar(estadual, 1, 0);
    expect(await somaNaSemana(ana)).toBe(60);
    await confirmar(rodada1, 1, 0);
    expect(await somaNaSemana(ana)).toBe(80);
  });

  it('sem ponto em dobro: confirmar tudo de novo não muda a semana nem o ranking', async () => {
    for (const j of [j38, copa, estadual, rodada1]) expect(await distribuir(await rodadaDe(j))).toBe(0);
    expect(await somaNaSemana(ana)).toBe(80);
    const porJogo = await db.query<{ n: number }>('select count(*)::int as n from public.crava_pontos group by jogo_id');
    expect(porJogo.rows.map((r) => r.n)).toEqual([1, 1, 1, 1]);
    await servidor('select public.recalcular_ranking($1)', [semanaDeAgora()]);
    const r = await db.query<{ soma: number }>(`select soma from public.ranking_semana where semana = $1 and time_id = 'gremio'`, [semanaDeAgora()]);
    expect(r.rows[0].soma).toBe(80);
    // Cada jogo no Palpiteiro do seu ano; os especiais em nenhum.
    const total = async (ano: number) =>
      (await servidor<{ total: number }>('select total from public.crava_totais(null, $1::smallint) where torcedor_id = $2', [ano, ana])).map((l) => l.total);
    expect(await total(2026)).toEqual([20]);
    expect(await total(2027)).toEqual([20]);
  });

  it('modo ensaio (9999): nada soma; a partir de 2701, só 2027 e os especiais', async () => {
    await valendoDesde(ENSAIO);
    expect(await somaNaSemana(ana)).toBe(0);
    await valendoDesde(numeroDaRodada(2027, 1));
    expect(await somaNaSemana(ana)).toBe(60);
    await valendoDesde(38);
    expect(await somaNaSemana(ana)).toBe(80);
    await valendoDesde(32);
  });
});

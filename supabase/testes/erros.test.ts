// Registro de erros do navegador (20261129100000): o fluxo da função `erro` (fluxo.ts) contra o SQL de verdade
// (PGlite). Corte e limpeza da mensagem, agrupamento por dia, limites por aparelho, sem sessão e geral, teto de
// linhas novas no dia, leitura só do #admin (7 dias agrupados), limpeza dos 30 dias nas rotinas do funil, nada de
// pessoa nas tabelas e o celular sem acesso.

import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { bancoDeTeste, longeDaViradaDoMinuto } from './banco';
import { processar, type Servicos } from '../functions/erro/fluxo';
import type { ErroDoNavegador } from '../functions/_shared/jogo/erros';

const SEGREDO = 'segredo-de-teste';
const TEMPO = 120_000;
const TOKEN_BOM = 'token-bom';
const ADMIN = '00000000-0000-4000-8000-0000000e0001';
const JOGADOR = '00000000-0000-4000-8000-0000000e0002';

let db: PGlite;

async function comoServico<T>(fn: () => Promise<T>): Promise<T> {
  await db.exec('set role service_role');
  try {
    return await fn();
  } finally {
    await db.exec('reset role');
  }
}

/** A função de verdade, com o banco de verdade; só o Auth é de mentira (token-bom → a sessão pedida). */
function servicos(sessao = 's-1'): Servicos {
  return {
    async sessaoDoToken(t) {
      return t === TOKEN_BOM ? sessao : null;
    },
    registrar: (chave: string, erro: ErroDoNavegador, semSessao: boolean) =>
      comoServico(async () => {
        const { rows } = await db.query<{ ok: boolean }>('select public.erro_registrar($1, $2::jsonb, $3) as ok', [
          chave,
          JSON.stringify(erro),
          semSessao,
        ]);
        return rows[0].ok;
      }),
    segredo: SEGREDO,
  };
}

const ERRO = { mensagem: "Cannot read properties of undefined (reading 'gols')", tela: 'provaResultado', versao: 'Bx9kQ2aZ', qualidade: 'media', motivo: '', tipo: 'erro' };
const pedido = (e: unknown, t?: string) => JSON.stringify({ t, e });

async function linhas(): Promise<{ mensagem: string; tela: string; qualidade: string; n: number }[]> {
  return (await db.query<{ mensagem: string; tela: string; qualidade: string; n: number }>(
    'select mensagem, tela, qualidade, n from public.erros_contagem order by mensagem, qualidade',
  )).rows;
}

beforeAll(async () => {
  db = await bancoDeTeste();
  await db.query('insert into auth.users (id, is_anonymous) values ($1, false), ($2, true)', [ADMIN, JOGADOR]);
  await db.query('insert into public.administradores (usuario_id) values ($1)', [ADMIN]);
}, TEMPO);

beforeEach(async () => {
  await db.exec('truncate public.erros_contagem, public.erros_limite');
});

describe('erros: gravação', () => {
  it('conta o erro e junta os iguais do dia numa linha, com primeira e última vez', async () => {
    expect(await processar(servicos(), pedido(ERRO, TOKEN_BOM), null)).toBe(true);
    expect(await processar(servicos(), pedido(ERRO, TOKEN_BOM), null)).toBe(true);
    // Outra qualidade é outra linha.
    expect(await processar(servicos(), pedido({ ...ERRO, qualidade: 'leve' }, TOKEN_BOM), null)).toBe(true);
    expect(await linhas()).toEqual([
      { mensagem: ERRO.mensagem, tela: 'provaResultado', qualidade: 'leve', n: 1 },
      { mensagem: ERRO.mensagem, tela: 'provaResultado', qualidade: 'media', n: 2 },
    ]);
    const { rows } = await db.query<{ ok: boolean }>(
      "select primeira <= ultima and dia = public.hoje_brasilia() as ok from public.erros_contagem where qualidade = 'media'",
    );
    expect(rows[0].ok).toBe(true);
  });

  it('a função corta em 300 e limpa de novo a mensagem que chega suja', async () => {
    const suja = `quebrou para ze@x.com em https://torcida.kauewalter.com.br/assets/partida-Bx9kQ2aZ.js?u=1 ${'a'.repeat(1000)}`;
    expect(await processar(servicos(), pedido({ ...ERRO, mensagem: suja }, TOKEN_BOM), null)).toBe(true);
    const [l] = await linhas();
    expect(l.mensagem).toHaveLength(300);
    expect(l.mensagem.startsWith('quebrou para <email> em partida-Bx9kQ2aZ.js aaa')).toBe(true);
  });

  it('o banco corta e confere de novo, mesmo que a função deixe passar', async () => {
    const direto = (e: unknown) =>
      comoServico(async () => (await db.query<{ ok: boolean }>("select public.erro_registrar(repeat('b', 32), $1::jsonb) as ok", [JSON.stringify(e)])).rows[0].ok);
    expect(await direto({ ...ERRO, mensagem: 'x'.repeat(400) })).toBe(true);
    expect((await linhas())[0].mensagem).toHaveLength(300);
    for (const ruim of [
      { ...ERRO, mensagem: '   ' },
      { ...ERRO, tela: 'lance/abc' },
      { ...ERRO, versao: 'x'.repeat(17) },
      { ...ERRO, qualidade: 'ultra' },
      { ...ERRO, motivo: 'com espaço' },
      { ...ERRO, tipo: 'outro' },
      [ERRO],
    ]) {
      expect(await direto(ruim)).toBe(false);
    }
    await expect(comoServico(() => db.query("select public.erro_registrar('curta', '{}'::jsonb)"))).rejects.toThrow(/chave_invalida/);
  });

  it('corpo estranho, grande, fora do formato ou sem como limitar não grava nada', async () => {
    for (const texto of ['', 'não é json', '[]', 'null', pedido({ ...ERRO, tipo: 'x' }, TOKEN_BOM), pedido(ERRO).padEnd(9000, ' ')]) {
      expect(await processar(servicos(), texto, '203.0.113.1')).toBe(false);
    }
    // Sem sessão e sem IP.
    expect(await processar(servicos(), pedido(ERRO), null)).toBe(false);
    expect(await linhas()).toEqual([]);
  });

  it('nenhuma tabela tem coluna de pessoa, IP, endereço ou pilha', async () => {
    const { rows } = await db.query<{ coluna: string }>(
      "select column_name as coluna from information_schema.columns where table_schema = 'public' and table_name in ('erros_contagem', 'erros_limite')",
    );
    const colunas = rows.map((r) => r.coluna).sort();
    expect(colunas).toEqual(['chave', 'criada_sem_sessao', 'dia', 'minuto', 'mensagem', 'motivo', 'n', 'n', 'primeira', 'qualidade', 'tela', 'tipo', 'ultima', 'versao'].sort());
  });
});

describe('erros: limites', () => {
  beforeEach(longeDaViradaDoMinuto);

  it('10 por minuto por aparelho; a sessão vale mais que o IP, e outro aparelho tem o seu', async () => {
    const s = servicos('s-limite');
    let contou = 0;
    for (let i = 0; i < 12; i++) if (await processar(s, pedido(ERRO, TOKEN_BOM), '203.0.113.9')) contou++;
    expect(contou).toBe(10);
    // Mesmo IP, sem sessão: é outra chave.
    expect(await processar(s, pedido(ERRO), '203.0.113.9')).toBe(true);
    expect(await processar(servicos('s-outra'), pedido(ERRO, TOKEN_BOM), '203.0.113.9')).toBe(true);
    expect((await linhas())[0].n).toBe(12);
  });

  it('no minuto seguinte o aparelho volta a contar, e o minuto velho sai pela limpeza do cron', async () => {
    const s = servicos('s-minuto');
    for (let i = 0; i < 10; i++) await processar(s, pedido(ERRO, TOKEN_BOM), null);
    expect(await processar(s, pedido(ERRO, TOKEN_BOM), null)).toBe(false);
    await db.exec("update public.erros_limite set minuto = minuto - interval '1 minute'");
    expect(await processar(s, pedido(ERRO, TOKEN_BOM), null)).toBe(true);
    await db.exec("insert into public.erros_limite (chave, minuto, n) values (repeat('c', 32), date_trunc('minute', now()) - interval '2 minutes', 5)");
    await comoServico(() => db.query('select public.funil_limpar_limite()'));
    const { rows } = await db.query<{ velhos: number; atuais: number }>(
      `select count(*) filter (where minuto < date_trunc('minute', now()))::int as velhos,
              count(*) filter (where minuto = date_trunc('minute', now()))::int as atuais from public.erros_limite`,
    );
    expect(rows[0]).toEqual({ velhos: 0, atuais: 2 });
  });

  it('sem sessão: 200 por minuto somando todos os IPs, e quem tem sessão continua contando', async () => {
    await db.exec("insert into public.erros_limite (chave, minuto, n) values ('*s', date_trunc('minute', now()), 199)");
    expect(await processar(servicos(), pedido(ERRO), '203.0.113.20')).toBe(true);
    expect(await processar(servicos(), pedido(ERRO), '203.0.113.21')).toBe(false);
    expect(await processar(servicos('s-com-sessao'), pedido(ERRO, TOKEN_BOM), '203.0.113.21')).toBe(true);
  });

  it('teto geral de 600 por minuto', async () => {
    await db.exec("insert into public.erros_limite (chave, minuto, n) values ('*', date_trunc('minute', now()), 599)");
    expect(await processar(servicos('s-geral'), pedido(ERRO, TOKEN_BOM), null)).toBe(true);
    expect(await processar(servicos('s-geral-2'), pedido(ERRO, TOKEN_BOM), null)).toBe(false);
  });

  it('no máximo 2000 linhas novas no dia (500 sem sessão): depois disso, só as que já existem somam', async () => {
    await processar(servicos('s-dia'), pedido(ERRO, TOKEN_BOM), null);
    await db.exec(`insert into public.erros_contagem (dia, mensagem, tela, versao, tipo, n)
      select public.hoje_brasilia(), 'inventada ' || g, 'inicio', 'v', 'erro', 1 from generate_series(1, 1999) g`);
    expect(await processar(servicos('s-dia-2'), pedido({ ...ERRO, mensagem: 'mais uma nova' }, TOKEN_BOM), null)).toBe(false);
    expect(await processar(servicos('s-dia-3'), pedido(ERRO, TOKEN_BOM), null)).toBe(true);
    // Sem sessão, o teto de linhas novas é 500.
    await db.exec('truncate public.erros_contagem, public.erros_limite');
    await db.exec(`insert into public.erros_contagem (dia, mensagem, tela, versao, tipo, n, criada_sem_sessao)
      select public.hoje_brasilia(), 'sem sessão ' || g, 'inicio', 'v', 'erro', 1, true from generate_series(1, 500) g`);
    expect(await processar(servicos(), pedido({ ...ERRO, mensagem: 'nova sem sessão' }), '203.0.113.30')).toBe(false);
    expect(await processar(servicos('s-dia-4'), pedido({ ...ERRO, mensagem: 'nova com sessão' }, TOKEN_BOM), null)).toBe(true);
    // A linha que já existe continua somando.
    const existente = { mensagem: 'sem sessão 7', tela: 'inicio', versao: 'v', qualidade: '', motivo: '', tipo: 'erro' };
    expect(await processar(servicos(), pedido(existente), '203.0.113.31')).toBe(true);
    await db.exec('truncate public.erros_contagem');
    await processar(servicos('s-dia-5'), pedido(ERRO, TOKEN_BOM), null);
    await db.exec(`insert into public.erros_contagem (dia, mensagem, tela, versao, tipo, n)
      select public.hoje_brasilia(), 'inventada ' || g, 'inicio', 'v', 'erro', 1 from generate_series(1, 1999) g`);
    await processar(servicos('s-dia-6'), pedido(ERRO, TOKEN_BOM), null);
    const { rows } = await db.query<{ n: number; total: number }>(
      `select (select n from public.erros_contagem where mensagem = $1) as n, count(*)::int as total from public.erros_contagem`,
      [ERRO.mensagem],
    );
    expect(rows[0]).toEqual({ n: 2, total: 2000 });
  });
});

describe('erros: #admin, 30 dias e acesso', () => {
  async function como<T>(uid: string, sql: string): Promise<T[]> {
    await db.query(`select set_config('teste.uid', $1, false)`, [uid]);
    await db.exec('set role authenticated');
    try {
      return (await db.query<T>(sql)).rows;
    } finally {
      await db.exec('reset role');
      await db.query(`select set_config('teste.uid', '', false)`);
    }
  }

  it('o #admin vê os últimos 7 dias agrupados por mensagem, tela, versão e motivo', async () => {
    await db.exec(`insert into public.erros_contagem (dia, mensagem, tela, versao, qualidade, motivo, tipo, n, primeira, ultima) values
      (public.hoje_brasilia(), 'quebrou', 'lance', 'v1', 'leve', '', 'erro', 2, now() - interval '2 hours', now() - interval '1 hour'),
      (public.hoje_brasilia() - 2, 'quebrou', 'lance', 'v1', 'media', '', 'promessa', 3, now() - interval '2 days', now() - interval '2 days'),
      (public.hoje_brasilia() - 6, 'rede caiu', 'prova', 'v1', '', 'rede', 'promessa', 1, now() - interval '6 days', now() - interval '6 days'),
      (public.hoje_brasilia() - 7, 'antigo', 'inicio', 'v0', '', '', 'erro', 9, now() - interval '7 days', now() - interval '7 days')`);
    const rows = await como<{ mensagem: string; tela: string; versao: string; motivo: string; qualidades: string[]; vezes: number; ok: boolean }>(
      ADMIN,
      'select mensagem, tela, versao, motivo, qualidades, vezes, primeira <= ultima as ok from public.erros_recentes()',
    );
    expect(rows).toEqual([
      { mensagem: 'quebrou', tela: 'lance', versao: 'v1', motivo: '', qualidades: ['leve', 'media'], vezes: 5, ok: true },
      { mensagem: 'rede caiu', tela: 'prova', versao: 'v1', motivo: 'rede', qualidades: [], vezes: 1, ok: true },
    ]);
  });

  it('quem não é administrador não lê', async () => {
    await expect(como(JOGADOR, 'select * from public.erros_recentes()')).rejects.toThrow(/sem_permissao/);
    await db.exec('set role anon');
    try {
      await expect(db.query('select * from public.erros_recentes()')).rejects.toThrow(/permission denied/);
    } finally {
      await db.exec('reset role');
    }
  });

  it('a rotina diária do funil apaga os erros com mais de 30 dias', async () => {
    await db.exec(`insert into public.erros_contagem (dia, mensagem, tela, versao, tipo, n) values
      (public.hoje_brasilia() - 30, 'fica', 'inicio', 'v', 'erro', 1),
      (public.hoje_brasilia() - 31, 'sai', 'inicio', 'v', 'erro', 1)`);
    await comoServico(() => db.query('select public.funil_rotina_diaria()'));
    expect((await linhas()).map((l) => l.mensagem)).toEqual(['fica']);
  });

  it('o celular (anon e authenticated) não lê, não grava e não chama as funções de gravação', async () => {
    await processar(servicos(), pedido(ERRO, TOKEN_BOM), null);
    for (const papel of ['anon', 'authenticated']) {
      await db.exec(`set role ${papel}`);
      try {
        for (const t of ['erros_contagem', 'erros_limite']) {
          await expect(db.query(`select * from public.${t}`)).rejects.toThrow(/permission denied/);
          await expect(db.query(`delete from public.${t}`)).rejects.toThrow(/permission denied/);
        }
        await expect(db.query("insert into public.erros_contagem (dia, mensagem, tela, versao, tipo, n) values (current_date, 'x', 'inicio', 'v', 'erro', 1)")).rejects.toThrow(
          /permission denied/,
        );
        await expect(db.query("select public.erro_registrar(repeat('a', 32), '{}'::jsonb)")).rejects.toThrow(/permission denied/);
        await expect(db.query("select public.erro_reservar(repeat('a', 32), now(), 10)")).rejects.toThrow(/permission denied/);
      } finally {
        await db.exec('reset role');
      }
    }
  });
});

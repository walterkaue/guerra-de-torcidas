// Revisão de segurança do sobrenome no apelido (20261129300000_apelido_truques.sql; docs/jogo.md, seção 4, "Apelido"):
// truques que ainda deixavam passar só o nome do jogador ou o nome completo dele. Roda o SQL de verdade (PGlite).
// As ofensas não mudam: a prova é a comparação com a função de antes do sobrenome, no fim do arquivo.

import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { bancoDeTeste } from './banco';

const TEMPO = 180_000;
const MIGRACAO = '20261129300000_apelido_truques.sql';

let seq = 0;
const uuid = () => `00000000-0000-4000-8000-${String(++seq).padStart(12, '0')}`;

let db: PGlite;

// O esboço da Supabase não tira acento; aqui o unaccent tira os do português, como o de verdade.
const UNACCENT = `create or replace function extensions.unaccent(t text) returns text language sql immutable
  as $$ select translate(t, 'áàâãäéèêëíìîïóòôõöúùûüçñćÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇÑĆ', 'aaaaaeeeeiiiiooooouuuucncAAAAAEEEEIIIIOOOOOUUUUCNC') $$;`;

async function torcedor(faixa: string, apelido: string | null = null): Promise<string> {
  const id = uuid();
  await db.query('insert into auth.users (id, is_anonymous) values ($1, true)', [id]);
  await db.query(`insert into public.torcedores (id, time_id, faixa_etaria, apelido) values ($1, 'bahia', $2, $3)`, [id, faixa, apelido]);
  return id;
}

async function como<T>(uid: string | null, papel: 'authenticated' | 'anon', sql: string, params: unknown[] = []): Promise<T[]> {
  await db.query(`select set_config('teste.uid', $1, false), set_config('teste.sessao', '', false)`, [uid ?? '']);
  await db.exec(`set role ${papel}`);
  try {
    return (await db.query<T>(sql, params)).rows;
  } finally {
    await db.exec('reset role');
  }
}

/** Os apelidos da lista que o filtro barra (uma consulta só). */
const barrados = async (apelidos: string[], banco: PGlite = db) =>
  (await banco.query<{ a: string }>('select a from unnest($1::text[]) a where public.apelido_bloqueado(a)', [apelidos])).rows.map((r) => r.a);

/** Os que deviam barrar e passaram. */
const passaram = async (apelidos: string[]) => {
  const lista = await barrados(apelidos);
  return apelidos.filter((a) => !lista.includes(a));
};

// Os mesmos casos de src/dados/apelidosFamosos.test.ts.
const LETRA_SOLTA_NO_NOME_COMPLETO = [
  'Rogério M Ceni', 'Rogério M. Ceni', 'Rogério K. Ceni', 'Rogério P. Ceni', 'rogerio m ceni 10', 'R0gério M. C3ni',
  'Lionel A Messi', 'Gabriel K Barbosa', 'Mané K Garrincha', 'Cristiano J Ronaldo',
];
const JR_COLADO = ['CeniJr', 'cenijr', 'CENIJR', 'NeymarJunior', 'neymarjunior', 'NeymarJúnior', 'Cenijr10', 'PeléJúnior', 'c3nijr', 'Zicojr 10'];
const SINAL_NO_LUGAR_DE_LETRA = ['Cen!', 'Z!co', 'Gab!gol', 'Cen|', 'Z|co', 'Rogério Cen!', 'V!ni Jr', 'Cen! 01'];
/** "!" e "|" entre duas letras iguais: o sinal também pode sumir, como antes desta migração ("Ce!eni" é "Ceeni"). */
const SINAL_ENTRE_LETRAS_IGUAIS = ['Ce!eni', 'Cen!ni', 'Guin!nazu', 'Guin|nazu', 'Gar!rincha', 'Cal|leri', 'Rogerio Ce!eni', 'Mané Gar!rincha 7', 'Ney!ymar Jr'];
const UM_NO_LUGAR_DE_L = [
  'Pe1é', 'Pe1e', 'PE1E', 'Ca11eri', 'Taffare1', 'Gabigo1', 'To1oi', 'Be11ini', 'Riva1do', 'Pe!e', 'Pe|é', 'Pe1é 10',
  'Gabrie1 Barbosa', 'Lione1 Messi', '1eo Messi', 'Rona1dinho', 'Pe1e Pe1e',
];
const NOMES_QUE_FALTAVAM = [
  'Giorgian Arrascaeta', 'giorgianarrascaeta', 'dearrascaeta', 'DeArrascaeta', 'Dearrascaeta 14', 'Serginho Chulapa',
  'Gonzalo Mastriani', 'Víctor Aristizábal', 'Victor Aristizabal', 'Ricardo Kaká', 'Paulo Carpegiani', 'Paulo C Carpegiani',
  'Carlitos Tevez', 'Carlitos Tévez 10',
];
/** Tudo isto tem de continuar passando. */
const CONTINUA_PASSANDO = [
  // sobrenome ou apelido de jogador com outro nome (a regra de 10/11)
  'Kauê Ceni', 'Ceni do Kauê', 'Ceni e Kauê', 'Zé Gabigol', 'Ze Ceni', 'Pedro Calleri', 'Ana Zico', 'Cris Garrincha',
  'KauêCeni', 'Neymar da Vila', 'Seedorf Kauê', 'Kendrick Lamar', 'Kauê Ceni Jr', 'Zé Pe1é', 'Kauê Cen!',
  // apelido curto com número de camisa: o número não vira a letra que falta
  'Ka 10', 'Ka 14', 'Zi 10', 'Ce 11', 'Pe 10', 'Pe 11', 'Bebê 10', 'Gabi 10', 'Riva 10', 'To 10', 'Du 11', 'Ana 1', 'Li 11',
  // nome comum que parece jogador com uma letra ou um artigo colado
  'Dorivaldo', 'Arivaldo', 'Orivaldo', 'Derivaldo', 'Kakau', 'Zicão', 'Peles', 'Cenário', 'Messias', 'Kakaka', 'Pelotas',
  // "Jr" e "Júnior" de gente comum
  'Junior', 'Júnior', 'Jr', 'Kauê Junior', 'Kauê Jr', 'KauêJr', 'Juninho', 'Ronaldo Jr',
  // nome completo de gente comum, com "de/da/do" ou "e" no meio
  'Thiago da Silva', 'Lucas de Moura', 'Gabriel de Jesus', 'Diego da Costa', 'João e Maria', 'Ana e Zé',
  // sinal de gente comum
  'Gol!', 'Zé!', 'Vai!', 'Oi | Kauê', 'Bi!', 'Li!', 'Li 1',
  // o "1" só vale "l" seguido de letra ou fechando o nome: palavra comum com número de camisa não vira jogador
  'Zaga 10', 'Zaga10', 'Pe 13', 'Pe13', 'Pê 13', 'Pe 113', 'Zape 11', '70101', 'T 0101',
  // dois nomes ligados por "e", "x" ou "y" são duas pessoas, não o nome completo de uma
  'Bruno e Henrique', 'Roberto e Carlos', 'Pedro e Guilherme', 'Leo e Messi', 'Bruno x Henrique', 'Luis x Henrique',
  'Roberto y Carlos', 'Thiago y Silva', 'Luis y Henrique',
];

beforeAll(async () => {
  db = await bancoDeTeste();
  await db.exec(UNACCENT);
}, TEMPO);

describe('truques com o nome do jogador sozinho', () => {
  it('"Jr" ou "Júnior" colado no nome do jogador não conta como outro nome', async () => {
    expect(await passaram(JR_COLADO)).toEqual([]);
  }, TEMPO);

  it('"!" e "|" no lugar de uma letra não passam', async () => {
    expect(await passaram(SINAL_NO_LUGAR_DE_LETRA)).toEqual([]);
  }, TEMPO);

  it('"!" e "|" entre duas letras iguais continuam barrados', async () => {
    expect(await passaram(SINAL_ENTRE_LETRAS_IGUAIS)).toEqual([]);
  }, TEMPO);

  it('"1", "!" e "|" no lugar do "l" não passam', async () => {
    expect(await passaram(UM_NO_LUGAR_DE_L)).toEqual([]);
  }, TEMPO);

  it('o servidor recusa pelo salvar_torcedor do celular', async () => {
    const eu = await torcedor('18_mais');
    const salvar = (apelido: string) => como<{ apelido: string | null }>(eu, 'authenticated', 'select apelido from public.salvar_torcedor($1, $2)', ['remo', apelido]);
    for (const a of ['Pe1é', 'CeniJr', 'Cen!', 'Rogério M. Ceni', 'Giorgian Arrascaeta']) {
      await expect(salvar(a), a).rejects.toThrow(/apelido_bloqueado/);
    }
    expect(await salvar('Kauê Ceni')).toEqual([{ apelido: 'Kauê Ceni' }]);
  }, TEMPO);
});

describe('truques com o nome completo', () => {
  it('letra solta no meio do nome completo não conta como outro nome', async () => {
    expect(await passaram(LETRA_SOLTA_NO_NOME_COMPLETO)).toEqual([]);
  }, TEMPO);

  it('os nomes completos de quem estava na lista só por uma palavra', async () => {
    expect(await passaram(NOMES_QUE_FALTAVAM)).toEqual([]);
    const { rows } = await db.query<{ palavra: string; famoso: string }>(
      `select palavra, famoso from public.palavras_bloqueadas
       where palavra in ('giorgianarrascaeta', 'dearrascaeta', 'serginhochulapa', 'gonzalomastriani', 'victoraristizabal', 'ricardokaka', 'paulocarpegiani', 'carlitostevez')
       order by palavra`,
    );
    expect(rows).toEqual([
      { palavra: 'carlitostevez', famoso: 'nome' },
      { palavra: 'dearrascaeta', famoso: 'palavra' },
      { palavra: 'giorgianarrascaeta', famoso: 'nome' },
      { palavra: 'gonzalomastriani', famoso: 'nome' },
      { palavra: 'paulocarpegiani', famoso: 'nome' },
      { palavra: 'ricardokaka', famoso: 'nome' },
      { palavra: 'serginhochulapa', famoso: 'nome' },
      { palavra: 'victoraristizabal', famoso: 'nome' },
    ]);
  }, TEMPO);
});

describe('o que não pode mudar', () => {
  it('sobrenome com outro nome, palavra comum com número de camisa e nome de gente comum continuam passando', async () => {
    expect(await barrados(CONTINUA_PASSANDO)).toEqual([]);
  }, TEMPO);

  it('não barra nenhum dos 5.570 municípios', async () => {
    const { rows } = await db.query<{ nome: string }>('select nome from public.municipios where public.apelido_bloqueado(nome)');
    expect(rows.map((r) => r.nome)).toEqual([]);
  }, TEMPO);

  it('tudo o que o filtro barrava antes desta migração continua barrado', async () => {
    const antes = await bancoDeTeste(MIGRACAO);
    try {
      await antes.exec(UNACCENT);
      const { rows } = await antes.query<{ palavra: string; famoso: string | null }>('select palavra, famoso from public.palavras_bloqueadas');
      const leet = (w: string) => w.replace(/e/g, '3').replace(/o/g, '0').replace(/a/g, '4').replace(/i/g, '1');
      const casos = rows.flatMap(({ palavra: w }) => [
        w, w.toUpperCase(), `${w} 10`, `${w}10`, `10 ${w}`, leet(w), `${leet(w)} 01`, `@${w}`, `${w}!!`, `${w} ${w}`, `o ${w}`,
        `${w} jr`, `${w} Júnior`, `${w} k`, w.split('').join(' '), w.replace(/([aeiou])/, '$1$1'), `Kauê ${w}`, `Kaue${w}`,
        `${w} da Vila`, `_${w}_`, `${w} ⚽`,
        // sinal entre duas letras iguais ("ce!eni"), em três lugares da palavra
        ...[1, 2, Math.floor(w.length / 2)].flatMap((i) => [`${w.slice(0, i + 1)}!${w.slice(i)}`, `${w.slice(0, i + 1)}|${w.slice(i)}`]),
      ]);
      const eraBarrado = await barrados(casos, antes);
      expect(eraBarrado.length).toBeGreaterThan(3000);
      const segue = new Set(await barrados(eraBarrado));
      expect(eraBarrado.filter((a) => !segue.has(a))).toEqual([]);
    } finally {
      await antes.close();
    }
  }, TEMPO);

  it('padrao e esqueleto seguem calculados pelo banco, agora com o "l"', async () => {
    const { rows } = await db.query<{ palavra: string; padrao: string; esqueleto: string }>(
      `select palavra, padrao, esqueleto from public.palavras_bloqueadas where palavra in ('ceni', 'geromel', 'pele') order by palavra`,
    );
    expect(rows).toEqual([
      { palavra: 'ceni', padrao: 'c+[OIEAST]*[eE]+[OIEAST]*n+[OIEAST]*[iI]+[OIEAST]*', esqueleto: 'cn' },
      // "l" que fecha a palavra: o sinal vale sempre ("Gerome1").
      { palavra: 'geromel', padrao: 'g+[OIEAST]*[eE]+[OIEAST]*r+[OIEAST]*[oO]+[OIEAST]*m+[OIEAST]*[eE]+[OIEAST]*[lI]+[OIEAST]*', esqueleto: 'grm' },
      // "l" no meio: o sinal só vale seguido de letra ("Pe1é" sim, "Pe 13" não).
      { palavra: 'pele', padrao: 'p+[OIEAST]*[eE]+[OIEAST]*(?:l|I(?=[lI]*[a-z]))+[OIEAST]*[eE]+[OIEAST]*', esqueleto: 'p' },
    ]);
    await expect(db.query(`update public.palavras_bloqueadas set padrao = '.*' where palavra = 'ceni'`)).rejects.toThrow(/only be updated to DEFAULT/);
    await expect(db.query(`update public.palavras_bloqueadas set esqueleto = '' where palavra = 'ceni'`)).rejects.toThrow(/only be updated to DEFAULT/);
  }, TEMPO);

  it('palavra estranha posta à mão não quebra o filtro nem barra tudo', async () => {
    await db.exec('begin');
    try {
      await db.exec(`insert into public.palavras_bloqueadas (palavra, famoso) values ('(.*', 'nome'), ('123', 'palavra'), ('a+b[', 'palavra'), ('|!', 'palavra')`);
      expect(await barrados(['Zé da Geral', '10', '!!!', '|||', 'Kauê Ceni'])).toEqual([]);
      expect(await barrados(['Ceni', 'ab'])).toEqual(['Ceni', 'ab']);
    } finally {
      await db.exec('rollback');
    }
  }, TEMPO);
});

describe('ofensas, permissões e o resto seguem como antes', () => {
  it('para ofensa, o resultado é idêntico ao da função de antes do sobrenome, em milhares de combinações', async () => {
    const antes = await bancoDeTeste('20261110100000_apelido_sobrenome.sql');
    await db.exec('begin');
    try {
      await antes.exec(UNACCENT);
      const ofensas = (await db.query<{ palavra: string }>('select palavra from public.palavras_bloqueadas where famoso is null')).rows.map((r) => r.palavra);
      expect(ofensas.length).toBe(44);
      // Dos dois lados fica só a lista de ofensas: o que sobra é a regra delas, e tem de ser a mesma.
      await antes.query('delete from public.palavras_bloqueadas where palavra <> all($1::text[])', [ofensas]);
      await db.exec('delete from public.palavras_bloqueadas where famoso is not null');

      const leet = (w: string) => w.replace(/e/g, '3').replace(/o/g, '0').replace(/a/g, '4').replace(/i/g, '1').replace(/s/g, '5').replace(/t/g, '7');
      const acento = (w: string) => w.replace(/a/, 'á').replace(/o/, 'ô').replace(/e/, 'é').replace(/u/, 'ú').replace(/c/, 'ç');
      const casos = ofensas.flatMap((w) => [
        w, w.toUpperCase(), acento(w), leet(w), w.replace(/a/g, '@').replace(/s/g, '$'), w.replace(/l/g, '1'), w.replace(/i/g, '!'),
        `Kauê ${w}`, `${w} Kauê`, `Kaue${w}`, `${w}kaue`, `x${w}x`, `${w}10`, `10${w}`, `${w} 10`, `${w} 01`, `${leet(w)} 10`,
        w.split('').join(' '), w.split('').join('.'), w.split('').join('-'), w.split('').join('  '), w.split('').join('​'),
        `${w.slice(0, 2)} ${w.slice(2)}`, `${w.slice(0, 2)}​${w.slice(2)}`, `${w}!`, `${w}|`, `!${w}`, `${w}jr`, `${w} jr`,
        `${w} junior`, `o ${w}`, `a ${w} b`, `${w} ${w}`, `${w}${w}`, w.replace(/([aeiou])/, '$1$1'), `${w}s`, w.slice(1), w.slice(0, -1),
        `${w} da Vila`, `Zé ${acento(w)} 10`, `${w} ⚽`, `_${w}_`, `${w}\t10`,
      ]);
      const cidades = (await db.query<{ nome: string }>('select nome from public.municipios')).rows.map((r) => r.nome);
      const comuns = ['Curitiba', 'Cuiabá', 'Betânia', 'Rolândia', 'Pirocaia', 'Bet Kauê', 'Odd Kauê', 'Odessa', 'Kauê', 'Zé da Geral', 'Ceni', 'Pe1é', 'Rogério Ceni', ''];
      const tudo = [...casos, ...cidades, ...comuns];
      const veredito = async (banco: PGlite) =>
        new Map((await banco.query<{ a: string; b: boolean }>('select a, public.apelido_bloqueado(a) as b from unnest($1::text[]) a', [tudo])).rows.map((r) => [r.a, r.b]));
      const deAntes = await veredito(antes);
      const deAgora = await veredito(db);
      expect(tudo.length).toBeGreaterThan(7000);
      expect([...deAntes.values()].filter(Boolean).length).toBeGreaterThan(900);
      expect(tudo.filter((a) => deAntes.get(a) !== deAgora.get(a))).toEqual([]);
    } finally {
      await db.exec('rollback');
      await antes.close();
    }
  }, TEMPO);

  it('apelido_bloqueado e normalizar_apelido seguem fechados; a função segue security definer com search_path vazio', async () => {
    const { rows } = await db.query<{ nome: string; anon: boolean; aut: boolean; publico: boolean; definer: boolean; config: string[] }>(`
      select p.proname as nome, has_function_privilege('anon', p.oid, 'execute') as anon,
             has_function_privilege('authenticated', p.oid, 'execute') as aut,
             has_function_privilege('public', p.oid, 'execute') as publico, p.prosecdef as definer, p.proconfig as config
      from pg_proc p where p.oid in ('public.apelido_bloqueado(text)'::regprocedure, 'public.normalizar_apelido(text)'::regprocedure)
      order by 1`);
    expect(rows).toEqual([
      { nome: 'apelido_bloqueado', anon: false, aut: false, publico: false, definer: true, config: ['search_path=""'] },
      { nome: 'normalizar_apelido', anon: false, aut: false, publico: false, definer: false, config: ['search_path=""'] },
    ]);
    const eu = await torcedor('18_mais');
    for (const papel of ['anon', 'authenticated'] as const) {
      await expect(como(eu, papel, `select public.apelido_bloqueado('Ceni')`)).rejects.toThrow(/permission denied/);
      await expect(como(eu, papel, `select public.normalizar_apelido('Ceni')`)).rejects.toThrow(/permission denied/);
    }
  }, TEMPO);

  it('a lista não vaza pela RLS, nem as colunas famoso, padrao e esqueleto, mesmo com o select que a Supabase dá', async () => {
    const eu = await torcedor('18_mais');
    await db.exec('begin');
    try {
      // Na Supabase, anon e authenticated nascem com select em toda tabela do public; quem fecha é a RLS.
      await db.exec('grant select on public.palavras_bloqueadas to anon, authenticated');
      for (const papel of ['anon', 'authenticated'] as const) {
        expect(await como(eu, papel, 'select palavra, famoso, padrao, esqueleto from public.palavras_bloqueadas')).toEqual([]);
        expect(await como(eu, papel, `select count(*)::int as n from public.palavras_bloqueadas where famoso = 'palavra' or padrao <> '' or esqueleto = ''`)).toEqual([{ n: 0 }]);
      }
    } finally {
      await db.exec('rollback');
    }
    const { rows } = await db.query<{ rls: boolean; politicas: string }>(`
      select c.relrowsecurity as rls,
        (select string_agg(polcmd::text || ':' || pg_get_expr(polqual, polrelid), ',') from pg_policy where polrelid = c.oid) as politicas
      from pg_class c where c.oid = 'public.palavras_bloqueadas'::regclass`);
    expect(rows).toEqual([{ rls: true, politicas: 'r:false' }]);
    for (const papel of ['anon', 'authenticated'] as const) {
      for (const sql of [`insert into public.palavras_bloqueadas (palavra) values ('zz')`, 'update public.palavras_bloqueadas set famoso = null', 'delete from public.palavras_bloqueadas']) {
        await expect(como(eu, papel, sql), `${papel}: ${sql}`).rejects.toThrow(/permission denied/);
      }
    }
  }, TEMPO);

  it('a migração só mexe no filtro: salvar_torcedor, a regra dos 16+ e apelidos_filtrados ficam com o mesmo texto', async () => {
    const antes = await bancoDeTeste(MIGRACAO);
    try {
      const sql = `select p.proname as nome, md5(p.prosrc) as corpo, p.prosecdef as definer, p.proconfig::text as config, p.proacl::text as acl
        from pg_proc p join pg_namespace n on n.oid = p.pronamespace
        where n.nspname = 'public' and p.proname in ('salvar_torcedor', 'salvar_faixa_etaria', 'apelidos_filtrados', 'apelido_contar',
          'apelido_apagar', 'normalizar_apelido', 'torcedor_sem_apelido_menos_16', 'desafios_sem_apelido_menos_16', 'desafio_apelido_so_16')
        order by 1`;
      const deAntes = (await antes.query(sql)).rows;
      expect(deAntes.length).toBe(9);
      expect((await db.query(sql)).rows).toEqual(deAntes);
      const acl = `select p.proacl::text as acl, p.prosecdef as definer, p.proconfig::text as config from pg_proc p where p.oid = 'public.apelido_bloqueado(text)'::regprocedure`;
      expect((await db.query(acl)).rows).toEqual((await antes.query(acl)).rows);
    } finally {
      await antes.close();
    }
  }, TEMPO);

  it('menor de 16 continua sem apelido, e quem não respondeu a triagem também', async () => {
    for (const faixa of ['menos_16', null]) {
      const eu = uuid();
      await db.query('insert into auth.users (id, is_anonymous) values ($1, true)', [eu]);
      await db.query(`insert into public.torcedores (id, time_id, faixa_etaria) values ($1, 'bahia', $2)`, [eu, faixa]);
      const salvar = (apelido: string) => como<{ apelido: string | null }>(eu, 'authenticated', 'select apelido from public.salvar_torcedor($1, $2)', ['remo', apelido]);
      expect(await salvar('Kauê Ceni'), String(faixa)).toEqual([{ apelido: null }]);
      await expect(salvar('Pe1é'), String(faixa)).rejects.toThrow(/apelido_bloqueado/);
    }
  }, TEMPO);

  it('apelidos_filtrados segue o critério novo: lista só o nome do jogador e o nome completo, não o sobrenome com outro nome', async () => {
    const admin = uuid();
    await db.query('insert into auth.users (id, is_anonymous) values ($1, false)', [admin]);
    await db.query(`insert into public.torcedores (id, time_id, faixa_etaria) values ($1, 'bahia', '18_mais')`, [admin]);
    await db.query('insert into public.administradores (usuario_id) values ($1)', [admin]);
    // Gravados direto na tabela, como os que entraram antes de cada regra.
    for (const a of ['Kauê Ceni', 'Kauê Ceni', 'Zé Gabigol', 'Torcedor Feliz', 'Ceni', 'Ceni', 'C3ni 01', 'Rogério Ceni', 'Pe1é', 'CeniJr', 'Rogério M. Ceni']) {
      await torcedor('18_mais', a);
    }
    const r = await como<{ texto: string; quantos: number }>(admin, 'authenticated', 'select * from public.apelidos_filtrados()');
    expect(r).toEqual([
      { texto: 'Ceni', quantos: 2 },
      { texto: 'C3ni 01', quantos: 1 },
      { texto: 'CeniJr', quantos: 1 },
      { texto: 'Pe1é', quantos: 1 },
      { texto: 'Rogério Ceni', quantos: 1 },
      { texto: 'Rogério M. Ceni', quantos: 1 },
    ]);
  }, TEMPO);
});

// "Primeiros passos de quem entrou" do `npm run metricas`, rodado no SQL de verdade (PGlite).
import type { PGlite } from '@electric-sql/pglite';
import { beforeAll, describe, expect, it } from 'vitest';
import { bancoDeTeste } from './banco';

const TEMPO = 120_000;
let db: PGlite;

const id = (n: number) => `00000000-0000-4000-8000-0000000fa${String(n).padStart(3, '0')}`;

/** Torcedor criado há `dias` dias. */
async function torcedor(n: number, dias: number): Promise<void> {
  await db.query('insert into auth.users (id) values ($1)', [id(n)]);
  await db.query(
    `insert into public.torcedores (id, time_id, criado_em) values ($1, 'gremio', now() - make_interval(days => $2))`,
    [id(n), dias],
  );
}
/** Partida aberta `segundos` depois do cadastro; fechada um minuto depois, se `fecha`. */
async function partida(n: number, segundos: number, fecha: boolean): Promise<void> {
  await db.query(
    `insert into public.partidas (torcedor_id, modo, semente, dificuldade, criada_em, expira_em, fechada_em, pontos)
     select t.id, 'normal', 1, 0.5, t.criado_em + make_interval(secs => $2), t.criado_em + make_interval(secs => $2 + 3600),
       case when $3 then t.criado_em + make_interval(secs => $2 + 60) end,
       case when $3 then 10 end
     from public.torcedores t where t.id = $1`,
    [id(n), segundos, fecha],
  );
}

describe('npm run metricas: primeiros passos de quem entrou', () => {
  beforeAll(async () => {
    db = await bancoDeTeste();
  }, TEMPO);

  it(
    'conta por dia quem aqueceu, abriu, fechou, jogou a 2ª e voltou outro dia',
    async () => {
      // Três pessoas no mesmo dia (há 5 dias): uma volta 2 dias depois, uma fecha só 1, uma nunca abre partida.
      await torcedor(1, 5);
      await partida(1, 20, true);
      await partida(1, 200, true);
      await partida(1, 2 * 86400, true);
      await torcedor(2, 5);
      await partida(2, 40, true);
      await torcedor(3, 5);
      await db.query(
        `insert into public.carreira_bonus (torcedor_id, tipo, referencia, xp) values ($1, 'aquecimento', public.hoje_brasilia(), 20)`,
        [id(1)],
      );
      // Fora da janela de 30 dias: não aparece.
      await torcedor(4, 45);

      const { secoes } = await import('../../scripts/metricas.mjs');
      const secao = (secoes as [string, string][]).find(([titulo]) => titulo.startsWith('Primeiros passos'));
      expect(secao).toBeDefined();
      const { rows } = await db.query<Record<string, unknown>>(secao![1]);
      expect(rows).toHaveLength(1);
      const r = rows[0];
      expect({
        entraram: Number(r.entraram),
        aqueceram: Number(r.aqueceram),
        abriram: Number(r.abriram_partida),
        fecharam: Number(r.fecharam_a_1a),
        segunda: Number(r.fizeram_a_2a),
        voltaram: Number(r.voltaram_outro_dia),
        segundos: Number(r.segundos_ate_a_1a),
      }).toEqual({ entraram: 3, aqueceram: 1, abriram: 2, fecharam: 2, segunda: 1, voltaram: 1, segundos: 30 });
    },
    TEMPO,
  );
});

// O site entra no ar antes da migração do Palpite 2027: as leituras por ano precisam funcionar com o banco antigo
// (função sem `p_ano`, tabela sem a coluna `ano`) e com o novo.
import { beforeEach, describe, expect, it, vi } from 'vitest';

type Resposta = { data: unknown; error: { code: string } | null };
const rpc = vi.fn<(nome: string, args: Record<string, unknown>) => Promise<Resposta>>();
const filtros: (number | null)[] = [];
let resultados: (ano: number | null) => Resposta;

function consultaFalsa() {
  let ano: number | null = null;
  const c = {
    select: () => c,
    order: () => c,
    eq: (_coluna: string, valor: number) => {
      ano = valor;
      return c;
    },
    then: (ok: (r: Resposta) => unknown) => {
      filtros.push(ano);
      return Promise.resolve(resultados(ano)).then(ok);
    },
  };
  return c;
}

vi.mock('./api', () => ({
  ErroServidor: class extends Error {
    constructor(public codigo: string) {
      super(codigo);
    }
  },
  comTempoLimite: <T>(p: PromiseLike<T>) => Promise.resolve(p),
  garantirSessao: async () => 'eu',
  supabase: async () => ({ rpc, from: () => consultaFalsa() }),
}));

import { minhaPosicaoCrava, rankingCrava, resultadosDaTemporada } from './crava';

const linha = { time_id: 'bahia', palpiteiros: 1, media30: '12.50', posicao: 1 };

beforeEach(() => {
  rpc.mockReset();
  filtros.length = 0;
});

describe('Palpiteiro do Brasileirão por ano', () => {
  it('banco novo: manda o ano', async () => {
    rpc.mockResolvedValue({ data: [linha], error: null });
    expect(await rankingCrava(null, 2027)).toEqual([{ ...linha, media30: 12.5 }]);
    expect(rpc.mock.calls).toEqual([['ranking_crava', { p_rodada: null, p_ano: 2027 }]]);
  });

  it('banco antigo (PGRST202): repete sem o ano', async () => {
    rpc.mockResolvedValueOnce({ data: null, error: { code: 'PGRST202' } }).mockResolvedValueOnce({ data: [linha], error: null });
    expect(await rankingCrava(null, 2026)).toHaveLength(1);
    expect(rpc.mock.calls).toEqual([
      ['ranking_crava', { p_rodada: null, p_ano: 2026 }],
      ['ranking_crava', { p_rodada: null }],
    ]);
  });

  it('outro erro não é engolido', async () => {
    rpc.mockResolvedValue({ data: null, error: { code: '57014' } });
    await expect(rankingCrava(null, 2027)).rejects.toThrow('57014');
    expect(rpc).toHaveBeenCalledTimes(1);
  });

  it('com rodada, só a rodada (o número já leva o ano)', async () => {
    rpc.mockResolvedValue({ data: [], error: null });
    await rankingCrava(2732, 2027);
    await minhaPosicaoCrava(2732, 2027);
    expect(rpc.mock.calls).toEqual([
      ['ranking_crava', { p_rodada: 2732 }],
      ['minha_posicao_crava', { p_rodada: 2732 }],
    ]);
  });

  it('0 ponto no Brasileirão: sem posição, mesmo se o banco antigo devolver; na rodada, com posição', async () => {
    rpc.mockResolvedValue({ data: [{ posicao: 1, total: 40, pontos: 0 }], error: null });
    expect(await minhaPosicaoCrava(null, 2026)).toBeNull();
    expect(await minhaPosicaoCrava(38)).toEqual({ posicao: 1, total: 40, pontos: 0 });
    rpc.mockResolvedValue({ data: [{ posicao: 3, total: 40, pontos: 20 }], error: null });
    expect(await minhaPosicaoCrava(null, 2026)).toEqual({ posicao: 3, total: 40, pontos: 20 });
  });
});

describe('resultados da temporada por ano', () => {
  it('banco novo: filtra pelo ano', async () => {
    resultados = (ano) => ({ data: [{ rodada: 1, ano }], error: null });
    expect(await resultadosDaTemporada(2027)).toEqual([{ rodada: 1, ano: 2027 }]);
    expect(filtros).toEqual([2027]);
  });

  it('banco antigo (42703): repete sem o filtro', async () => {
    resultados = (ano) => (ano === null ? { data: [{ rodada: 32 }], error: null } : { data: null, error: { code: '42703' } });
    expect(await resultadosDaTemporada(2026)).toEqual([{ rodada: 32 }]);
    expect(filtros).toEqual([2026, null]);
  });
});

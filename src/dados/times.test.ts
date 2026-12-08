import { describe, expect, it } from 'vitest';
import { CONTRASTE_ENTRE_TIMES, ID_OUTRO, TIMES, corDoRivalNoDuelo, distanciaDeCor, proTime, rivalDe, timePorId } from './times';

// Tabela da seção 4 do docs/jogo.md.
const TABELA: Record<string, [artigo: 'o' | 'a', rival: string | null]> = {
  'athletico-pr': ['o', 'coritiba'],
  'atletico-mg': ['o', 'cruzeiro'],
  bahia: ['o', 'vitoria'],
  botafogo: ['o', 'flamengo'],
  bragantino: ['o', null],
  chapecoense: ['a', null],
  corinthians: ['o', 'palmeiras'],
  coritiba: ['o', 'athletico-pr'],
  cruzeiro: ['o', 'atletico-mg'],
  flamengo: ['o', 'fluminense'],
  fluminense: ['o', 'flamengo'],
  fortaleza: ['o', null],
  gremio: ['o', 'internacional'],
  internacional: ['o', 'gremio'],
  juventude: ['o', null],
  mirassol: ['o', null],
  novorizontino: ['o', null],
  palmeiras: ['o', 'corinthians'],
  remo: ['o', null],
  santos: ['o', 'corinthians'],
  'sao-paulo': ['o', 'palmeiras'],
  vasco: ['o', 'flamengo'],
  'vila-nova': ['o', null],
  vitoria: ['o', 'bahia'],
};

describe('times', () => {
  it('3ª cor (filete do card) só nos clubes da tabela da seção 4', () => {
    const esperado: Record<string, string> = { bahia: '#ffffff', fluminense: '#ffffff', fortaleza: '#ffffff', gremio: '#ffffff', 'sao-paulo': '#111111' };
    for (const t of TIMES) expect(t.cor3, t.nome).toBe(esperado[t.id]);
  });

  it('ids únicos', () => {
    expect(new Set(TIMES.map((t) => t.id)).size).toBe(TIMES.length);
  });

  it('todo rival aponta para um time que existe (e nunca para si mesmo)', () => {
    for (const t of TIMES) {
      if (t.rival === null) continue;
      expect(timePorId(t.rival), `${t.nome} → ${t.rival}`).toBeDefined();
      expect(t.rival).not.toBe(t.id);
      expect(t.rival).not.toBe(ID_OUTRO);
    }
  });

  it('artigo e rival seguem a tabela do jogo.md', () => {
    const oficiais = TIMES.filter((t) => t.id !== ID_OUTRO);
    expect(oficiais.map((t) => t.id).sort()).toEqual(Object.keys(TABELA).sort());
    for (const t of oficiais) expect([t.artigo, t.rival], t.nome).toEqual(TABELA[t.id]);
  });

  it('"Outro time" não tem rival nem contração', () => {
    const outro = timePorId(ID_OUTRO)!;
    expect(rivalDe(outro)).toBeUndefined();
    expect(proTime(outro)).toBeNull();
  });

  it('contração com o artigo', () => {
    expect(proTime(timePorId('chapecoense')!)).toBe('pra Chapecoense');
    expect(proTime(timePorId('flamengo')!)).toBe('pro Flamengo');
  });
});

describe('cores do duelo da Home', () => {
  it('as duas metades da barra sempre se distinguem, em qualquer par de times', () => {
    for (const eu of TIMES) {
      for (const rival of TIMES) {
        if (eu === rival) continue;
        const cor = corDoRivalNoDuelo(eu.cores[0], rival.cores);
        expect(distanciaDeCor(eu.cores[0], cor), `${eu.id} x ${rival.id}`).toBeGreaterThanOrEqual(CONTRASTE_ENTRE_TIMES);
      }
    }
  });

  it('Flamengo x Fluminense: o grená some no vermelho, então o Flu entra de verde', () => {
    const flu = timePorId('fluminense')!;
    expect(corDoRivalNoDuelo(timePorId('flamengo')!.cores[0], flu.cores)).toBe(flu.cores[1]);
  });
});

import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { calibrar, validarCena } from '../../src/jogo/lances';
import { faixaPorChance } from '../../src/jogo/lances';
import { gerarCatalogo, gerarResumo, lerFaixasUnificadas, lerTodos } from './catalogo.mjs';
import { CANTOS, cenaDoLance, lerLances, validarConjunto, validarLance } from './validar.mjs';

const boa = {
  id: 'sao-paulo-2011-gol-100',
  clube: 'sao-paulo',
  tipo: 'falta',
  titulo: 'A falta da Arena Barueri',
  ficha: '27/03/2011, Paulistão: Rogério Ceni bate a falta da entrada da área, por cima da barreira e no ângulo.',
  pessoas: 'Rogério Ceni',
  competicao: 'Campeonato Paulista',
  data: '2011-03-27',
  adversario: 'Corinthians',
  estadio: 'Arena Barueri',
  bola_x: '-8',
  bola_z: '19',
  barreira: '4',
  barreira_mira_x: '-2',
  goleiro_saida: '',
  canto: 'alto-direita',
  chegada: '',
  chegada_de: '',
  faixa: 'media',
  fonte: 'https://www.gazetaesportiva.com/?p=2712013',
  fonte2: '',
  verificada_em: '',
  status: 'rascunho',
  observacao: '',
};

describe('validarLance', () => {
  it('aceita um lance bem escrito', () => {
    expect(validarLance(boa)).toEqual([]);
  });

  it('nome real só na ficha: título com nome, sobrenome ou camisa é recusado', () => {
    expect(validarLance({ ...boa, titulo: 'O gol 100 do Ceni' })).toContainEqual('título com nome de pessoa: "ceni"');
    expect(validarLance({ ...boa, titulo: 'O gol 100 do Rogério' })).toContainEqual('título com nome de pessoa: "rogerio"');
    expect(validarLance({ ...boa, titulo: 'Gol 100 da camisa 01' })).toContainEqual('título com número de camisa');
    expect(validarLance({ ...boa, titulo: 'A falta do tri, aos 43' })).toEqual([]);
  });

  it('quem está em pessoas precisa estar na ficha', () => {
    expect(validarLance({ ...boa, pessoas: 'Rogério Ceni;Fernandinho' })).toContainEqual('"Fernandinho" está em pessoas mas não na ficha');
  });

  it('recusa id, data, canto e fonte fora da regra', () => {
    expect(validarLance({ ...boa, id: 'sao-paulo-2010-gol-100' }).join()).toMatch(/não bate com clube e ano/);
    expect(validarLance({ ...boa, data: '27/03/2011' }).join()).toMatch(/data/);
    expect(validarLance({ ...boa, canto: 'angulo' }).join()).toMatch(/canto/);
    expect(validarLance({ ...boa, fonte: 'https://pt.wikipedia.org/wiki/x' }).join()).toMatch(/Wikipédia/);
    expect(validarLance({ ...boa, fonte: 'https://blog-qualquer.com/x' }).join()).toMatch(/domínio não aceito/);
    expect(validarLance({ ...boa, status: 'revisada' }).join()).toMatch(/verificada_em/);
  });

  it('falta tem barreira e goleiro na linha; cara a cara não tem barreira', () => {
    expect(validarLance({ ...boa, barreira: '' }).join()).toMatch(/barreira/);
    expect(validarLance({ ...boa, goleiro_saida: '2' }).join()).toMatch(/goleiro fica na linha/);
    expect(validarLance({ ...boa, tipo: 'finalizacao' }).join()).toMatch(/cara a cara não tem barreira/);
  });

  it('cara a cara precisa de "A jogada" sem nome; falta não tem', () => {
    const cara = { ...boa, id: 'sao-paulo-2011-cara', tipo: 'finalizacao', barreira: '', barreira_mira_x: '', goleiro_saida: '2' };
    expect(validarLance(cara).join()).toMatch(/chegada com 0 caracteres/);
    expect(validarLance({ ...cara, chegada: 'Lançamento por cima da defesa.', chegada_de: 'tras' })).toEqual([]);
    expect(validarLance({ ...cara, chegada: 'Lançamento de Ceni por cima da defesa.', chegada_de: 'tras' }).join()).toMatch(/chegada com nome/);
    expect(validarLance({ ...cara, chegada: 'Lançamento por cima da defesa.', chegada_de: 'cima' }).join()).toMatch(/chegada_de/);
    expect(validarLance({ ...boa, chegada: 'Algo qualquer aqui.' }).join()).toMatch(/falta não tem chegada/);
  });

  it('palavras e temas proibidos', () => {
    expect(validarLance({ ...boa, ficha: `${boa.ficha} Valendo a odd da rodada.` }).join()).toMatch(/palavra proibida/);
    expect(validarLance({ ...boa, ficha: `${boa.ficha} Depois da tragédia, o clube voltou.` }).join()).toMatch(/tema fora da regra/);
  });

  it('a cena sai do CSV com a zona do canto', () => {
    expect(cenaDoLance(boa)).toEqual({
      tipo: 'falta',
      bola: { x: -8, z: 19 },
      barreira: { jogadores: 4, miraX: -2 },
      zonaHistorica: CANTOS['alto-direita'],
      faixa: 'media',
    });
  });
});

describe('catálogo em dados/lances', () => {
  const pasta = new URL('../../dados/lances/', import.meta.url);
  const lances = readdirSync(pasta)
    .filter((n) => n.endsWith('.csv'))
    .flatMap((n) => lerLances(readFileSync(new URL(n, pasta), 'utf8')).map((l) => ({ ...l, _arquivo: n })));

  it('tem lances', () => {
    expect(lances.length).toBeGreaterThan(0);
  });

  it('todo lance passa no validador', () => {
    expect(validarConjunto(lances)).toEqual([]);
  });

  it('toda cena é válida para o motor', () => {
    for (const l of lances) expect([l.id, validarCena(cenaDoLance(l))]).toEqual([l.id, []]);
  });

  // Se o motor mudar, a faixa de cada lance pode mudar junto: atualize a coluna faixa com o que o robô diz.
  it('a faixa de cada lance é a que o robô de calibragem calcula', () => {
    for (const l of lances) expect([l.id, calibrar(cenaDoLance(l)).faixa]).toEqual([l.id, l.faixa]);
  }, 120_000); // simula cada lance: ~8 s sozinho, passa dos 30 s com a suíte inteira em paralelo

  it('src/dados/lances.ts está em dia com os CSVs (rode npm run catalogo-lances)', () => {
    const gerado = readFileSync(new URL('../../src/dados/lances.ts', import.meta.url), 'utf8');
    expect(gerado).toBe(gerarCatalogo(lerTodos(), lerFaixasUnificadas()));
  });

  it('faixas dos Lances unificados: uma por lance publicado, pela chance do robô vezes o fator (rode scripts/lances/recalibrar.mjs)', () => {
    const arquivo = JSON.parse(readFileSync(new URL('../../dados/lances/faixas-unificadas.json', import.meta.url), 'utf8'));
    expect(arquivo.fator).toBeGreaterThan(0);
    expect(arquivo.fator).toBeLessThanOrEqual(1.5);
    const publicados = lerTodos().filter((l) => l.status === 'revisada' || l.status === 'ativa');
    expect(Object.keys(arquivo.lances).sort()).toEqual(publicados.map((l) => l.id).sort());
    for (const l of publicados) {
      const f = arquivo.lances[l.id];
      expect([l.id, f.antes]).toEqual([l.id, l.faixa]);
      expect([l.id, f.unificada]).toEqual([l.id, faixaPorChance(f.chancePessoa)]);
      expect(Math.abs(f.chancePessoa - f.chanceRobo * arquivo.fator)).toBeLessThan(0.002);
    }
  });

  it('src/dados/lancesResumo.ts está em dia com os CSVs (rode npm run catalogo-lances)', () => {
    const gerado = readFileSync(new URL('../../src/dados/lancesResumo.ts', import.meta.url), 'utf8');
    expect(gerado).toBe(gerarResumo(lerTodos()));
  });

  it('o resumo conta só lance revisado ou ativo, por clube', () => {
    const [a] = lances;
    const texto = gerarResumo([a, { ...a, id: 'outro' }, { ...a, id: 'rascunho', status: 'rascunho' }]);
    expect(texto).toContain('TOTAL_LANCES = 2;');
    expect(texto).toContain(`{"${a.clube}":2}`);
  });

  it('o catálogo publica só lance revisado ou ativo', () => {
    const publicados = lances.filter((l) => l.status === 'revisada' || l.status === 'ativa').length;
    expect(gerarCatalogo(lances).split('\n').filter((l) => l.startsWith('  {')).length).toBe(publicados);
    expect(gerarCatalogo([{ ...lances[0], status: 'rascunho' }])).not.toMatch(/"id"/);
  });
});

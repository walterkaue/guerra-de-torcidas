import { describe, expect, it } from 'vitest';
import { contarResultado, perguntaCurtiu, RESPOSTAS_CURTIU, resultadosVistos } from './curtiu';

describe('"Curtiu o jogo?" no resultado', () => {
  it('não pergunta na 1ª partida, pergunta na 2ª', () => {
    expect(perguntaCurtiu({ resultados: 1 }, false)).toBe(false);
    expect(perguntaCurtiu({ resultados: 2 }, false)).toBe(true);
  });

  it('quem não viu na 2ª ainda vê nas seguintes', () => {
    expect(perguntaCurtiu({ resultados: 7 }, false)).toBe(true);
  });

  it('uma vez só por aparelho', () => {
    expect(perguntaCurtiu({ resultados: 3, curtiuVisto: true }, false)).toBe(false);
  });

  it('espera o convite da cidade passar (um convite por vez)', () => {
    expect(perguntaCurtiu({ resultados: 2 }, true)).toBe(false);
  });

  it('conta cada resultado, com teto', () => {
    expect(contarResultado({})).toBe(1);
    expect(contarResultado({ resultados: 1 })).toBe(2);
    expect(contarResultado({ resultados: 99 })).toBe(99);
  });

  it('quem já jogava antes desta contagem (já viu o convite da cidade, que sai na 1ª partida) não volta à 1ª', () => {
    expect(resultadosVistos({})).toBe(0);
    expect(resultadosVistos({ cidadeConvite: '2026-12-01' })).toBe(1);
    expect(contarResultado({ cidadeConvite: '2026-12-01' })).toBe(2);
  });

  it('cada resposta cabe no envio do "Achei um erro" (tipo da lista, de 3 a 1000 letras)', () => {
    expect(RESPOSTAS_CURTIU.map((r) => r.rotulo)).toEqual(['Curti', 'Faltou algo', 'Deu problema']);
    for (const r of RESPOSTAS_CURTIU) {
      expect(['bug', 'ideia', 'outro']).toContain(r.tipo);
      expect(r.texto.trim().length).toBeGreaterThanOrEqual(3);
    }
  });

  it('só "Curti" termina no toque; as outras abrem o campo de texto', () => {
    expect(RESPOSTAS_CURTIU.map((r) => r.abreTexto)).toEqual([false, true, true]);
  });
});

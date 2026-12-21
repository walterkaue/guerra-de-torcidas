import { describe, expect, it } from 'vitest';
import { contarResultado, jogoDoFunil, MOTIVOS_PROBLEMA, perguntaCurtiu, RESPOSTAS_CURTIU, resultadosVistos, telaDoCurtiu } from './curtiu';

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

  it('"Faltou algo" abre o campo de texto; "Deu problema" mostra os motivos de um toque', () => {
    expect(RESPOSTAS_CURTIU.map((r) => r.abreTexto)).toEqual([false, true, false]);
    expect(RESPOSTAS_CURTIU.map((r) => !!r.mostraMotivos)).toEqual([false, false, true]);
  });
});

describe('"Deu problema" com mais detalhe (20/12/2026)', () => {
  it('quatro motivos de um toque; só "Outra coisa" abre o campo de texto', () => {
    expect(MOTIVOS_PROBLEMA.map((m) => m.rotulo)).toEqual([
      'Travou ou ficou em branco',
      'Não contou os pontos',
      'Pergunta ou placar errado',
      'Outra coisa',
    ]);
    expect(MOTIVOS_PROBLEMA.map((m) => m.abreTexto)).toEqual([false, false, false, true]);
  });

  it('cada motivo manda um texto fixo curto, que cabe no "Achei um erro"', () => {
    const fixos = MOTIVOS_PROBLEMA.filter((m) => !m.abreTexto);
    expect(fixos.map((m) => m.texto)).toEqual([
      'Curtiu o jogo? Deu problema: travou ou ficou em branco.',
      'Curtiu o jogo? Deu problema: não contou os pontos.',
      'Curtiu o jogo? Deu problema: pergunta ou placar errado.',
    ]);
    for (const m of fixos) expect(m.texto!.length).toBeLessThanOrEqual(1000);
  });

  it('qual jogo, a partir do que o resultado já sabe', () => {
    expect(jogoDoFunil({ tipo: 'resultado', jogo: 'prova' })).toBe('prova');
    expect(jogoDoFunil({ tipo: 'x1_penaltis' })).toBe('penaltis');
    expect(jogoDoFunil({ tipo: 'x1_lances' })).toBe('lances');
    expect(jogoDoFunil({ tipo: 'x1_prova' })).toBe('prova');
  });

  it('a tela leva o jogo e cabe nos 40 caracteres do banco', () => {
    expect(telaDoCurtiu('prova')).toBe('resultado · Prova');
    expect(telaDoCurtiu('penaltis')).toBe('resultado · Pênaltis');
    expect(telaDoCurtiu('lances')).toBe('resultado · Lances');
    expect(telaDoCurtiu('time_do_dia')).toBe('resultado · Time do Dia');
    expect(telaDoCurtiu(null)).toBe('resultado');
    for (const j of ['prova', 'penaltis', 'lances', 'time_do_dia'] as const) expect(telaDoCurtiu(j).length).toBeLessThanOrEqual(40);
  });
});

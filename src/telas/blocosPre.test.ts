import { afterEach, describe, expect, it, vi } from 'vitest';
import { AVISO_PRE_TEMPORADA } from '../jogo/posicao';
import { definirPreTemporada } from '../jogo/preTemporada';

vi.mock('../app', () => ({ esc: (s: string) => s }));
const { cabecalhoTela, seloPre } = await import('./blocos');

afterEach(() => definirPreTemporada(null));

describe('selo da pré-temporada (segue o banco)', () => {
  it('em pré-temporada: o selo com o aviso, como hoje', () => {
    definirPreTemporada(true);
    expect(seloPre()).toContain('class="selo-pre"');
    expect(seloPre()).toContain(AVISO_PRE_TEMPORADA);
    expect(cabecalhoTela({ titulo: 'Ranking' })).toContain('selo-pre');
    expect(cabecalhoTela({ titulo: 'Termos', pre: false })).not.toContain('selo-pre');
  });

  it('fora da pré-temporada (a estreia): nenhum selo, nenhum aviso', () => {
    definirPreTemporada(false);
    expect(seloPre()).toBe('');
    expect(cabecalhoTela({ titulo: 'Ranking' })).not.toContain('selo-pre');
    expect(cabecalhoTela({ titulo: 'Ranking' })).not.toContain(AVISO_PRE_TEMPORADA);
  });

  it('sem resposta do banco: só uma vaga escondida, sem aviso', () => {
    expect(seloPre()).toBe('<span data-selo-pre hidden></span>');
    expect(cabecalhoTela({ titulo: 'Ranking' })).not.toContain(AVISO_PRE_TEMPORADA);
  });
});

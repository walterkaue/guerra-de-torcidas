import { describe, expect, it } from 'vitest';
import { NOTA_DESLIGADO, TEXTO_VAZIO, textoDaLinha, textoDasDatas, textoDeVezes } from './adminErros';

describe('textos do painel de erros', () => {
  it('conta as vezes no singular e no plural', () => {
    expect(textoDeVezes(1)).toBe('1 vez');
    expect(textoDeVezes(7)).toBe('7 vezes');
  });

  it('linha de contexto sem as partes vazias', () => {
    expect(textoDaLinha({ tela: 'lance', versao: 'AbC123', motivo: '', qualidades: ['alta', 'leve'] })).toBe('lance · AbC123 · alta/leve');
    expect(textoDaLinha({ tela: 'inicio', versao: 'desconhecida', motivo: 'sem_rede', qualidades: [] })).toBe(
      'inicio · desconhecida · sem_rede',
    );
  });

  it('datas em pt-BR, sem quebrar com data ruim', () => {
    expect(textoDasDatas({ primeira: 'nao-e-data', ultima: 'x' })).toBe('primeira ? · última ?');
    expect(textoDasDatas({ primeira: '2026-11-20T15:30:00Z', ultima: '2026-11-21T15:30:00Z' })).toMatch(/^primeira \d\d\/11.*· última \d\d\/11/);
  });

  it('textos fixos', () => {
    expect(TEXTO_VAZIO).toBe('Nenhum erro nos últimos 7 dias.');
    expect(NOTA_DESLIGADO).toContain('ERROS_LIGADO');
  });
});

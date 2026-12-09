import { describe, expect, it } from 'vitest';
import { DISPUTAS } from '../dados/disputas';
import { ID_OUTRO } from '../dados/times';
import { chamadaDaDisputa, disputasDoTorcedor, lembrancaDaDisputa, primeiraDisputa, type Disputa } from './disputas';

const disputa = (id: string, clube: string, data: string): Disputa => ({
  id,
  clube,
  titulo: id,
  ficha: `Ficha de ${id}`,
  competicao: 'Copa',
  fase: 'Final',
  data,
  adversario: 'Itália',
  placar: '4 x 3',
});

describe('disputas', () => {
  it('escreve a chamada do jogo', () => {
    const d = disputa('a', 'flamengo', '2018-12-12');
    expect(lembrancaDaDisputa(d)).toBe('Final de 2018: foi 4 x 3.');
    expect(chamadaDaDisputa(d)).toBe('Final de 2018: foi 4 x 3. E hoje?');
  });

  it('o torcedor vê as do time e as da Seleção, da mais nova à mais antiga', () => {
    const catalogo = [
      disputa('fla-velha', 'flamengo', '2001-01-01'),
      disputa('fla-nova', 'flamengo', '2022-01-01'),
      disputa('sel-velha', 'selecao', '1994-07-17'),
      disputa('sel-nova', 'selecao', '2016-08-20'),
      disputa('outro-clube', 'vasco', '2020-01-01'),
    ];
    const { doTime, daSelecao } = disputasDoTorcedor(catalogo, 'flamengo');
    expect(doTime.map((d) => d.id)).toEqual(['fla-nova', 'fla-velha']);
    expect(daSelecao.map((d) => d.id)).toEqual(['sel-nova', 'sel-velha']);
  });

  it('quem é de "Outro time" vê só as da Seleção', () => {
    const { doTime, daSelecao } = disputasDoTorcedor([disputa('sel', 'selecao', '1994-07-17'), disputa('fla', 'flamengo', '2001-01-01')], 'outro');
    expect(doTime).toEqual([]);
    expect(daSelecao).toHaveLength(1);
  });

  describe('1ª disputa do time (o "Jogar agora" de quem ainda não fechou partida de Lances)', () => {
    const catalogo = [
      disputa('sel', 'selecao', '1994-07-17'),
      disputa('fla-1', 'flamengo', '2001-01-01'),
      disputa('fla-2', 'flamengo', '2022-01-01'),
      disputa('vas', 'vasco', '2020-01-01'),
    ];

    it('é a primeira do time na ordem do catálogo (a da lista dos Lances), não a mais nova', () => {
      expect(primeiraDisputa(catalogo, 'flamengo')?.id).toBe('fla-1');
      expect(primeiraDisputa(catalogo, 'vasco')?.id).toBe('vas');
    });

    it('time sem disputa, "Outro time" ou sem time: a primeira do catálogo', () => {
      expect(primeiraDisputa(catalogo, 'mirassol')?.id).toBe('sel');
      expect(primeiraDisputa(catalogo, ID_OUTRO)?.id).toBe('sel');
      expect(primeiraDisputa(catalogo, undefined)?.id).toBe('sel');
    });

    it('catálogo vazio: nenhuma (a partida cai na lista, como sem disputa)', () => {
      expect(primeiraDisputa([], 'flamengo')).toBeUndefined();
    });

    it('no catálogo de verdade, todo time com disputa abre uma dele; os outros, a primeira do catálogo', () => {
      for (const d of DISPUTAS) expect(primeiraDisputa(DISPUTAS, d.clube)?.clube).toBe(d.clube);
      expect(primeiraDisputa(DISPUTAS, ID_OUTRO)).toBe(DISPUTAS[0]);
      expect(primeiraDisputa(DISPUTAS, 'novorizontino')).toBe(DISPUTAS[0]);
    });
  });
});

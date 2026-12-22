import { describe, expect, it } from 'vitest';
import { DISPUTAS } from '../dados/disputas';
import { LANCES } from '../dados/lances';
import { itemDoCatalogo, lanceDaRota, linhaDaPlaca } from './placaDoLance';

describe('placa do lance que veio no link', () => {
  it('segue da escolha do time para a triagem', () => {
    expect(lanceDaRota({ tela: 'times', depois: 'lances', lance: 'flamengo-2019-virada-em-lima' })).toBe('flamengo-2019-virada-em-lima');
    expect(lanceDaRota({ tela: 'triagem', depois: { tela: 'lances', lance: 'flamengo-2019-virada-em-lima' } })).toBe('flamengo-2019-virada-em-lima');
  });

  it('não aparece em desafio (que tem a placa dele) nem fora do link do lance', () => {
    expect(lanceDaRota({ tela: 'triagem', depois: { tela: 'lances', desafio: 'abcdefgh' } })).toBeUndefined();
    expect(lanceDaRota({ tela: 'times', depois: 'lances', desafio: 'abcdefgh' })).toBeUndefined();
    expect(lanceDaRota({ tela: 'triagem', depois: { tela: 'partida', primeira: true } })).toBeUndefined();
    expect(lanceDaRota({ tela: 'times', depois: 'primeiraDisputa', primeira: true })).toBeUndefined();
    expect(lanceDaRota({ tela: 'inicio' })).toBeUndefined();
  });

  it('acha o lance e a disputa; id que saiu do catálogo não vira placa', () => {
    expect(itemDoCatalogo('flamengo-2019-virada-em-lima', LANCES, DISPUTAS)?.titulo).toBe('A virada em Lima');
    expect(itemDoCatalogo(`penaltis:${DISPUTAS[0].id}`, LANCES, DISPUTAS)?.titulo).toBe(DISPUTAS[0].titulo);
    expect(itemDoCatalogo('nao-existe', LANCES, DISPUTAS)).toBeUndefined();
  });

  it('diz o clube e o ano', () => {
    expect(linhaDaPlaca('Flamengo', '2019-11-23')).toBe('Flamengo, 2019. Agora quem bate é você.');
  });
});

import { describe, expect, it } from 'vitest';
import { linhaDoDia } from './placaDoDia';

describe('placa do Time do Dia para quem chega pelo link dele', () => {
  it('segue da escolha do time para a triagem', () => {
    expect(linhaDoDia({ tela: 'times', depois: 'timeDoDia' })).toBe('Um clube secreto, 6 chutes. Seus pontos vão pra torcida que você escolher.');
    expect(linhaDoDia({ tela: 'triagem', depois: { tela: 'timeDoDia' } })).toBe('Um clube secreto, 6 chutes. Já vai começar.');
  });

  it('não aparece em nenhuma outra entrada', () => {
    expect(linhaDoDia({ tela: 'times' })).toBeUndefined();
    expect(linhaDoDia({ tela: 'times', depois: 'primeiraDisputa', primeira: true })).toBeUndefined();
    expect(linhaDoDia({ tela: 'times', depois: 'lances', lance: 'flamengo-2019-virada-em-lima' })).toBeUndefined();
    expect(linhaDoDia({ tela: 'triagem', depois: { tela: 'partida', primeira: true } })).toBeUndefined();
    expect(linhaDoDia({ tela: 'timeDoDia' })).toBeUndefined();
  });

  it('não fala da idade: a triagem é neutra', () => {
    expect(linhaDoDia({ tela: 'triagem', depois: { tela: 'timeDoDia' } })).not.toMatch(/idade|anos|menor|maior/i);
  });
});

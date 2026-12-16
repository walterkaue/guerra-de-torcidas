import { describe, expect, it } from 'vitest';
import { semTeste, testeDoLink } from './modoTeste';

describe('aparelho de teste (?teste no link)', () => {
  it('?teste e ?teste=sim ligam; ?teste=nao desliga', () => {
    expect(testeDoLink('?teste')).toBe(true);
    expect(testeDoLink('?de=ig&teste=sim')).toBe(true);
    expect(testeDoLink('?teste=nao')).toBe(false);
  });

  it('link sem ?teste não muda nada', () => {
    expect(testeDoLink('')).toBeNull();
    expect(testeDoLink('?de=ig&time=gremio')).toBeNull();
  });

  it('valor estranho não muda nada', () => {
    expect(testeDoLink('?teste=talvez')).toBeNull();
  });

  it('some do endereço e deixa o resto como veio', () => {
    expect(semTeste('?de=ig&teste&time=gremio')).toBe('?de=ig&time=gremio');
    expect(semTeste('?teste=nao')).toBe('');
    expect(semTeste('?penaltiFalso&d=abcd2345')).toBe('?penaltiFalso&d=abcd2345');
  });
});

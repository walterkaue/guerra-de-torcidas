import { describe, expect, it } from 'vitest';
import { oQueFazer, pacoteDaPagina } from './versaoNova';

describe('pacote da página', () => {
  it('lê o nome do pacote inicial no HTML publicado', () => {
    expect(pacoteDaPagina('<script type="module" crossorigin src="/assets/index-B_x9-Z1a.js"></script>')).toBe('index-B_x9-Z1a.js');
  });
  it('sem pacote (desenvolvimento, página de erro): null', () => {
    expect(pacoteDaPagina('<script type="module" src="/src/main.ts"></script>')).toBeNull();
    expect(pacoteDaPagina('')).toBeNull();
  });
});

describe('um pedaço de tela não baixou', () => {
  const caso = { aberto: 'index-velho.js', publicado: 'index-novo.js', tela: 'termos' as const };
  it('saiu versão nova: recarrega', () => expect(oQueFazer(caso)).toBe('recarregar'));
  it('a página publicada não respondeu ou é a mesma: é falta de internet', () => {
    expect(oQueFazer({ ...caso, publicado: null })).toBe('semRede');
    expect(oQueFazer({ ...caso, publicado: 'index-velho.js' })).toBe('semRede');
    expect(oQueFazer({ ...caso, aberto: null })).toBe('semRede');
  });
  it('já recarregou por esta versão: avisa, sem entrar em laço', () => {
    expect(oQueFazer({ ...caso, jaRecarregouPor: 'index-novo.js' })).toBe('avisar');
    expect(oQueFazer({ ...caso, jaRecarregouPor: 'index-outro.js' })).toBe('recarregar');
  });
  it('no resultado, quem escolhe a hora de recarregar é a pessoa', () => {
    expect(oQueFazer({ ...caso, tela: 'resultado' })).toBe('avisar');
    expect(oQueFazer({ ...caso, tela: 'provaResultado' })).toBe('avisar');
  });
});

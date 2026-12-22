// A casca da 1ª tela (index.html) é o chute de abertura: pinta e funciona antes do JS, só para quem é novo, e não deixa
// rastro (condição para ele vir antes da pergunta de idade: docs/jogos/contas.md, "Primeiro acesso").
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const script = (id: string): string => new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`).exec(html)?.[1] ?? '';

interface Chute {
  cena(gol: { x: number; y: number } | null): string;
  montar(el: { innerHTML: string }): void;
}

/** Roda os dois scripts com um endereço e um gdt:prefs de mentira; devolve o que a casca pôs no #app. */
function abrir(endereco: string, prefs: string | null | 'bloqueado'): string {
  const app = { innerHTML: '', querySelector: () => no, querySelectorAll: () => [] };
  const no = { addEventListener: () => {} };
  const u = new URL(endereco, 'https://torcida.kauewalter.com.br');
  const guarda = {
    getItem: (k: string) => {
      if (prefs === 'bloqueado') throw new Error('bloqueado');
      return k === 'gdt:prefs' ? prefs : null;
    },
  };
  const janela: { __chute?: Chute } = {};
  new Function('window', script('chute'))(janela);
  new Function('window', 'location', 'localStorage', 'document', script('casca'))(janela, { search: u.search, hash: u.hash }, guarda, { getElementById: () => app });
  return app.innerHTML;
}

describe('casca da 1ª tela: o chute de abertura', () => {
  it('quem é novo já vê a marca, o que fazer e o link dos Termos', () => {
    const tela = abrir('/?de=ig', null);
    expect(tela).toContain('Guerra <span>de Torcidas</span>');
    expect(tela).toContain('Toque no canto do gol');
    expect(tela).toContain('Sem cadastro, sem baixar.');
    expect(tela).toContain('href="#termos"');
    expect(tela).toContain('Termos e privacidade');
  });

  it('vale também com o time no link e com o armazenamento bloqueado', () => {
    expect(abrir('/?time=gremio&de=ig', '{}')).not.toBe('');
    expect(abrir('/', 'bloqueado')).not.toBe('');
  });

  it('quem já joga, ou saiu da conta, não vê', () => {
    expect(abrir('/', JSON.stringify({ time: 'gremio' }))).toBe('');
    expect(abrir('/', JSON.stringify({ saiuDaConta: true }))).toBe('');
  });

  it.each(['/?d=abcd2345', '/?l=abcd2345', '/?p=abcd2345', '/?dia', '/#termos', '/#lance/x'])('link que abre outra tela não mostra o chute: %s', (e) => {
    expect(abrir(e, null)).toBe('');
  });
});

describe('o chute vem antes da idade: não deixa rastro e não mostra nada de 18+', () => {
  const comentarios = /\/\/.*$|\/\*[\s\S]*?\*\//gm;
  const casca = script('chute').replace(comentarios, '');
  const tela = readFileSync(new URL('./chuteDeAbertura.ts', import.meta.url), 'utf8').replace(comentarios, '');

  it.each(['localStorage', 'sessionStorage', 'indexedDB', 'cookie', 'fetch', 'XMLHttpRequest', 'sendBeacon', 'history.', 'prefs', 'contar', 'etapa', 'origem', 'servidor/'])(
    'nem a casca nem a tela usam %s',
    (proibido) => {
      expect(casca).not.toContain(proibido);
      expect(tela).not.toContain(proibido);
    },
  );

  it('sem apoio, Pix, sócio nem aviso na tela', () => {
    expect(abrir('/', null).replace(/<[^>]+>/g, ' ')).not.toMatch(/apoi|pix|s[óo]cio|aviso|18/i);
  });
});

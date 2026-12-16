// A casca da 1ª tela (index.html) pinta antes do JS e é trocada pela escolha do time (telas/times.ts): tem de mostrar a
// mesma pergunta e a mesma dica, e só para quem vai cair nela.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { DICA_DO_PRIMEIRO_ACESSO, PERGUNTA_DO_TIME } from '../jogo/primeiroAcesso';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const codigo = /<script id="casca">([\s\S]*?)<\/script>/.exec(html)?.[1] ?? '';

/** Roda o script da casca com um endereço e um gdt:prefs de mentira; devolve o que ele pôs no #app. */
function abrir(endereco: string, prefs: string | null | 'bloqueado'): string {
  const app = { innerHTML: '' };
  const u = new URL(endereco, 'https://torcida.kauewalter.com.br');
  const guarda = {
    getItem: (k: string) => {
      if (prefs === 'bloqueado') throw new Error('bloqueado');
      return k === 'gdt:prefs' ? prefs : null;
    },
  };
  new Function('location', 'localStorage', 'document', codigo)({ search: u.search, hash: u.hash }, guarda, { getElementById: () => app });
  return app.innerHTML;
}

describe('casca da 1ª tela', () => {
  it('quem é novo já vê a marca, a pergunta e a dica', () => {
    const tela = abrir('/?de=ig', null);
    expect(tela).toContain('Guerra <span>de Torcidas</span>');
    expect(tela).toContain(PERGUNTA_DO_TIME);
    expect(tela).toContain(DICA_DO_PRIMEIRO_ACESSO);
  });

  it('vale também com o time no link e com o armazenamento bloqueado', () => {
    expect(abrir('/?time=gremio&de=ig', '{}')).not.toBe('');
    expect(abrir('/', 'bloqueado')).not.toBe('');
  });

  it('quem já joga não vê a casca (vai ao Início)', () => {
    expect(abrir('/', JSON.stringify({ time: 'gremio' }))).toBe('');
  });

  it.each(['/?d=abcd2345', '/?l=abcd2345', '/?p=abcd2345', '/?dia', '/#termos', '/#lance/x'])('link que abre outra tela não mostra a casca: %s', (e) => {
    expect(abrir(e, null)).toBe('');
  });
});

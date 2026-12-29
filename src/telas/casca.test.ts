// A casca da 1ª tela (index.html) é a moldura do chute de abertura: pinta antes do JS, só para quem é novo, e o chute não
// deixa rastro (condição para ele vir antes da pergunta de idade: docs/jogos/contas.md, "Primeiro acesso").
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
const script = (id: string): string => new RegExp(`<script id="${id}">([\\s\\S]*?)</script>`).exec(html)?.[1] ?? '';

/** Roda os dois scripts com um endereço e um gdt:prefs de mentira; devolve o que a casca pôs no #app. */
function abrir(endereco: string, prefs: string | null | 'bloqueado'): string {
  const app = { innerHTML: '' };
  const u = new URL(endereco, 'https://torcida.kauewalter.com.br');
  const guarda = {
    getItem: (k: string) => {
      if (prefs === 'bloqueado') throw new Error('bloqueado');
      return k === 'gdt:prefs' ? prefs : null;
    },
  };
  const janela: { __chute?: string } = {};
  new Function('window', script('chute'))(janela);
  new Function('window', 'location', 'localStorage', 'document', script('casca'))(janela, { search: u.search, hash: u.hash }, guarda, { getElementById: () => app });
  return app.innerHTML;
}

describe('casca da 1ª tela: o chute de abertura', () => {
  it('quem é novo já vê a marca, o lugar do campo, a saída e o link dos Termos', () => {
    const tela = abrir('/?de=ig', null);
    expect(tela).toContain('Guerra <span>de Torcidas</span>');
    expect(tela).toContain('class="chute-palco"');
    expect(tela).toContain('Entrando em campo…');
    expect(tela).toContain('data-acao="pular"');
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
  const ler = (arquivo: string) => readFileSync(new URL(arquivo, import.meta.url), 'utf8').replace(comentarios, '');
  const tela = ler('./chuteDeAbertura.ts');
  const campo = ler('./chuteCena.ts') + ler('./aquecimento/penalti.ts') + ler('./cena.ts');

  it.each(['localStorage', 'sessionStorage', 'indexedDB', 'cookie', 'fetch', 'XMLHttpRequest', 'sendBeacon', 'history.', 'prefs', 'contar', 'etapa', 'origem', 'servidor/'])(
    'nem a casca, nem a tela, nem o campo usam %s',
    (proibido) => {
      expect(casca).not.toContain(proibido);
      expect(tela).not.toContain(proibido);
      expect(campo).not.toContain(proibido);
    },
  );

  it('sem apoio, Pix, sócio nem aviso na tela', () => {
    expect(abrir('/', null).replace(/<[^>]+>/g, ' ')).not.toMatch(/apoi|pix|s[óo]cio|aviso|18/i);
  });
});

// Com a letra grande do aparelho (130% em 360 px) a marca quebra em duas linhas: a faixa não pode ter altura fixa.
describe('chute de abertura com a letra grande do aparelho', () => {
  const css = readFileSync(new URL('../estilos/chute.css', import.meta.url), 'utf8');
  const regra = (seletor: string): string => css.split(`\n${seletor} {`)[1]?.split('}')[0] ?? '';

  it('a faixa mora na linha do campo, embaixo do cabeçalho, e não numa altura fixa da tela', () => {
    expect(regra('.partida.chute')).toContain('display: grid');
    expect(regra('.chute .instrucao')).toContain('position: relative');
    expect(regra('.chute .instrucao')).toMatch(/grid-area: (.+);/);
    expect(/grid-area: (.+);/.exec(regra('.chute .instrucao'))![1]).toBe(/grid-area: (.+);/.exec(regra('.chute-palco'))![1]);
  });
});

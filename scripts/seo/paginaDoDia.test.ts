// Página do Time do Dia para a busca e os catálogos (docs/jogos/conhecimento.md, "Página para a busca").
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { PONTOS, TENTATIVAS } from '../../src/jogo/timeDoDia';
import { DESCRICAO, TITULO, paginaDoDia } from './paginaDoDia';

const ler = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');
const { arquivo, html } = paginaDoDia(ler('public/sobre/index.html'));
const texto = html.replace(/<style>[\s\S]*?<\/style>|<script[^>]*>[\s\S]*?<\/script>/g, '').replace(/<[^>]+>/g, ' ');
const URL_DA_PAGINA = 'https://torcida.kauewalter.com.br/time-do-dia/';

describe('página do Time do Dia', () => {
  it('sai no endereço do sitemap, e a /sobre/ leva a ela', () => {
    expect(arquivo).toBe('time-do-dia/index.html');
    expect(ler('public/sitemap.xml')).toContain(`<loc>${URL_DA_PAGINA}</loc>`);
    expect(ler('public/sobre/index.html')).toContain('href="/time-do-dia/"');
  });

  it('tem título, descrição e prévia próprios: é o que os catálogos leem', () => {
    expect(html).toContain(`<title>${TITULO}</title>`);
    expect(TITULO.length).toBeLessThanOrEqual(60);
    expect(DESCRICAO.length).toBeLessThanOrEqual(160);
    expect(html).toContain(`<link rel="canonical" href="${URL_DA_PAGINA}" />`);
    expect(html).toMatch(/<meta property="og:title" content="Time do Dia: [^"]+" \/>/);
    expect(html).not.toContain('Joga 30 segundos');
  });

  it('diz a regra que o jogo aplica', () => {
    expect(texto).toContain(`São ${TENTATIVAS} chutes`);
    expect(TITULO).toContain(`${TENTATIVAS} chutes`);
    expect(texto).toContain(`${PONTOS[0]} pontos; no 6º chute, ${PONTOS[TENTATIVAS - 1]}`);
  });

  it('o botão abre o de hoje, sem carregar o jogo nem nada de fora', () => {
    expect(html).toContain('<a class="botao" href="/?dia">Jogar o de hoje</a>');
    expect(html).not.toMatch(/<script[^>]*\ssrc=|\/assets\/|<img|<iframe/);
    expect(Buffer.byteLength(html)).toBeLessThan(30 * 1024);
  });

  it('sem palavra proibida (docs/jogo.md, seção 3), sem "quiz" e sem se passar por clube', () => {
    expect(texto).not.toMatch(/\b(apostas?|apostar|bets?|odds?|cota[çc][ãa]o|banca|bol[ãa]o|green|red|quiz|valendo|pr[êe]mio)\b/i);
    expect(texto).toContain('sem ligação com nenhum clube');
  });
});

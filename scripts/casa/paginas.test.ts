// Páginas da Casa para a busca (docs/casa.md, "Páginas para a busca").
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { CASAS } from '../../src/dados/casa/dados.gerado';
import { SEM_CASA_AINDA } from '../../src/dados/casa/semCasa';
import { TIMES } from '../../src/dados/times';
import { rotuloDasGoleadas } from '../../src/telas/casa/logica';
import { CLUBES_COM_PAGINA, cabecalhoDaPagina, notasJuntas, paginasDaCasa, SEM_LIGACAO } from './paginas';

const ler = (rel: string) => readFileSync(new URL(`../../${rel}`, import.meta.url), 'utf8');
const paginas = paginasDaCasa(ler('public/sobre/index.html'));
const doClube = paginas.filter((p) => p.arquivo !== 'casa/index.html');
const semEstilo = (html: string) => html.replace(/<style>[\s\S]*?<\/style>|<script>[\s\S]*?<\/script>/g, '');
const texto = (html: string) => semEstilo(html).replace(/<[^>]+>/g, ' ');
/** Os endereços das fontes trazem as palavras dos outros sites. */
const semFontes = (html: string) => html.replace(/<details>[\s\S]*?<\/details>/g, '');
const idDe = (arquivo: string) => arquivo.split('/')[1];

describe('quais páginas saem', () => {
  it('uma por clube com Casa, mais o índice; quem ainda não tem Casa fica fora', () => {
    expect(doClube.map((p) => idDe(p.arquivo))).toEqual(Object.keys(CASAS).filter((id) => !SEM_CASA_AINDA.includes(id)).sort((a, b) => TIMES.findIndex((t) => t.id === a) - TIMES.findIndex((t) => t.id === b)));
    expect(doClube.length).toBe(CLUBES_COM_PAGINA.length);
    for (const id of SEM_CASA_AINDA) expect(paginas.some((p) => p.html.includes(`/casa/${id}/`))).toBe(false);
  });

  it('o sitemap tem todas, e nenhuma a mais', () => {
    const noMapa = [...ler('public/sitemap.xml').matchAll(/br\/(casa\/[^<]*)<\/loc>/g)].map((m) => `${m[1]}index.html`);
    expect(noMapa.sort()).toEqual(paginas.map((p) => p.arquivo).sort());
  });

  it('a /sobre/ e o <noscript> da entrada levam à Casa', () => {
    expect(ler('public/sobre/index.html')).toContain('href="/casa/"');
    expect(/<noscript>([\s\S]*?)<\/noscript>/.exec(ler('index.html'))?.[1]).toContain('href="/casa/"');
  });
});

describe.each(paginas.map((p) => [p.arquivo, p.html] as const))('%s', (arquivo, html) => {
  const url = `https://torcida.kauewalter.com.br/${arquivo.replace('index.html', '')}`;
  const titulo = /<title>([^<]*)<\/title>/.exec(html)?.[1] ?? '';
  const descricao = /<meta name="description" content="([^"]*)"/.exec(html)?.[1] ?? '';

  it('cabeçalho de busca completo e dados estruturados só de página e trilha', () => {
    expect(titulo).toMatch(/ \| Guerra de Torcidas, o jogo$/);
    expect(titulo.length).toBeLessThanOrEqual(75);
    expect(descricao).toContain('jogo de futebol grátis');
    expect(descricao.length).toBeLessThanOrEqual(170);
    expect(html).toContain(`<link rel="canonical" href="${url}" />`);
    expect(html).toContain(`<meta property="og:url" content="${url}" />`);
    const dados = JSON.parse(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/.exec(html)![1]);
    expect(dados.map((d: { '@type': string }) => d['@type'])).toEqual(['WebPage', 'BreadcrumbList']);
    expect(dados[1].itemListElement.at(-1).item).toBe(url);
  });

  it('diz que não é do clube, sem jogo, sócio, foto nem imagem', () => {
    expect(texto(html)).toMatch(/Página de torcedor, sem ligação com (o|nenhum) clube\./);
    // O pacote do jogo mora em /assets/. Fora as fontes: o endereço de uma delas (a federação goiana) tem o mesmo trecho.
    expect(semFontes(html)).not.toContain('/assets/');
    expect(html).not.toMatch(/<script[^>]*\ssrc=|"\/assets\//);
    expect(semEstilo(html)).not.toMatch(/<img|<svg|<iframe/);
    expect(texto(semFontes(html))).not.toMatch(/s[óo]cio|escudo|mascote|oficial d[oa] clube/i);
  });

  it('nunca se chama "Casa do <time>": numa página pública, o nome pode parecer do clube', () => {
    // Vale também para o que não aparece: dados estruturados e o assunto do e-mail de erro.
    expect(decodeURIComponent(semFontes(html).replace(/%(?![0-9A-F]{2})/g, ''))).not.toMatch(/\bCasas?\b/);
  });

  it('sem palavra proibida (docs/jogo.md, seção 3) nem "quiz"', () => {
    expect(texto(semFontes(html))).not.toMatch(/\b(apostas?|apostar|bets?|odds?|cota[çc][ãa]o|banca|bol[ãa]o|green|red|quiz)\b/i);
  });
});

describe('o que cada página mostra', () => {
  it('é o que está nos dados revisados', () => {
    for (const p of doClube) {
      const c = CASAS[idDe(p.arquivo)];
      const t = texto(p.html);
      for (const r of [...c.recordes.gols, ...c.recordes.jogos]) expect(t, p.arquivo).toContain(r.valor.toLocaleString('pt-BR'));
      for (const x of c.titulos) expect(t, p.arquivo).toContain(String(x.ano));
      for (const f of c.fontes) expect(p.html, p.arquivo).toContain(f.replace(/&/g, '&amp;'));
      expect(p.html).toContain(`href="/?time=${c.id}"`);
      expect(t).toContain(SEM_LIGACAO);
    }
  });

  it('nome de pessoa só na ficha: nunca em título, descrição, dados estruturados, cabeçalho nem botão', () => {
    for (const p of doClube) {
      const c = CASAS[idDe(p.arquivo)];
      const vitrine = p.html.split('</head>')[0].replace(/<style>[\s\S]*?<\/style>/, '') + (p.html.match(/<(h1|h2|a class="botao"|p class="abertura")[\s\S]*?<\/(h1|h2|a|p)>/g) ?? []).join(' ');
      for (const r of [...c.recordes.gols, ...c.recordes.jogos]) expect(vitrine, `${p.arquivo}: ${r.nome}`).not.toMatch(new RegExp(`(^|[^\\p{L}])${r.nome.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}([^\\p{L}]|$)`, 'u'));
    }
  });

  it('o cabeçalho diz o clube e o jogo, e os links levam o nome do clube', () => {
    for (const p of doClube) {
      const t = CLUBES_COM_PAGINA.find((x) => x.id === idDe(p.arquivo))!;
      expect(p.html).toContain(`<h1>${cabecalhoDaPagina(t, CASAS[t.id]!)}</h1>`);
    }
    const botafogo = doClube.find((p) => p.arquivo === 'casa/botafogo/index.html')!.html;
    expect(botafogo).toContain('<h1>Botafogo: títulos e recordes no Guerra de Torcidas</h1>');
    expect(botafogo).toContain('<a href="/casa/flamengo/">Flamengo <span>o rival</span></a>');
    for (const arquivo of ['index.html', 'public/sobre/index.html']) expect(ler(arquivo)).not.toMatch(/Casa d[aeo]s? /);
  });

  it('as goleadas têm o mesmo nome da Casa no jogo ("Goleadas marcantes" em quem não tem lista oficial)', () => {
    const comGoleada = doClube.filter((p) => CASAS[idDe(p.arquivo)].goleadas.length);
    expect(comGoleada.map((p) => idDe(p.arquivo))).toEqual(expect.arrayContaining(['fortaleza', 'vila-nova']));
    for (const p of comGoleada) expect(p.html, p.arquivo).toContain(`<h3>${rotuloDasGoleadas(idDe(p.arquivo))}</h3>`);
  });

  it('bloco sem dado some, e o título não promete recorde que não existe', () => {
    const vitoria = doClube.find((p) => p.arquivo === 'casa/vitoria/index.html')!.html;
    expect(vitoria).not.toContain('Livro de recordes');
    expect(vitoria).toContain('<title>Vitória: títulos e estádio | Guerra de Torcidas, o jogo</title>');
    expect(vitoria).toContain('<h1>Vitória: títulos e estádio no Guerra de Torcidas</h1>');
  });

  it('a mesma nota em vários anos sai uma vez só', () => {
    expect(notasJuntas([{ ano: 1961, nota: 'a' }, { ano: 1962, nota: 'a' }, { ano: 1968, nota: 'b' }, { ano: 1970, nota: '' }])).toEqual([['1961 e 1962', 'a'], ['1968', 'b']]);
  });
});

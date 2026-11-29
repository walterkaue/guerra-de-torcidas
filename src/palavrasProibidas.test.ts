// Zero aposta (docs/jogo.md, seção 3): nenhuma palavra proibida em nenhum texto do jogo.
// Varre todo o código do navegador (telas, frases, cards), o index.html, a /sobre/ e as funções do servidor.
// As exceções nomeiam a aposta justamente para negá-la: o aviso fixo do Crava e, só com a palavra
// "aposta", os Termos (src/dados/termos.md), que são o texto legal e precisam dizê-la; e a divulgação
// do site (descrição do index.html e a página /sobre/), só na negação: "sem aposta" e "É aposta? Não.".

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { AVISO_RESENHA } from './jogo/cravaTela';
import { FRASES, type Frase } from './narrador/frases';

const RAIZ = fileURLToPath(new URL('..', import.meta.url));

/** Seção 3 do jogo.md: aposta, apostar, bet, odd, cotação, banca, bolão valendo, "green", "red". */
const PROIBIDAS = ['aposta', 'apostas', 'apostar', 'bet', 'bets', 'odd', 'odds', 'cotacao', 'cotacoes', 'banca', 'bolao valendo', 'green', 'red'];
/** Narrador, seção 9: no Crava também nada de "valendo", "prêmio" ou "lucro". */
const PROIBIDAS_NO_CRAVA = ['valendo', 'premio', 'premios', 'lucro'];
/** Narrador, seção 10 e jogo.md 7.1: na Prova de Boleiro nada de "prêmio", "milhão" ou "valendo". */
const PROIBIDAS_NA_PROVA = ['valendo', 'premio', 'premios', 'milhao', 'milhoes'];

const normalizar = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

function achar(texto: string, palavras: readonly string[]): string[] {
  const t = normalizar(texto.split(AVISO_RESENHA).join(' '));
  return palavras.filter((p) => new RegExp(`(^|[^a-z0-9])${p.replace(' ', '\\s+')}($|[^a-z0-9])`).test(t));
}

/**
 * Divulgação do site (docs/jogo.md, seção 3): "aposta" só negada, e só em dois lugares. Sai apenas "sem aposta"
 * dentro da descrição de busca (<meta name="description">) e a pergunta "É aposta?" respondida com "Não." na /sobre/;
 * qualquer outro uso (outra tag, "sem apostar", hashtag) continua sendo achado.
 */
const DIVULGACAO = ['index.html', 'public/sobre/index.html'];
function tirarNegacao(html: string): string {
  return normalizar(html)
    .replace(/(<meta name="description" content=")([^"]*)"/g, (_, abre: string, texto: string) => `${abre}${texto.replace(/(^|[^a-z0-9])sem aposta(?![a-z0-9])/g, '$1 ')}"`)
    .replace(/<h3>e aposta\?<\/h3>\s*<p>nao\./g, ' ');
}

function arquivos(pasta: string): string[] {
  return readdirSync(pasta).flatMap((nome) => {
    const caminho = join(pasta, nome);
    if (statSync(caminho).isDirectory()) return arquivos(caminho);
    return /\.(ts|css|html|md)$/.test(nome) && !nome.endsWith('.test.ts') ? [caminho] : [];
  });
}

describe('palavras proibidas (zero aposta)', () => {
  const lista = [
    ...arquivos(join(RAIZ, 'src')),
    ...arquivos(join(RAIZ, 'supabase/functions')),
    join(RAIZ, 'index.html'),
    join(RAIZ, 'public/sobre/index.html'),
  ];

  it('acha a palavra proibida (o teste funciona)', () => {
    expect(achar('Faz sua aposta aqui', PROIBIDAS)).toEqual(['aposta']);
    expect(achar('Melhor COTAÇÃO', PROIBIDAS)).toEqual(['cotacao']);
    expect(achar('bolão  valendo', PROIBIDAS)).toEqual(['bolao valendo']);
    expect(achar('deu green', PROIBIDAS)).toEqual(['green']);
    expect(achar('alfabeto, apostila, redondo, bancada', PROIBIDAS)).toEqual([]);
    expect(achar(AVISO_RESENHA, PROIBIDAS)).toEqual([]);
  });

  it('a exceção da divulgação só deixa passar a negação na descrição e o "É aposta? Não."', () => {
    const descricao = (t: string) => `<meta name="description" content="${t}" />`;
    expect(achar(tirarNegacao(descricao('Grátis. Sem aposta.')), PROIBIDAS)).toEqual([]);
    expect(achar(tirarNegacao('<h3>É aposta?</h3>\n  <p>Não. Ninguém paga.</p>'), PROIBIDAS)).toEqual([]);
    expect(achar(tirarNegacao(descricao('Jogo sem apostar nada')), PROIBIDAS)).toEqual(['apostar']);
    expect(achar(tirarNegacao(descricao('Sem apostas')), PROIBIDAS)).toEqual(['apostas']);
    expect(achar(tirarNegacao('<meta property="og:description" content="Sem aposta." />'), PROIBIDAS)).toEqual(['aposta']);
    expect(achar(tirarNegacao('<p>#semaposta e sem aposta</p>'), PROIBIDAS)).toEqual(['aposta']);
    expect(achar(tirarNegacao('<h3>É aposta?</h3><p>Sim.</p>'), PROIBIDAS)).toEqual(['aposta']);
  });

  it(`nenhum arquivo do jogo usa as palavras proibidas (${lista.length} arquivos)`, () => {
    // Na Casa do [time], os links de fonte não são texto do jogo (o slug de uma matéria pode ter "red-bull-bragantino");
    // o validador da Casa (scripts/casa/validar.mjs) barra link de aposta.
    const semLinks = (a: string, t: string) => (a.replace(/\\/g, '/').endsWith('dados/casa/dados.gerado.ts') ? t.replace(/https?:\/\/[^"\s]+/g, ' ') : t);
    const semNegacao = (a: string, t: string) => (DIVULGACAO.includes(relative(RAIZ, a).replace(/\\/g, '/')) ? tirarNegacao(t) : t);
    const proibidas = (a: string) => (a.replace(/\\/g, '/').endsWith('dados/termos.md') ? PROIBIDAS.filter((p) => p !== 'aposta') : PROIBIDAS);
    const achados = lista.flatMap((a) =>
      achar(semNegacao(a, semLinks(a, readFileSync(a, 'utf8'))), proibidas(a)).map((p) => `${relative(RAIZ, a)}: "${p}"`),
    );
    expect(achados).toEqual([]);
    // Lê ~350 arquivos: sozinho leva menos de 1 s, mas com a máquina ocupada (npm test inteiro, deploy) passou de 5 s.
  }, 30_000);

  it('frases do Crava sem "valendo", "prêmio" ou "lucro"', () => {
    const achados = Object.entries(FRASES)
      .filter(([ev]) => ev.startsWith('crava_'))
      .flatMap(([ev, l]) => (l as readonly Frase[]).flatMap((f) => achar(f.t, PROIBIDAS_NO_CRAVA).map((p) => `${ev}: "${p}" em "${f.t}"`)));
    expect(achados).toEqual([]);
  });

  it('textos da aba Palpites sem "valendo", "prêmio" ou "lucro"', () => {
    const telas = ['src/telas/palpites.ts', 'src/jogo/cravaTela.ts', 'src/jogo/cardCrava.ts'];
    const achados = telas.flatMap((a) =>
      achar(readFileSync(join(RAIZ, a), 'utf8'), PROIBIDAS_NO_CRAVA).map((p) => `${a}: "${p}"`),
    );
    expect(achados).toEqual([]);
  });

  it('Prova de Boleiro sem "prêmio", "milhão" ou "valendo" (frases e telas)', () => {
    const frases = Object.entries(FRASES)
      .filter(([ev]) => ev.startsWith('prova_'))
      .flatMap(([ev, l]) => (l as readonly Frase[]).flatMap((f) => achar(f.t, PROIBIDAS_NA_PROVA).map((p) => `${ev}: "${p}" em "${f.t}"`)));
    const telas = ['src/telas/prova.ts', 'src/telas/provaResultado.ts', 'src/jogo/cardProva.ts', 'src/jogo/prova.ts'];
    const achados = telas.flatMap((a) =>
      achar(readFileSync(join(RAIZ, a), 'utf8'), PROIBIDAS_NA_PROVA).map((p) => `${a}: "${p}"`),
    );
    expect([...frases, ...achados]).toEqual([]);
  });
});

// Páginas estáticas da Casa para a busca (backlog C14; docs/casa.md, "Páginas para a busca"): /casa/ e /casa/<id>/, uma
// por clube com Casa. Saem no build (plugin em vite.config.ts) dos mesmos fatos revisados que o jogo mostra, então nunca
// ficam diferentes dele e nada gerado entra no repositório. Puro: recebe a /sobre/, que é o molde (estilo e aviso de saída).
// Aqui nunca se escreve "Casa do <time>": numa página pública, o nome pode parecer do clube (docs/casa.md, 9.1).

import { CASAS } from '../../src/dados/casa/dados.gerado';
import { temCasa } from '../../src/dados/casa/semCasa';
import type { CasaDoClube, RecordeCasa } from '../../src/dados/casa/tipos';
import { ID_OUTRO, TIMES, corDeTexto, timePorId, type Time } from '../../src/dados/times';
import {
  dataBR,
  dataDosRecordes,
  montarPrateleiras,
  nomeDoEstadio,
  numeroBR,
  rotuloDaFonte,
  rotuloDasGoleadas,
  totalDeTitulos,
} from '../../src/telas/casa/logica';

const SITE = 'https://torcida.kauewalter.com.br/';
const EMAIL_ERRO = 'contato@kauewalter.com.br';
export const SEM_LIGACAO = 'Página de torcedor, sem ligação com o clube.';
const NOTA =
  'Projeto independente e gratuito, sem vínculo com clubes, atletas ou entidades. Nomes e números são fatos históricos, com fonte. Marcas e símbolos oficiais pertencem aos donos.';

const esc = (s: string): string => s.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
const doTime = (t: Time): string => `${t.artigo === 'a' ? 'da' : 'do'} ${t.nome}`;
/** "a, b e c" */
const lista = (itens: string[]): string => (itens.length > 1 ? `${itens.slice(0, -1).join(', ')} e ${itens[itens.length - 1]}` : (itens[0] ?? ''));

/** Clubes com página, na ordem do jogo. */
export const CLUBES_COM_PAGINA: readonly Time[] = TIMES.filter((t) => t.id !== ID_OUTRO && temCasa(t.id) && !!CASAS[t.id]);

const temRecordes = (c: CasaDoClube): boolean => c.recordes.gols.length + c.recordes.jogos.length + c.goleadas.length > 0;

/** "Botafogo: títulos e recordes no Guerra de Torcidas": o clube é o assunto, e o nome do jogo diz de quem é a página. */
export const cabecalhoDaPagina = (t: Time, c: CasaDoClube): string =>
  `${t.nome}: títulos e ${temRecordes(c) ? 'recordes' : 'estádio'} no Guerra de Torcidas`;

const CLUBES_NO_JOGO = 'Clubes no Guerra de Torcidas';

export function tituloDaPagina(t: Time, c: CasaDoClube): string {
  return `${t.nome}: ${lista(['títulos', ...(temRecordes(c) ? ['recordes'] : []), 'estádio'])} | Guerra de Torcidas, o jogo`;
}

export function descricaoDaPagina(t: Time, c: CasaDoClube): string {
  const tem = ['Títulos ano a ano', ...(c.recordes.gols.length ? ['artilheiros'] : []), ...(c.goleadas.length ? ['goleadas'] : []), 'estádio'];
  return `${lista(tem)} ${doTime(t)}, com fonte. No Guerra de Torcidas, jogo de futebol grátis no celular, sem baixar.`;
}

const ESTILO = `
      .clube { position: relative; overflow: hidden; margin: 18px 0 0; padding: 18px 16px 30px; border-radius: 12px; background: var(--c1); color: var(--txt); }
      .clube::after { content: ''; position: absolute; inset: auto 0 0; height: 14px; background: var(--c2); border-top: 3px solid var(--c3); }
      .clube.clara { box-shadow: inset 0 0 0 2px rgba(17, 17, 17, 0.25); }
      .clube h1 { margin: 0 0 6px; }
      .clube p { margin: 0; font-weight: 700; }
      .abertura { margin-top: 16px; }
      dl { display: grid; grid-template-columns: auto 1fr; gap: 6px 14px; margin: 0 0 12px; }
      dt { color: var(--suave); }
      dd { margin: 0; font-weight: 700; }
      .estadio { margin: 0 0 10px; font-weight: 700; font-size: 19px; }
      .trofeus h3 { display: flex; justify-content: space-between; gap: 12px; }
      .trofeus h3 b, .numero { font-family: var(--fonte-placar); font-weight: 400; color: var(--amarelo); }
      .anos { font-variant-numeric: tabular-nums; }
      .nota { margin-top: 4px; color: var(--suave); font-size: 15px; }
      .recordes { margin: 0 0 14px; padding: 0; list-style: none; }
      .recordes li { display: flex; align-items: baseline; gap: 10px; padding: 8px 0; border-top: 1px solid rgba(245, 245, 240, 0.1); }
      .recordes li:first-child { border-top: 0; }
      .recordes .quem { flex: 1; min-width: 0; font-weight: 700; }
      .recordes small { display: block; color: var(--suave); font-size: 15px; font-weight: 400; }
      .numero { font-size: 21px; white-space: nowrap; }
      details summary { min-height: 44px; display: flex; align-items: center; font-weight: 700; cursor: pointer; }
      .fontes { margin: 0 0 12px; padding-left: 18px; overflow-wrap: anywhere; font-size: 15px; }
      .fontes li { padding: 6px 0; }
      .grade { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; margin: 0; padding: 0; list-style: none; }
      .grade a { position: relative; display: flex; align-items: center; min-height: 76px; padding: 0 12px 16px; border-radius: 12px; overflow: hidden; background: var(--c1); color: var(--txt); font-family: var(--fonte-rotulo); font-weight: 700; font-size: 20px; text-decoration: none; text-transform: uppercase; }
      .grade a::after { content: ''; position: absolute; inset: auto 0 0; height: 16px; background: var(--c2); border-top: 3px solid var(--c3); }
      @media (max-width: 340px) { .grade a { font-size: 17px; } }
      @media (min-width: 520px) { .grade { grid-template-columns: repeat(3, minmax(0, 1fr)); } }
    `;

const cores = (t: Time): string => `--c1:${t.cores[0]};--c2:${t.cores[1]};--c3:${t.cor3 ?? t.cores[1]};--txt:${corDeTexto(t.cores[0])}`;
const clara = (t: Time): string => (t.cores[0].toLowerCase() === '#ffffff' ? ' clara' : '');

/** O que a /sobre/ empresta: o estilo e o aviso de saída (o diálogo e o script dele). */
function molde(sobre: string): { estilo: string; saida: string } {
  const estilo = /<style>([\s\S]*?)<\/style>/.exec(sobre)?.[1];
  const saida = /<dialog id="saida"[\s\S]*<\/script>/.exec(sobre)?.[0];
  if (!estilo || !saida) throw new Error('public/sobre/index.html sem o <style> ou sem o aviso de saída: é o molde das páginas da Casa');
  return { estilo, saida };
}

/** O molde de toda página estática gerada: as dos clubes e a do Time do Dia (scripts/seo/paginaDoDia.ts). */
export function pagina(o: {
  sobre: string;
  caminho: string;
  titulo: string;
  descricao: string;
  /** Título e frase de quem recebe o link; sem isto, os do jogo. A imagem é sempre a mesma. */
  previa?: { titulo: string; descricao: string };
  /** De onde a página sai, para o aviso de "não edite aqui". */
  origem?: string;
  trilha: [string, string][];
  corpo: string;
}): string {
  const url = SITE + o.caminho;
  const { estilo, saida } = molde(o.sobre);
  const dados = [
    { '@context': 'https://schema.org', '@type': 'WebPage', name: o.titulo, description: o.descricao, url, inLanguage: 'pt-BR', isPartOf: { '@type': 'WebSite', name: 'Guerra de Torcidas', url: SITE } },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: o.trilha.map(([name, item], i) => ({ '@type': 'ListItem', position: i + 1, name, item })),
    },
  ];
  return `<!doctype html>
<html lang="pt-BR">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#0b3d1f" />
    <title>${esc(o.titulo)}</title>
    <meta name="description" content="${esc(o.descricao)}" />
    <link rel="canonical" href="${url}" />
    <meta property="og:site_name" content="Guerra de Torcidas" />
    <meta property="og:locale" content="pt_BR" />
    <meta property="og:title" content="${esc(o.previa?.titulo ?? 'Guerra de Torcidas: torcida contra torcida')}" />
    <meta property="og:description" content="${esc(o.previa?.descricao ?? 'Joga 30 segundos e bota sua torcida na frente do rival.')}" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content="${url}" />
    <meta property="og:image" content="${SITE}previa.png" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="Campo de futebol visto de cima com uma bola na marca do meio e o título Guerra de Torcidas: jogo de futebol grátis, com pênaltis, faltas e perguntas." />
    <meta name="twitter:card" content="summary_large_image" />
    <script type="application/ld+json">${JSON.stringify(dados).replace(/</g, '\\u003c')}</script>
    <link rel="icon" href="/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/icones/apple-touch-icon.png" />
    <link rel="preload" href="/fontes/anton.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="preload" href="/fontes/barlow-400.woff2" as="font" type="font/woff2" crossorigin />
    <!-- Gerada no build por ${o.origem ?? 'scripts/casa/paginas.ts, dos fatos revisados dos clubes'}. Não edite aqui. -->
    <style>${estilo}${ESTILO}</style>
  </head>
  <body>
    <main>
      <a class="marca" href="/">Guerra de Torcidas</a>
      ${o.corpo}
    </main>

    ${saida}
  </body>
</html>
`;
}

const secao = (id: string, titulo: string, corpo: string): string =>
  corpo ? `<section class="placa" aria-labelledby="${id}">\n        <h2 class="faixa" id="${id}">${titulo}</h2>\n        ${corpo}\n      </section>` : '';

function blocoEstadio(c: CasaDoClube): string {
  const e = c.estadio;
  if (!e) return '';
  const linhas: [string, string][] = [];
  if (e.inauguracao) linhas.push(['Inauguração', dataBR(e.inauguracao)]);
  if (e.capacidade) linhas.push(['Capacidade', `${numeroBR(e.capacidade)} lugares`]);
  if (e.recorde) {
    const r = e.recorde;
    linhas.push(['Recorde do clube aqui', `${numeroBR(r.publico)} ${r.tipo === 'pagante' ? 'pagantes' : 'presentes'}${r.partida ? ` · ${esc(r.partida)}` : ''} · ${dataBR(r.data)}`]);
  }
  return `<p class="estadio">${esc(nomeDoEstadio(e))}</p>
        <dl>${linhas.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`;
}

/** A mesma nota em vários anos sai uma vez só: "1961, 1962 e 1963: Taça Brasil, …". */
export function notasJuntas(notas: readonly { ano: number; nota: string }[]): [string, string][] {
  const porNota = new Map<string, number[]>();
  for (const n of notas) if (n.nota) porNota.set(n.nota, [...(porNota.get(n.nota) ?? []), n.ano]);
  return [...porNota].map(([nota, anos]) => [lista(anos.map(String)), nota]);
}

function blocoTitulos(c: CasaDoClube): string {
  const p = montarPrateleiras(c.titulos);
  if (!p.length) return '';
  return `<ul class="lista trofeus">${p
    .map(
      (x) => `
          <li><h3>${esc(x.nome)} <b>${x.anos.length}</b></h3><p class="anos">${x.anos.join(' · ')}</p>${notasJuntas(x.notas)
            .map(([anos, nota]) => `<p class="nota">${anos}: ${esc(nota)}</p>`)
            .join('')}</li>`,
    )
    .join('')}
        </ul>`;
}

function blocoRecordes(c: CasaDoClube): string {
  if (!temRecordes(c)) return '';
  const pessoas = (titulo: string, itens: readonly RecordeCasa[], unidade: string) =>
    itens.length
      ? `<h3>${titulo}</h3><ol class="recordes">${itens
          .map((r) => `<li><span class="numero">${r.posicao}º</span><span class="quem">${esc(r.nome)}</span><span class="numero">${numeroBR(r.valor)} ${unidade}</span></li>`)
          .join('')}</ol>`
      : '';
  const ate = dataDosRecordes(c.recordes);
  const goleadas = c.goleadas.length
    ? `<h3>${rotuloDasGoleadas(c.id)}</h3><ul class="recordes">${c.goleadas
        .map((g) => `<li><span class="numero">${esc(g.placar)}</span><span class="quem">${esc(g.adversario)}<small>${dataBR(g.data)}${g.competicao ? ` · ${esc(g.competicao)}` : ''}</small></span></li>`)
        .join('')}</ul>`
    : '';
  return `${pessoas('Artilheiros', c.recordes.gols, 'gols')}${pessoas('Mais jogos', c.recordes.jogos, 'jogos')}${ate ? `<p class="nota">Até ${ate}, na contagem do clube.</p>` : ''}${goleadas}`;
}

function paginaDoClube(sobre: string, t: Time, c: CasaDoClube): string {
  const total = totalDeTitulos(montarPrateleiras(c.titulos));
  const rival = t.rival && CLUBES_COM_PAGINA.find((x) => x.id === t.rival);
  const jogar = `Jogar ${t.artigo === 'a' ? 'pela' : 'pelo'} ${t.nome}`;
  const titulo = tituloDaPagina(t, c);
  return pagina({
    sobre,
    caminho: `casa/${t.id}/`,
    titulo,
    descricao: descricaoDaPagina(t, c),
    trilha: [
      ['Guerra de Torcidas', SITE],
      [CLUBES_NO_JOGO, `${SITE}casa/`],
      [t.nome, `${SITE}casa/${t.id}/`],
    ],
    corpo: [
      `<header class="clube${clara(t)}" style="${cores(t)}">
        <h1>${esc(cabecalhoDaPagina(t, c))}</h1>
        <p>Fundad${t.artigo === 'a' ? 'a' : 'o'} em ${dataBR(c.fundacao)} · ${esc(c.cidade)} (${esc(c.uf)})</p>
      </header>`,
      `<p class="abertura">${esc(lista(['Títulos ano a ano', ...(temRecordes(c) ? ['recordes'] : []), 'estádio']))} ${esc(doTime(t))}, em fatos com fonte. No Guerra de Torcidas, um jogo de futebol grátis no navegador do celular, cada ponto que você faz vai pro placar da sua torcida.</p>`,
      `<a class="botao" href="/?time=${t.id}">${esc(jogar)}</a>`,
      secao('estadio', 'Estádio', blocoEstadio(c)),
      secao('titulos', `Sala de troféus: ${total}`, blocoTitulos(c)),
      secao('recordes', 'Livro de recordes', blocoRecordes(c)),
      secao(
        'fontes',
        'Fontes',
        `<p>Dados até ${dataBR(c.dadosAte)}. Achou um erro? <a href="mailto:${EMAIL_ERRO}?subject=${encodeURIComponent(`Erro na página ${doTime(t)}`)}">Conta pra gente</a>.</p>
        <details><summary>Ver fontes (${c.fontes.length})</summary><ul class="fontes">${c.fontes
          .map((f) => `<li><a href="${esc(f)}" rel="noopener noreferrer">${esc(rotuloDaFonte(f))}</a></li>`)
          .join('')}</ul></details>`,
      ),
      secao(
        'mais',
        'Outros clubes',
        `<ul class="links">${rival ? `<li><a href="/casa/${rival.id}/">${esc(rival.nome)} <span>o rival</span></a></li>` : ''}<li><a href="/casa/">Todos os clubes</a></li><li><a href="/sobre/">Como funciona o jogo</a></li><li><a href="/#termos">Termos e privacidade</a></li></ul>`,
      ),
      `<footer><p>${SEM_LIGACAO} ${NOTA}</p><a href="/?time=${t.id}">Ir pro jogo</a></footer>`,
    ]
      .filter(Boolean)
      .join('\n\n      '),
  });
}

function indice(sobre: string): string {
  const semPagina = TIMES.filter((t) => t.id !== ID_OUTRO && !CLUBES_COM_PAGINA.includes(t)).map((t) => t.nome);
  const titulo = 'Títulos, recordes e estádios dos clubes | Guerra de Torcidas, o jogo';
  return pagina({
    sobre,
    caminho: 'casa/',
    titulo,
    descricao: `Estádio, títulos ano a ano e recordes de ${CLUBES_COM_PAGINA.length} clubes brasileiros, em fatos com fonte. No Guerra de Torcidas, jogo de futebol grátis no celular.`,
    trilha: [
      ['Guerra de Torcidas', SITE],
      [CLUBES_NO_JOGO, `${SITE}casa/`],
    ],
    corpo: `<h1>${CLUBES_NO_JOGO}</h1>
      <p class="abertura">Estádio, títulos ano a ano e recordes de cada clube, em fatos com fonte. Escolha o seu, e depois jogue por ele.</p>
      <a class="botao" href="/">Jogar agora</a>

      <section class="placa" aria-labelledby="clubes">
        <h2 class="faixa" id="clubes">Clubes</h2>
        <ul class="grade">${CLUBES_COM_PAGINA.map((t) => `\n          <li><a class="${clara(t).trim()}" href="/casa/${t.id}/" style="${cores(t)}">${esc(t.nome)}</a></li>`).join('')}
        </ul>
        ${semPagina.length ? `<p class="nota">${esc(lista(semPagina))} ainda não ${semPagina.length > 1 ? 'têm' : 'tem'} página.</p>` : ''}
      </section>

      <footer><p>Página de torcedor, sem ligação com nenhum clube. ${NOTA}</p><a href="/sobre/">Como funciona o jogo</a></footer>`,
  });
}

/** Todas as páginas, com o caminho dentro do site publicado. `sobre` é o HTML de public/sobre/index.html. */
export function paginasDaCasa(sobre: string): { arquivo: string; html: string }[] {
  return [
    { arquivo: 'casa/index.html', html: indice(sobre) },
    ...CLUBES_COM_PAGINA.map((t) => ({ arquivo: `casa/${t.id}/index.html`, html: paginaDoClube(sobre, timePorId(t.id)!, CASAS[t.id]!) })),
  ];
}

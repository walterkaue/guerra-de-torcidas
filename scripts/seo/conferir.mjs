// O que o cabeçalho do site precisa ter para a busca e a prévia do link (backlog C13; docs/visual.md,
// "Prévia do link" e "Página /sobre/"). Puro: recebe o HTML e devolve a lista do que falta.
// Usado por scripts/seo/busca.test.ts (o index.html do repositório) e scripts/seo/conferir-build.mjs (o de dist/).

export const SITE = 'https://torcida.kauewalter.com.br/';
export const SOBRE = `${SITE}sobre/`;
export const IMAGEM = `${SITE}previa.png`;
/** A linha que o Kauê pegou no Google Search Console em 29/11/2026. Tem de sair igual no index.html publicado. */
export const VERIFICACAO_GOOGLE = '<meta name="google-site-verification" content="DXIWFLDbRgDoi-hiQlKQhS4YwTC-wGqEcVL_zj4aq8E" />';
export const REDES = [
  'https://www.tiktok.com/@guerra.de.torcida',
  'https://www.instagram.com/guerradetorcidas',
  'https://www.youtube.com/@jogoguerradetorcidas',
];
/** O WhatsApp só lê os primeiros 300 KB do HTML atrás das tags da prévia. */
const TETO_PREVIA = 300 * 1024;

const TEXTOS = {
  index: {
    titulo: 'Guerra de Torcidas: jogo de futebol grátis, pênalti e quiz',
    descricao:
      'Jogo de futebol grátis no celular, sem baixar: pênaltis, faltas e quiz de futebol em partidas rápidas. Cada ponto vai pro placar da sua torcida. Sem aposta.',
    canonical: SITE,
  },
  sobre: {
    titulo: 'Sobre o Guerra de Torcidas: jogo de futebol grátis, sem baixar',
    descricao:
      'Como funciona o Guerra de Torcidas: pênaltis, faltas, quiz de futebol e o Time do Dia. Grátis, sem aposta, sem baixar e sem cadastro.',
    canonical: SOBRE,
  },
};
const OG_TITULO = 'Guerra de Torcidas: torcida contra torcida';
const OG_DESCRICAO = 'Joga 30 segundos e bota sua torcida na frente do rival.';

/** Atributos de cada tag <meta> e <link> do cabeçalho. */
function tags(html, nome) {
  const cabecalho = html.split(/<\/head>/i)[0];
  return [...cabecalho.matchAll(new RegExp(`<${nome}\\b([^>]*)>`, 'gi'))].map((m) =>
    Object.fromEntries([...m[1].matchAll(/([a-z:-]+)="([^"]*)"/gi)].map((a) => [a[1].toLowerCase(), a[2]])),
  );
}

const meta = (html, chave, valor) => tags(html, 'meta').find((t) => t[chave] === valor)?.content;

function conferirCabecalho(html, onde, esperado, urlDaPagina) {
  const problemas = [];
  const igual = (o, achado, quer) => {
    if (achado !== quer) problemas.push(`${onde}: ${o} é ${achado === undefined ? 'ausente' : JSON.stringify(achado)}, devia ser ${JSON.stringify(quer)}`);
  };
  igual('<title>', html.match(/<title>([^<]*)<\/title>/i)?.[1], esperado.titulo);
  igual('description', meta(html, 'name', 'description'), esperado.descricao);
  igual('canonical', tags(html, 'link').find((t) => t.rel === 'canonical')?.href, esperado.canonical);
  igual('og:title', meta(html, 'property', 'og:title'), OG_TITULO);
  igual('og:description', meta(html, 'property', 'og:description'), OG_DESCRICAO);
  igual('og:url', meta(html, 'property', 'og:url'), urlDaPagina);
  igual('og:image', meta(html, 'property', 'og:image'), IMAGEM);
  igual('og:image:width', meta(html, 'property', 'og:image:width'), '1200');
  igual('og:image:height', meta(html, 'property', 'og:image:height'), '630');
  igual('twitter:card', meta(html, 'name', 'twitter:card'), 'summary_large_image');
  if (!meta(html, 'property', 'og:image:alt')) problemas.push(`${onde}: og:image:alt ausente`);
  if (!/<html lang="pt-BR">/.test(html)) problemas.push(`${onde}: <html lang="pt-BR"> ausente`);
  const fimDaPrevia = html.indexOf('og:image:alt');
  if (fimDaPrevia < 0 || Buffer.byteLength(html.slice(0, fimDaPrevia)) > TETO_PREVIA) {
    problemas.push(`${onde}: as tags da prévia não estão nos primeiros 300 KB`);
  }
  return problemas;
}

function conferirJsonLd(html) {
  const blocos = [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];
  if (blocos.length !== 1) return [`index.html: esperava 1 bloco JSON-LD, achei ${blocos.length}`];
  let dados;
  try {
    dados = [JSON.parse(blocos[0][1])].flat();
  } catch (e) {
    return [`index.html: JSON-LD inválido (${e.message})`];
  }
  const problemas = [];
  const site = dados.find((d) => d['@type'] === 'WebSite');
  const jogo = dados.find((d) => d['@type'] === 'VideoGame');
  if (!site || site.name !== 'Guerra de Torcidas' || site.url !== SITE) problemas.push('index.html: JSON-LD sem WebSite com nome e url');
  if (!jogo) return [...problemas, 'index.html: JSON-LD sem VideoGame'];
  const quer = { name: 'Guerra de Torcidas', url: SITE, genre: 'Esporte', gamePlatform: 'Navegador', inLanguage: 'pt-BR' };
  for (const [k, v] of Object.entries(quer)) if (jogo[k] !== v) problemas.push(`index.html: VideoGame.${k} devia ser ${JSON.stringify(v)}`);
  if (!jogo.description) problemas.push('index.html: VideoGame sem description');
  if (jogo.offers?.price !== '0' || jogo.offers?.priceCurrency !== 'BRL') problemas.push('index.html: VideoGame sem preço 0 em BRL');
  if (JSON.stringify(jogo.sameAs) !== JSON.stringify(REDES)) problemas.push('index.html: VideoGame.sameAs sem as 3 contas do jogo');
  // Sem nota, avaliação nem número de jogadores (o Google pune nota inventada).
  const texto = JSON.stringify(dados);
  for (const proibido of ['aggregateRating', 'review', 'numberOfPlayers', 'ratingValue']) {
    if (texto.includes(proibido)) problemas.push(`index.html: JSON-LD com ${proibido}`);
  }
  return problemas;
}

/** Tudo o que falta no index.html e na /sobre/; lista vazia = pronto. */
export function conferirPaginas(index, sobre) {
  const problemas = [
    ...conferirCabecalho(index, 'index.html', TEXTOS.index, SITE),
    ...conferirCabecalho(sobre, 'sobre/index.html', TEXTOS.sobre, SOBRE),
    ...conferirJsonLd(index),
  ];
  if (!index.includes(VERIFICACAO_GOOGLE)) problemas.push('index.html: linha da google-site-verification ausente ou diferente');
  const noscript = index.match(/<noscript>([\s\S]*?)<\/noscript>/)?.[1] ?? '';
  if (!noscript.includes('href="/sobre/"')) problemas.push('index.html: <noscript> sem o link para a /sobre/');
  if ((noscript.match(/[.!?](\s|<)/g) ?? []).length < 2) problemas.push('index.html: <noscript> sem as 2 frases do jogo');
  if (!/href="\/"/.test(sobre)) problemas.push('sobre/index.html: sem o "Jogar agora" para a página inicial');
  if (!sobre.includes('href="/#termos"')) problemas.push('sobre/index.html: sem o link dos Termos');
  for (const rede of REDES) if (!sobre.includes(`href="${rede}"`)) problemas.push(`sobre/index.html: sem o link ${rede}`);
  return problemas;
}

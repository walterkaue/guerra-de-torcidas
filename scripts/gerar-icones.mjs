// Gera o favicon e os ícones PNG do app (PWA) a partir da marca Meio-Campo (public/marca.svg), com o
// Chromium do Playwright, no mesmo jeito de scripts/previa/gerar.mjs. Os arquivos vão no commit.
// Uso: npm run icones   (rode de novo só se a marca mudar)
// Confere sozinho o tamanho de cada PNG. A marca e as molduras: docs/visual.md, "Marca".
import { chromium } from '@playwright/test';
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = new URL('../', import.meta.url);
const caminho = (rel) => fileURLToPath(new URL(rel, raiz));

const marca = readFileSync(caminho('public/marca.svg'), 'utf8').trim();
const CLARO = '#0e4625'; // o gramado de fundo da marca
const ESCURO = '#0b3d1f'; // as faixas
const LINHA = '<line x1="50" y1="0" x2="50" y2="100"';
const CIRCULO = '<circle cx="50" cy="50" r="30"';
if (!marca.includes(LINHA) || !marca.includes(CIRCULO)) throw new Error('public/marca.svg mudou de desenho: ajuste este script');
const linha = marca.slice(marca.indexOf(LINHA)).split('/>')[0] + '/>';
// O círculo central e a bola (com o recorte em círculo das redes), até o fim do desenho.
const meio = marca.slice(marca.indexOf(CIRCULO), marca.lastIndexOf('</svg>'));

const svg = (viewBox, corpo) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${viewBox}">${corpo}</svg>`;

// Favicon: a 16 px as faixas viram borrão; fica o gramado liso, a linha do meio, o círculo e a bola.
const favicon = svg('0 0 100 100', `<rect width="100" height="100" rx="18" fill="${CLARO}"/>${linha}${meio}`);

// Ícone comum (192 e 512): a marca com o canto arredondado; fora dele, transparente.
const comCanto = svg(
  '0 0 100 100',
  `<clipPath id="canto"><rect width="100" height="100" rx="22"/></clipPath><g clip-path="url(#canto)">${marca.replace(/^<svg[^>]*>/, '').replace(/<\/svg>$/, '')}</g>`,
);

// "Maskable": o Android recorta em círculo, gota ou quadrado; a marca ocupa os 80% do meio (zona segura) e
// o gramado, com as faixas e a linha do meio, segue até a borda. 100 unidades da marca = 80% do ícone.
const M = 12.5;
const maskable = svg(
  `${-M} ${-M} ${100 + 2 * M} ${100 + 2 * M}`,
  `<rect x="${-M}" y="${-M}" width="${100 + 2 * M}" height="${100 + 2 * M}" fill="${CLARO}"/>` +
    faixasAte(-M, 100 + M) +
    linha.replace('y1="0"', `y1="${-M}"`).replace('y2="100"', `y2="${100 + M}"`) +
    meio,
);

/** Faixas escuras em 0, 33.3 e 66.7 da marca, repetidas no mesmo passo para cobrir de a até b (x e y). */
function faixasAte(a, b) {
  const passo = 100 / 3;
  let s = '';
  for (let k = Math.floor(a / passo) - 1; k * passo < b; k++) {
    const x = k * passo;
    if (x + 16.7 <= a) continue;
    s += `<rect x="${x.toFixed(1)}" y="${a}" width="16.7" height="${b - a}" fill="${ESCURO}"/>`;
  }
  return s;
}

const ICONES = [
  { nome: 'icone-192.png', lado: 192, desenho: comCanto },
  { nome: 'icone-512.png', lado: 512, desenho: comCanto },
  { nome: 'icone-maskable-512.png', lado: 512, desenho: maskable },
  // iPhone: a marca inteira, quadrado cheio e sem transparência; o sistema arredonda os cantos.
  { nome: 'apple-touch-icon.png', lado: 180, desenho: marca },
];

writeFileSync(caminho('public/favicon.svg'), favicon + '\n');
console.log('public/favicon.svg');

const navegador = await chromium.launch();
try {
  const pagina = await navegador.newPage({ deviceScaleFactor: 1 });
  for (const i of ICONES) {
    await pagina.setViewportSize({ width: i.lado, height: i.lado });
    const html = i.desenho.replace('<svg ', `<svg width="${i.lado}" height="${i.lado}" style="display:block" `);
    await pagina.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${html}</body></html>`);
    const png = await pagina.screenshot({ type: 'png', omitBackground: true, clip: { x: 0, y: 0, width: i.lado, height: i.lado } });
    if (png.readUInt32BE(16) !== i.lado || png.readUInt32BE(20) !== i.lado) throw new Error(`${i.nome} saiu com tamanho errado`);
    writeFileSync(caminho(`public/icones/${i.nome}`), png);
    console.log(`public/icones/${i.nome}: ${i.lado} × ${i.lado}, ${(png.length / 1024).toFixed(1)} KB`);
  }
} finally {
  await navegador.close();
}

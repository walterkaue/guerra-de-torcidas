// Gera public/previa.png (a prévia do link do site, og:image) a partir de scripts/previa/previa.svg,
// com as fontes do jogo (public/fontes), a marca (public/marca.svg) e o Chromium do Playwright. A imagem vai no commit.
// Uso: npm run previa   (rode de novo só se o SVG, a marca ou as fontes mudarem)
// Confere sozinho: 1200 × 630, menos de 300 KB (regra do WhatsApp), todo texto dentro dos 1100 × 530 do meio
// e dentro da placa.
import { chromium } from '@playwright/test';
import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const raiz = new URL('../../', import.meta.url);
const caminho = (rel) => fileURLToPath(new URL(rel, raiz));
const fonte = (nome) => `data:font/woff2;base64,${readFileSync(caminho(`public/fontes/${nome}.woff2`)).toString('base64')}`;

const LARGURA = 1200;
const ALTURA = 630;
const MARGEM = 50; // 1100 × 530 no meio
const TETO_KB = 300;

const svg = readFileSync(caminho('scripts/previa/previa.svg'), 'utf8')
  .replaceAll('FONTE_ANTON', fonte('anton'))
  .replaceAll('FONTE_BARLOW_CONDENSED', fonte('barlow-condensed-700'))
  .replace('href="MARCA"', `href="data:image/svg+xml;base64,${readFileSync(caminho('public/marca.svg')).toString('base64')}"`);

const navegador = await chromium.launch();
try {
  const pagina = await navegador.newPage({ viewport: { width: LARGURA, height: ALTURA }, deviceScaleFactor: 1 });
  await pagina.setContent(`<!doctype html><html><body style="margin:0;background:#0a130e">${svg}</body></html>`);
  await pagina.evaluate(async () => {
    await document.fonts.load("84px 'Anton'");
    await document.fonts.load("700 30px 'Barlow Condensed'");
    await document.fonts.ready;
  });

  const fora = await pagina.evaluate(
    ({ margem, largura, altura }) => {
      const problemas = [];
      if (!document.fonts.check("84px 'Anton'") || !document.fonts.check("700 30px 'Barlow Condensed'")) {
        problemas.push('as fontes do jogo não carregaram');
      }
      if (!document.querySelector('image')?.getBoundingClientRect().width) problemas.push('a marca não apareceu');
      // A caixa de um texto é a da fonte (mais alta que as letras): se ela cabe, as letras cabem.
      const placa = document.querySelector('#placa rect').getBoundingClientRect();
      for (const t of document.querySelectorAll('text')) {
        const r = t.getBoundingClientRect();
        const onde = `${Math.round(r.left)},${Math.round(r.top)} → ${Math.round(r.right)},${Math.round(r.bottom)}`;
        if (r.left < margem || r.top < margem || r.right > largura - margem || r.bottom > altura - margem) {
          problemas.push(`"${t.textContent}" fora da área segura: ${onde}`);
        }
        if (r.left < placa.left || r.top < placa.top || r.right > placa.right - 24 || r.bottom > placa.bottom) {
          problemas.push(`"${t.textContent}" fora da placa: ${onde}`);
        }
      }
      return problemas;
    },
    { margem: MARGEM, largura: LARGURA, altura: ALTURA },
  );
  if (fora.length) throw new Error(fora.join('\n'));

  const destino = caminho('public/previa.png');
  writeFileSync(destino, await pagina.screenshot({ type: 'png', clip: { x: 0, y: 0, width: LARGURA, height: ALTURA } }));
  const kb = statSync(destino).size / 1024;
  if (kb >= TETO_KB) throw new Error(`public/previa.png com ${kb.toFixed(0)} KB: passa do teto de ${TETO_KB} KB`);
  console.log(`public/previa.png: ${LARGURA} × ${ALTURA}, ${kb.toFixed(1)} KB`);
} finally {
  await navegador.close();
}

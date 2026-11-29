// Prints da página /sobre/ (docs/auditoria/2026-11-29-busca/): 360 e 390 px, com o aviso de saída aberto.
// Confere também rolagem lateral, fontes, erros do console e o menor alvo de toque.
// Precisa do `npm run build` e do `npm run preview` na 4173.  Uso: node scripts/docs/prints-sobre.mjs <pasta>
import { chromium } from '@playwright/test';
const pasta = process.argv[2];
const b = await chromium.launch({ args: ['--mute-audio'] });
const out = {};
for (const [w, h] of [[360, 740], [390, 844]]) {
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const erros = [];
  p.on('console', (m) => m.type() === 'error' && erros.push(m.text()));
  p.on('pageerror', (e) => erros.push(String(e)));
  await p.goto('http://localhost:4173/sobre/', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  out[w] = await p.evaluate(() => ({
    rolagemLateral: document.documentElement.scrollWidth > innerWidth,
    fontes: [...document.fonts].map((f) => f.family + ':' + f.status),
    menorAlvo: Math.min(...[...document.querySelectorAll('a,button')].filter((e) => e.offsetParent).map((e) => e.getBoundingClientRect().height)),
  }));
  out[w].erros = erros;
  if (w === 360) {
    await p.screenshot({ path: `${pasta}/sobre-360.png`, fullPage: true });
    await p.tap('a[href^="https://www.instagram"]');
    await p.waitForTimeout(300);
    out.aviso = await p.evaluate(() => ({ aberto: document.getElementById('saida').open, texto: document.getElementById('saida').innerText, href: document.getElementById('saida-ir').href }));
    await p.screenshot({ path: `${pasta}/sobre-360-aviso-saida.png` });
    await p.tap('#saida-ficar');
    out.fechou = await p.evaluate(() => !document.getElementById('saida').open);
  }
  await ctx.close();
}
console.log(JSON.stringify(out, null, 1));
await b.close();

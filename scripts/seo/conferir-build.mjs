// Confere o site publicado (dist/, depois do `npm run build`): o cabeçalho da busca e da prévia, a
// verificação do Google igual à do Search Console, a imagem de prévia, a /sobre/, o robots.txt e o sitemap.
// Uso: npm run build && node scripts/seo/conferir-build.mjs   (roda no pr.yml)
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { conferirPaginas } from './conferir.mjs';

const dist = fileURLToPath(new URL('../../dist/', import.meta.url));
const faltam = ['index.html', 'sobre/index.html', 'previa.png', 'robots.txt', 'sitemap.xml', 'sw.js'].filter((a) => !existsSync(dist + a));
if (faltam.length) {
  console.error(`dist/ sem: ${faltam.join(', ')}. Rodou o npm run build?`);
  process.exit(1);
}

const ler = (a) => readFileSync(dist + a, 'utf8');
const problemas = conferirPaginas(ler('index.html'), ler('sobre/index.html'));
if (statSync(dist + 'previa.png').size >= 300 * 1024) problemas.push('dist/previa.png com 300 KB ou mais');
// O jogo mora em /assets/ do próprio site. Olha o começo do endereço, porque uma fonte da Casa pode ter "/assets/" no meio.
const carregaOJogo = (html) => /\s(?:src|href)=["']?(?:https:\/\/torcida\.kauewalter\.com\.br)?\.{0,2}\/assets\//.test(html);
if (!ler('index.html').includes('/assets/index-') || !carregaOJogo(ler('index.html'))) problemas.push('dist/index.html sem o bundle do jogo');
if (carregaOJogo(ler('sobre/index.html'))) problemas.push('dist/sobre/index.html carrega o bundle do jogo');

// Páginas da Casa (scripts/casa/paginas.ts): toda página do sitemap existe em dist/, e nenhuma carrega o jogo.
const doSitemap = [...ler('sitemap.xml').matchAll(/<loc>https:\/\/torcida\.kauewalter\.com\.br\/([^<]*)<\/loc>/g)].map((m) => m[1]);
for (const caminho of doSitemap) if (!existsSync(`${dist}${caminho}index.html`)) problemas.push(`sitemap.xml com ${caminho}, que não está em dist/`);
const clubes = existsSync(dist + 'casa') ? readdirSync(dist + 'casa').filter((a) => !a.includes('.')) : [];
if (!clubes.length) problemas.push('dist/casa/ sem páginas de clube');
if (existsSync(dist + 'time-do-dia/index.html') && carregaOJogo(ler('time-do-dia/index.html'))) problemas.push('dist/time-do-dia/ carrega o bundle do jogo');
for (const id of clubes) if (carregaOJogo(ler(`casa/${id}/index.html`))) problemas.push(`dist/casa/${id}/ carrega o bundle do jogo`);

if (problemas.length) {
  console.error(problemas.join('\n'));
  process.exit(1);
}
console.log('Busca e prévia: dist/ ok (index.html, sobre/, time-do-dia/, casa/, previa.png, robots.txt, sitemap.xml).');

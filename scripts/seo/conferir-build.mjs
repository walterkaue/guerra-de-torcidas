// Confere o site publicado (dist/, depois do `npm run build`): o cabeçalho da busca e da prévia, a
// verificação do Google igual à do Search Console, a imagem de prévia, a /sobre/, o robots.txt e o sitemap.
// Uso: npm run build && node scripts/seo/conferir-build.mjs   (roda no pr.yml)
import { existsSync, readFileSync, statSync } from 'node:fs';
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
if (!ler('index.html').includes('/assets/index-')) problemas.push('dist/index.html sem o bundle do jogo');
if (ler('sobre/index.html').includes('/assets/')) problemas.push('dist/sobre/index.html carrega o bundle do jogo');

if (problemas.length) {
  console.error(problemas.join('\n'));
  process.exit(1);
}
console.log('Busca e prévia: dist/ ok (index.html, sobre/, previa.png, robots.txt, sitemap.xml).');

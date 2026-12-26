import { defineConfig } from 'vitest/config';
import type { Plugin } from 'vite';
import { paginasDaCasa } from './scripts/casa/paginas';
import { paginaDoDia } from './scripts/seo/paginaDoDia';

// Os worktrees das sessões do Claude Code ficam em .claude/worktrees, dentro desta pasta.
// Sem isto, o `vite` (e o `vitest` em modo watch) da pasta principal vigia também as
// ~1.400 pastas deles e reage a cada edição, teste ou build feito lá.
// O caminho é absoluto (a pasta .claude ao lado deste arquivo) de propósito: um glob solto
// como `**/.claude/**` casaria com tudo quando o vite roda DE DENTRO de um worktree, e o
// HMR de lá pararia. Sem `node:url` porque o tsconfig não carrega os tipos do Node.
const pastaClaude = decodeURIComponent(new URL('./.claude', import.meta.url).pathname).replace(
  /^\/(?=[A-Za-z]:)/,
  '',
);

// Páginas para a busca, geradas a cada build: /casa/ e /casa/<id>/, dos dados revisados (docs/casa.md), e
// /time-do-dia/, da regra do jogo (docs/jogos/conhecimento.md).
const paginasParaBusca = (): Plugin => ({
  name: 'paginas-para-busca',
  apply: 'build',
  async generateBundle() {
    const sobre = await this.fs.readFile('public/sobre/index.html', { encoding: 'utf8' });
    for (const p of [...paginasDaCasa(sobre), paginaDoDia(sobre)]) this.emitFile({ type: 'asset', fileName: p.arquivo, source: p.html });
  },
});

// Publicado na raiz de torcida.kauewalter.com.br, então base = '/'.
export default defineConfig({
  base: '/',
  plugins: [paginasParaBusca()],
  build: {
    target: 'es2022',
  },
  server: {
    watch: {
      ignored: [`${pastaClaude}/**`],
    },
  },
  test: {
    include: ['src/**/*.test.ts', 'scripts/**/*.test.ts', 'supabase/testes/**/*.test.ts'],
  },
});

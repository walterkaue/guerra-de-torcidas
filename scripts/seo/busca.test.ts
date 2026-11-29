// Busca e prévia do site (backlog C13; docs/visual.md, "Prévia do link" e "Página /sobre/").
// Confere o que o Google, o Bing, os assistentes de IA e o WhatsApp leem sem rodar o jogo.
// O index.html publicado (dist/) é conferido por scripts/seo/conferir-build.mjs, no pr.yml.

import { existsSync, readFileSync, statSync } from 'node:fs';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { conferirPaginas, VERIFICACAO_GOOGLE } from './conferir.mjs';

const RAIZ = fileURLToPath(new URL('../../', import.meta.url));
const ler = (rel: string) => readFileSync(RAIZ + rel, 'utf8');

describe('busca e prévia do site', () => {
  it('index.html e /sobre/ têm o cabeçalho completo, o JSON-LD e a verificação do Google', () => {
    expect(conferirPaginas(ler('index.html'), ler('public/sobre/index.html'))).toEqual([]);
  });

  it('a linha da verificação do Google está exatamente como o Search Console deu', () => {
    expect(ler('index.html')).toContain(VERIFICACAO_GOOGLE);
  });

  it('"quiz" só no title e na description da página inicial e da /sobre/ (exceção de 29/11/2026)', () => {
    for (const arquivo of ['index.html', 'public/sobre/index.html']) {
      const semCabecalhoDeBusca = ler(arquivo)
        .replace(/<title>[^<]*<\/title>/, '')
        .replace(/<meta name="description" content="[^"]*" \/>/, '');
      expect(semCabecalhoDeBusca.toLowerCase(), arquivo).not.toContain('quiz');
    }
  });

  it('o conferidor acha o que falta (o teste funciona)', () => {
    const problemas = conferirPaginas('<html><head><title>x</title></head></html>', '<html></html>');
    expect(problemas.length).toBeGreaterThan(10);
    expect(problemas.join('\n')).toContain('google-site-verification');
  });

  it('a imagem de prévia é um PNG de 1200 × 630 com menos de 300 KB', () => {
    const png = readFileSync(RAIZ + 'public/previa.png');
    expect(png.subarray(1, 4).toString('ascii')).toBe('PNG');
    expect(png.readUInt32BE(16)).toBe(1200);
    expect(png.readUInt32BE(20)).toBe(630);
    expect(statSync(RAIZ + 'public/previa.png').size).toBeLessThan(300 * 1024);
    // O SVG e o script que refazem a imagem ficam guardados.
    expect(existsSync(RAIZ + 'scripts/previa/previa.svg')).toBe(true);
    expect(existsSync(RAIZ + 'scripts/previa/gerar.mjs')).toBe(true);
  });

  it('robots.txt libera todos e aponta o sitemap; o sitemap tem / e /sobre/ com data', () => {
    const robots = ler('public/robots.txt');
    expect(robots).toMatch(/^User-agent: \*\s*\nAllow: \/\s*$/m);
    expect(robots).not.toMatch(/^Disallow:\s*\/\s*$/m);
    expect(robots).toContain('Sitemap: https://torcida.kauewalter.com.br/sitemap.xml');
    const sitemap = ler('public/sitemap.xml');
    expect(sitemap).toContain('<loc>https://torcida.kauewalter.com.br/</loc>');
    expect(sitemap).toContain('<loc>https://torcida.kauewalter.com.br/sobre/</loc>');
    expect(sitemap.match(/<lastmod>\d{4}-\d{2}-\d{2}<\/lastmod>/g)).toHaveLength(2);
  });

  it('a /sobre/ é leve: sem o bundle do jogo e sem nada de outro domínio carregando', () => {
    const sobre = ler('public/sobre/index.html');
    expect(sobre).not.toMatch(/src="\/(src|assets)\//);
    expect(sobre).not.toMatch(/<(script|link)[^>]+(src|href)="https?:\/\/(?!torcida\.kauewalter\.com\.br)[^"]*"[^>]*>/);
    expect(Buffer.byteLength(sobre)).toBeLessThan(30 * 1024);
  });

  it('o service worker guarda cada página no seu lugar (a /sobre/ não vira a página do jogo, nem o contrário)', async () => {
    // Roda o sw.js de verdade, com o cache e a rede de mentira.
    const guardado = new Map<string, string>();
    let online = true;
    const ouvintes: Record<string, (e: unknown) => void> = {};
    const resposta = (corpo: string) => ({ ok: true, corpo, clone: () => resposta(corpo) });
    const ERRO = { ok: false, corpo: 'erro' };
    const cache = {
      put: async (chave: string, r: { corpo: string }) => void guardado.set(chave, r.corpo),
      match: async (chave: string) => (guardado.has(chave) ? resposta(guardado.get(chave)!) : undefined),
    };
    const contexto = {
      self: { location: { origin: 'https://torcida.kauewalter.com.br' }, addEventListener: (t: string, f: (e: unknown) => void) => (ouvintes[t] = f) },
      caches: { open: async () => cache, keys: async () => [], delete: async () => true },
      fetch: async (req: { url: string }) => {
        if (!online) throw new Error('sem rede');
        return resposta(new URL(req.url).pathname === '/sobre/' ? 'SOBRE' : 'JOGO');
      },
      Response: { error: () => ERRO },
      URL,
    };
    vm.runInNewContext(ler('public/sw.js'), contexto);
    const abrir = async (caminho: string) => {
      let r: Promise<{ corpo: string }> | undefined;
      ouvintes.fetch({ request: { method: 'GET', mode: 'navigate', url: `https://torcida.kauewalter.com.br${caminho}` }, respondWith: (p: Promise<{ corpo: string }>) => (r = p) });
      return (await r!).corpo;
    };

    expect(await abrir('/?d=abcd1234&de=wa')).toBe('JOGO');
    expect(await abrir('/sobre/')).toBe('SOBRE');
    expect(guardado.get('/')).toBe('JOGO');
    online = false;
    expect(await abrir('/?l=abcd1234#termos')).toBe('JOGO');
    expect(await abrir('/sobre/')).toBe('SOBRE');
    guardado.delete('/sobre/');
    expect(await abrir('/sobre/')).toBe('erro'); // sem cópia, a /sobre/ não vira o jogo
    expect(ler('public/sw.js')).toContain("const VERSAO = 'gt-v3'"); // apaga a cópia antiga, que podia ter a /sobre/ em '/'
  });
});

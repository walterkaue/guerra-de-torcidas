import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { EventoFunil } from '../jogo/funil';

// O funil só conta no site publicado: em localhost (gravação de vídeo, teste local) não manda nada.

const evento = { ev: 'abriu' } as unknown as EventoFunil;
let fetches: string[];
let beacons: string[];

async function mandarDe(hostname: string, saindo = false, prefs: string | null = null): Promise<void> {
  vi.resetModules();
  vi.stubGlobal('location', { hostname });
  vi.stubGlobal('localStorage', { getItem: (k: string) => (k === 'gdt:prefs' ? prefs : null) });
  const { mandar } = await import('./funilEnvio');
  mandar([evento], saindo);
}

beforeEach(() => {
  vi.stubEnv('VITE_SUPABASE_URL', 'https://abcdef.supabase.co');
  fetches = [];
  beacons = [];
  vi.stubGlobal('localStorage', { getItem: () => null });
  vi.stubGlobal('navigator', {
    sendBeacon: (url: string) => {
      beacons.push(url);
      return true;
    },
  });
  vi.stubGlobal('fetch', (url: string) => {
    fetches.push(url);
    return Promise.resolve(new Response());
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

describe('envio do funil: só no site publicado', () => {
  it.each(['localhost', '127.0.0.1', '[::1]', 'jogo.localhost', 'LOCALHOST'])('em %s não manda nada', async (h) => {
    await mandarDe(h);
    await mandarDe(h, true);
    expect(fetches).toEqual([]);
    expect(beacons).toEqual([]);
  });

  it('no endereço do site manda (fetch e beacon)', async () => {
    await mandarDe('torcida.kauewalter.com.br');
    expect(fetches).toEqual(['https://abcdef.supabase.co/functions/v1/funil']);
    await mandarDe('torcida.kauewalter.com.br', true);
    expect(beacons).toEqual(['https://abcdef.supabase.co/functions/v1/funil']);
  });

  it('nome que só parece local (localhost.com.br) manda', async () => {
    await mandarDe('localhost.com.br');
    expect(fetches).toHaveLength(1);
  });

  it('aparelho marcado como teste (?teste) não conta; desmarcado, volta a contar', async () => {
    await mandarDe('torcida.kauewalter.com.br', false, JSON.stringify({ teste: true }));
    await mandarDe('torcida.kauewalter.com.br', true, JSON.stringify({ teste: true }));
    expect([fetches, beacons]).toEqual([[], []]);
    await mandarDe('torcida.kauewalter.com.br', false, JSON.stringify({ time: 'gremio' }));
    expect(fetches).toHaveLength(1);
  });
});

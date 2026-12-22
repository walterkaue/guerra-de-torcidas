import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { conferirErro } from '../jogo/erros';
import { montar } from './errosEnvio';

describe('envio do registro de erros', () => {
  it('monta só os campos do contrato, com a mensagem limpa e o nome da tela', () => {
    const causa = Object.assign(new Error('x'), { codigo: 'sem_sessao', stack: 'at C:\\Users\\kaue\\a.js:1:2' });
    const e = montar({ tipo: 'promessa', mensagem: 'falhou para ze@x.com em https://a.com/assets/p-Bx9kQ2aZ.js?u=1', erro: causa, tela: 'provaResultado' });
    expect(Object.keys(e).sort()).toEqual(['mensagem', 'motivo', 'qualidade', 'tela', 'tipo', 'versao']);
    expect(e).toMatchObject({ mensagem: 'falhou para <email> em p-Bx9kQ2aZ.js', tela: 'provaResultado', motivo: 'sem_sessao', tipo: 'promessa' });
    // Sem o index-*.js na página (teste, dev), a versão é "desconhecida"; o que sai passa na conferência da função.
    expect(e.versao).toBe('desconhecida');
    expect(conferirErro(e)).toEqual(e);
  });

  it.each(['captcha_tempo', 'captcha_falhou', 'captcha_outro', 'turnstile_rede', 'turnstile_ausente'])(
    'conta não criada (%s): o detalhe passa inteiro pela limpeza e pela conferência da função',
    (detalhe) => {
      const e = montar({ tipo: 'promessa', mensagem: `Conta não criada: ${detalhe}`, erro: { codigo: 'captcha' }, tela: 'triagem' });
      expect(e).toMatchObject({ mensagem: `Conta não criada: ${detalhe}`, motivo: 'captcha', tela: 'triagem' });
      expect(conferirErro(e)).toEqual(e);
    },
  );

  it('antes da 1ª tela, "carregando"', () => {
    expect(montar({ tipo: 'erro', mensagem: 'boom', erro: null, tela: null }).tela).toBe('carregando');
  });
});

// Só no site publicado, como o funil: gravação de vídeo e teste local não sujam a placa "Erros" do #admin.
describe('envio do registro de erros: só no site publicado', () => {
  let fetches: string[];

  async function mandarDe(hostname: string): Promise<void> {
    vi.resetModules();
    vi.stubGlobal('location', { hostname });
    const { mandar } = await import('./errosEnvio');
    mandar({ tipo: 'erro', mensagem: 'boom', erro: null, tela: null });
  }

  beforeEach(() => {
    vi.stubEnv('VITE_SUPABASE_URL', 'https://abcdef.supabase.co');
    fetches = [];
    vi.stubGlobal('localStorage', { getItem: () => null });
    vi.stubGlobal('fetch', (url: string) => {
      fetches.push(url);
      return Promise.resolve(new Response());
    });
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it.each(['localhost', '127.0.0.1', '[::1]', 'jogo.localhost', 'LOCALHOST'])('em %s não manda nada', async (h) => {
    await mandarDe(h);
    expect(fetches).toEqual([]);
  });

  it.each(['torcida.kauewalter.com.br', 'localhost.com.br'])('em %s manda', async (h) => {
    await mandarDe(h);
    expect(fetches).toEqual(['https://abcdef.supabase.co/functions/v1/erro']);
  });
});

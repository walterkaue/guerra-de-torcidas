// Conta que não nasce (Cloudflare ou login): a pessoa joga sem valer pontos, e a falha entra na contagem de erros.
import { beforeEach, describe, expect, it, vi } from 'vitest';

const m = vi.hoisted(() => ({
  tokenCaptcha: vi.fn(),
  signInAnonymously: vi.fn(),
  contaNaoCriada: vi.fn(),
  prefs: {} as { teste?: boolean; sincronizado?: unknown },
}));
vi.mock('./captcha', () => ({ tokenCaptcha: m.tokenCaptcha, opcoesComCaptcha: () => ({}) }));
vi.mock('./erros', () => ({ contaNaoCriada: m.contaNaoCriada }));
vi.mock('../estado', () => ({ prefs: { get: () => m.prefs, set: () => undefined }, esquecerTorcedor: () => undefined }));
vi.mock('@supabase/supabase-js', () => ({
  createClient: () => ({
    auth: {
      onAuthStateChange: () => undefined,
      getSession: async () => ({ data: { session: null }, error: null }),
      signInAnonymously: m.signInAnonymously,
    },
  }),
}));

async function entrar(): Promise<string> {
  const { garantirSessao } = await import('./api');
  return garantirSessao();
}

describe('conta que não nasce', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.resetAllMocks();
    vi.stubEnv('VITE_SUPABASE_URL', 'https://abcdef.supabase.co');
    vi.stubEnv('VITE_SUPABASE_PUBLISHABLE_KEY', 'sb_publishable_x');
    m.prefs = {};
    m.tokenCaptcha.mockResolvedValue('token');
    m.signInAnonymously.mockResolvedValue({ data: { user: { id: 'eu' } }, error: null });
  });

  it('conta criada: nada entra na contagem', async () => {
    await expect(entrar()).resolves.toBe('eu');
    expect(m.contaNaoCriada).not.toHaveBeenCalled();
  });

  it('Cloudflare barrou: conta com o motivo captcha e o detalhe, e a falha segue igual para a tela', async () => {
    m.tokenCaptcha.mockRejectedValue(new Error('captcha_tempo'));
    await expect(entrar()).rejects.toMatchObject({ codigo: 'captcha' });
    expect(m.contaNaoCriada).toHaveBeenCalledTimes(1);
    expect(m.contaNaoCriada).toHaveBeenCalledWith(expect.objectContaining({ codigo: 'captcha' }), 'captcha_tempo');
    expect(m.signInAnonymously).not.toHaveBeenCalled();
  });

  it('texto que não é nosso (erro lançado pelo script da Cloudflare) não vai junto', async () => {
    m.tokenCaptcha.mockRejectedValue(new Error('[Cloudflare Turnstile] Invalid input for parameter "sitekey"'));
    await expect(entrar()).rejects.toMatchObject({ codigo: 'captcha' });
    expect(m.contaNaoCriada).toHaveBeenCalledWith(expect.anything(), 'captcha_outro');
  });

  it('o login recusou: conta com o código do servidor, ou login_falhou', async () => {
    m.signInAnonymously.mockResolvedValueOnce({ data: { user: null }, error: { code: 'captcha_failed' } });
    await expect(entrar()).rejects.toMatchObject({ codigo: 'captcha_failed' });
    expect(m.contaNaoCriada).toHaveBeenLastCalledWith(expect.objectContaining({ codigo: 'captcha_failed' }), '');
    m.signInAnonymously.mockResolvedValueOnce({ data: { user: null }, error: {} });
    await expect(entrar()).rejects.toMatchObject({ codigo: 'login_falhou' });
    expect(m.contaNaoCriada).toHaveBeenLastCalledWith(expect.objectContaining({ codigo: 'login_falhou' }), '');
  });

  it('aparelho marcado com ?teste não conta', async () => {
    m.prefs = { teste: true };
    m.tokenCaptcha.mockRejectedValue(new Error('captcha_falhou'));
    await expect(entrar()).rejects.toMatchObject({ codigo: 'captcha' });
    expect(m.contaNaoCriada).not.toHaveBeenCalled();
  });
});

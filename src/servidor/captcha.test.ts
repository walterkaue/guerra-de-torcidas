import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { captchaLigado, comPrazo, opcoesComCaptcha, tokenCaptcha } from './captcha';

describe('CAPTCHA no login', () => {
  it('desligado com a chave do site vazia', async () => {
    expect(captchaLigado('')).toBe(false);
    expect(captchaLigado('0x4AAAAAAAexemplo')).toBe(true);
    // Nos testes a chave não existe: nada de script nem token.
    expect(await tokenCaptcha()).toBeUndefined();
  });

  it('só manda o token quando existe', () => {
    expect(opcoesComCaptcha(undefined)).toEqual({});
    expect(opcoesComCaptcha('tok')).toEqual({ captchaToken: 'tok' });
  });

  it('nenhuma chave secreta da Cloudflare nos arquivos de ambiente versionados', () => {
    for (const arq of ['.env.production', '.env.development', '.env.example']) {
      let texto = '';
      try {
        texto = readFileSync(new URL(`../../${arq}`, import.meta.url), 'utf8');
      } catch {
        continue;
      }
      // Chave secreta do Turnstile: 0x4AAAA... com "secret" no nome da variável.
      expect(texto).not.toMatch(/TURNSTILE_SECRET|SECRET_KEY\s*=\s*\S/i);
    }
  });
});

describe('prazo do CAPTCHA', () => {
  afterEach(() => vi.useRealTimers());

  it('script que nunca chega (rede presa, bloqueador) desiste no prazo, em vez de segurar a tela para sempre', async () => {
    vi.useFakeTimers();
    const preso = comPrazo(new Promise<string>(() => {}), 20000);
    const fim = expect(preso).rejects.toThrow('captcha_tempo');
    await vi.advanceTimersByTimeAsync(20000);
    await fim;
  });

  it('quem responde antes do prazo passa direto, e a falha chega como veio', async () => {
    await expect(comPrazo(Promise.resolve('tok'), 20000)).resolves.toBe('tok');
    await expect(comPrazo(Promise.reject(new Error('turnstile_rede')), 20000)).rejects.toThrow('turnstile_rede');
  });
});

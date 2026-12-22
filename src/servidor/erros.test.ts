import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { deveIgnorar, MAX_POR_SESSAO } from '../jogo/erros';
import { criarRegistro, ERROS_LIGADO, ignorar, TETO_POR_SESSAO, type ErroCru } from './erros';

const SITE = 'https://torcida.exemplo.com.br';

function montar(extra: Partial<Parameters<typeof criarRegistro>[0]> = {}) {
  const mandados: ErroCru[] = [];
  const guardado = new Map<string, string>();
  const r = criarRegistro({
    ligado: true,
    dev: false,
    base: 'https://x.supabase.co',
    origemDoSite: SITE,
    armazenamento: { getItem: (k) => guardado.get(k) ?? null, setItem: (k, v) => void guardado.set(k, v) },
    tela: () => 'lances',
    mandar: (e) => void mandados.push(e),
    ...extra,
  });
  return { r, mandados, guardado };
}

describe('registro de erros do navegador', () => {
  it('a cópia mínima das regras puras não diverge de src/jogo/erros.ts', () => {
    expect(TETO_POR_SESSAO).toBe(MAX_POR_SESSAO);
    const casos: [string, string | undefined][] = [
      ['', ''], ['  ', undefined], ['Script error.', ''], ['script error', undefined], ['boom', ''], ['boom', undefined],
      ['boom', `${SITE}/assets/index-A.js`], ['boom', 'chrome-extension://a/b.js'], ['boom', `${SITE}.mal.com/x.js`],
    ];
    for (const [m, a] of casos) expect(ignorar(m, a, SITE), `${m}|${a}`).toBe(deveIgnorar(m, a, SITE));
  });

  it('só fica ligado com os Termos citando o registro de erros', () => {
    const termos = readFileSync(fileURLToPath(new URL('../dados/termos.md', import.meta.url)), 'utf8');
    const citaOsErros = termos.includes('Quando uma tela do jogo dá erro') && termos.includes('a contagem de erros do jogo');
    expect(ERROS_LIGADO).toBe(true);
    expect(citaOsErros).toBe(true);
  });

  it('não instala nada desligado, em dev ou sem endereço do servidor', () => {
    expect(montar({ ligado: false }).r).toBeNull();
    expect(montar({ dev: true }).r).toBeNull();
    expect(montar({ base: undefined }).r).toBeNull();
  });

  it('manda o erro cru com a tela do momento', () => {
    const { r, mandados } = montar();
    const causa = { codigo: 'sem_rede' };
    r!.aoErro({ message: 'x is undefined', filename: `${SITE}/assets/index-AbC.js`, error: causa });
    expect(mandados).toEqual([{ tipo: 'erro', mensagem: 'x is undefined', erro: causa, tela: 'lances' }]);
  });

  it('promessa: usa reason.message, ou o texto do motivo', () => {
    const { r, mandados } = montar();
    r!.aoRejeitar({ reason: new Error('falhou') });
    r!.aoRejeitar({ reason: 'texto solto' });
    expect(mandados.map((m) => [m.tipo, m.mensagem])).toEqual([
      ['promessa', 'falhou'],
      ['promessa', 'texto solto'],
    ]);
  });

  it('ignora Script error. e arquivo de fora do jogo', () => {
    const { r, mandados } = montar();
    r!.aoErro({ message: 'Script error.', filename: '' });
    r!.aoErro({ message: 'boom', filename: 'chrome-extension://abc/content.js' });
    expect(mandados).toHaveLength(0);
  });

  it('mensagem repetida na mesma carga não manda de novo', () => {
    const { r, mandados } = montar();
    for (let i = 0; i < 10; i++) r!.aoErro({ message: 'igual' });
    expect(mandados).toHaveLength(1);
  });

  it('teto por sessão, contado no armazenamento (e continua entre cargas da aba)', () => {
    const { r, mandados, guardado } = montar();
    for (let i = 0; i < 60; i++) r!.aoErro({ message: `erro ${i}` });
    expect(mandados).toHaveLength(MAX_POR_SESSAO);
    expect(guardado.get('gdt:erros-enviados')).toBe(String(MAX_POR_SESSAO));
    const outra = montar();
    const r2 = criarRegistro({
      ligado: true,
      dev: false,
      base: 'x',
      origemDoSite: SITE,
      armazenamento: { getItem: (k) => guardado.get(k) ?? null, setItem: () => undefined },
      tela: () => null,
      mandar: (e) => void outra.mandados.push(e),
    });
    r2!.aoErro({ message: 'novo' });
    expect(outra.mandados).toHaveLength(0);
  });

  it('sem armazenamento, o teto vale na memória', () => {
    const quebrado = {
      getItem: () => {
        throw new Error('negado');
      },
      setItem: () => {
        throw new Error('negado');
      },
    };
    for (const armazenamento of [undefined, quebrado]) {
      const { r, mandados } = montar({ armazenamento });
      for (let i = 0; i < 20; i++) r!.aoErro({ message: `m${i}` });
      expect(mandados).toHaveLength(MAX_POR_SESSAO);
    }
  });

  it('nunca lança, nem se o envio falhar', () => {
    const { r } = montar({
      mandar: () => {
        throw new Error('quebrou');
      },
    });
    expect(() => r!.aoErro({ message: 'a' })).not.toThrow();
  });

  it('conta não criada: manda o motivo e a tela, com o detalhe na mensagem', () => {
    const { r, mandados } = montar({ tela: () => 'triagem' });
    const causa = { codigo: 'captcha' };
    r!.contaNaoCriada(causa, 'captcha_tempo');
    expect(mandados).toEqual([{ tipo: 'promessa', mensagem: 'Conta não criada: captcha_tempo', erro: causa, tela: 'triagem' }]);
  });

  it('conta não criada: uma vez por aba, mesmo com outro motivo ou depois de recarregar', () => {
    const { r, mandados, guardado } = montar();
    r!.contaNaoCriada({ codigo: 'captcha' }, 'captcha_tempo');
    r!.contaNaoCriada({ codigo: 'captcha' }, 'captcha_falhou');
    r!.contaNaoCriada({ codigo: 'login_falhou' }, '');
    expect(mandados).toHaveLength(1);
    const depois = montar({ armazenamento: { getItem: (k) => guardado.get(k) ?? null, setItem: () => undefined } });
    depois.r!.contaNaoCriada({ codigo: 'captcha' }, 'captcha_tempo');
    expect(depois.mandados).toHaveLength(0);
  });

  it('conta não criada: sem armazenamento, uma vez por carga; sem detalhe, só a frase', () => {
    const { r, mandados } = montar({ armazenamento: undefined });
    r!.contaNaoCriada({ codigo: 'login_falhou' }, '');
    r!.contaNaoCriada({ codigo: 'login_falhou' }, '');
    expect(mandados.map((m) => m.mensagem)).toEqual(['Conta não criada']);
  });
});

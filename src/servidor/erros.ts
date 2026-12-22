// Registro de erros do navegador (backlog F01; src/jogo/erros.ts tem as regras). Fica no JS inicial, por isso é
// mínimo: só pega o erro, confere o teto da sessão e chama o errosEnvio.ts (baixado por import() no 1º erro).
// Nunca lança nem trava: o que falhar aqui se perde, sem gerar novo erro.

import type { TipoErro } from '../jogo/erros';

// Cópia mínima de deveIgnorar e TETO_POR_SESSAO (src/jogo/erros.ts): importar o módulo inteiro traria as regras de
// limpeza (regex) para o JS inicial, em vez de ficarem só no errosEnvio.ts. O erros.test.ts confere que não divergem.
export const TETO_POR_SESSAO = 5;
export function ignorar(mensagem: string, arquivo: string | undefined, origemDoSite: string): boolean {
  const m = mensagem.trim();
  return !m || /^script error\.?$/i.test(m) || (!!arquivo && !arquivo.startsWith(`${origemDoSite}/`));
}

/**
 * Ligado desde que os Termos citam o registro de erros (frase aprovada pelo Kauê em 29/11/2026, versão
 * "29/11/2026 (2ª)"). Com `false` nenhum ouvinte é instalado; desligar não pede mudança nos Termos.
 */
export const ERROS_LIGADO = true;

const CHAVE = 'gdt:erros-enviados';
const CHAVE_CONTA = 'gdt:conta-nao-criada';

/** O erro como veio do navegador, antes de limpar (a limpeza fica no errosEnvio.ts). */
export interface ErroCru {
  tipo: TipoErro;
  mensagem: string;
  /** O objeto lançado (ev.error / ev.reason), só para tirar o código do motivo. */
  erro: unknown;
  /** Nome da tela aberta na hora do erro (o `rota.tela` do irPara); null antes da 1ª. */
  tela: string | null;
}

interface Armazenamento {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
}

interface Opcoes {
  ligado: boolean;
  dev: boolean;
  /** `import.meta.env.VITE_SUPABASE_URL`. */
  base: string | undefined;
  origemDoSite: string;
  armazenamento: Armazenamento | undefined;
  tela: () => string | null;
  mandar: (e: ErroCru) => void;
}

/** Os dois tratadores, ou null se o registro não deve ligar. Sem DOM: testável. */
export function criarRegistro(o: Opcoes) {
  if (!o.ligado || o.dev || !o.base) return null;
  const vistas = new Set<string>();
  let naMemoria = 0;
  let contaVista = false;

  const enviados = (): number => {
    try {
      const n = Number(o.armazenamento?.getItem(CHAVE));
      return Number.isFinite(n) && n > naMemoria ? n : naMemoria;
    } catch {
      return naMemoria;
    }
  };
  const contou = (n: number): void => {
    naMemoria = n;
    try {
      o.armazenamento?.setItem(CHAVE, String(n));
    } catch {
      // Sem armazenamento: vale só na memória.
    }
  };

  function tratar(tipo: TipoErro, mensagem: string, arquivo: string | undefined, erro: unknown): void {
    try {
      // O teto vem antes de tudo: um erro em loop (60 por segundo) não custa nada nem enche a memória.
      const n = enviados();
      if (n >= TETO_POR_SESSAO) return;
      if (ignorar(mensagem, arquivo, o.origemDoSite)) return;
      if (vistas.has(mensagem)) return;
      vistas.add(mensagem);
      contou(n + 1);
      o.mandar({ tipo, mensagem, erro, tela: o.tela() });
    } catch {
      // O registro nunca pode virar erro.
    }
  }

  /** Uma vez por aba: o jogo tenta o login de novo a cada chamada, e a conta é de quantas pessoas, não de tentativas. */
  function contaNaoCriada(erro: unknown, detalhe: string): void {
    try {
      if (contaVista || o.armazenamento?.getItem(CHAVE_CONTA)) return;
    } catch {
      // Sem armazenamento: vale só na memória.
    }
    contaVista = true;
    try {
      o.armazenamento?.setItem(CHAVE_CONTA, '1');
    } catch {
      // Idem.
    }
    tratar('promessa', detalhe ? `Conta não criada: ${detalhe}` : 'Conta não criada', undefined, erro);
  }

  return {
    contaNaoCriada,
    aoErro: (ev: { message?: string; filename?: string; error?: unknown }) =>
      tratar('erro', String(ev.message ?? '') || mensagemDe(ev.error), ev.filename, ev.error),
    aoRejeitar: (ev: { reason?: unknown }) => {
      const r = ev.reason;
      tratar('promessa', mensagemDe(r), undefined, r);
    },
  };
}

function mensagemDe(r: unknown): string {
  try {
    const m = (r as { message?: unknown } | null)?.message;
    return typeof m === 'string' ? m : String(r);
  } catch {
    return '';
  }
}

let registro: ReturnType<typeof criarRegistro> = null;

/**
 * A conta do aparelho novo não nasceu (a Cloudflare barrou ou o login falhou): a pessoa joga sem valer pontos e não
 * vira torcedor, então sem isto ela não aparece em lugar nenhum. Vai na mesma contagem dos erros: o código em
 * `erro.codigo` vira o motivo, e `detalhe` (lista fechada de quem chama) diz onde o CAPTCHA parou.
 */
export function contaNaoCriada(erro: unknown, detalhe: string): void {
  registro?.contaNaoCriada(erro, detalhe);
}

/**
 * Liga o registro no `window` (chamado uma vez, no começo do main.ts). `tela` diz a tela aberta (telaDeAgora do
 * app.ts; recebida aqui para este arquivo não puxar o app.ts nos testes).
 */
export function ligarRegistroDeErros(tela: () => string | null): void {
  try {
    if (!ERROS_LIGADO) return;
    let envio: Promise<typeof import('./errosEnvio')> | undefined;
    // Baixa o envio uma vez; se falhar, esquece a promessa para a próxima tentativa (como o funil).
    const baixar = (): Promise<typeof import('./errosEnvio')> => {
      const p = (envio ??= import('./errosEnvio'));
      p.catch(() => {
        if (envio === p) envio = undefined;
      });
      return p;
    };
    let armazenamento: Armazenamento | undefined;
    try {
      armazenamento = sessionStorage;
    } catch {
      // Acesso negado: o teto vale na memória.
    }
    const r = criarRegistro({
      ligado: ERROS_LIGADO,
      dev: import.meta.env.DEV,
      base: import.meta.env.VITE_SUPABASE_URL as string | undefined,
      origemDoSite: location.origin,
      armazenamento,
      tela,
      mandar: (e) => {
        baixar().then(
          (m) => m.mandar(e),
          () => undefined,
        );
      },
    });
    if (!r) return;
    registro = r;
    window.addEventListener('error', (ev) => {
      // Recurso que não carregou (imagem, script): o alvo não é a janela; fora.
      if (ev.target && ev.target !== window) return;
      r.aoErro(ev);
    });
    window.addEventListener('unhandledrejection', (ev) => r.aoRejeitar(ev));
    // Baixa o envio com a página parada (~1 kB): depois de uma publicação, a aba antiga não acharia mais o arquivo
    // dele, e justamente o erro de "módulo não encontrado" se perderia.
    const ocioso = (window as Window & { requestIdleCallback?: (fn: () => void, o?: { timeout: number }) => void }).requestIdleCallback;
    const cedo = () => void baixar().catch(() => undefined);
    if (ocioso) ocioso(cedo, { timeout: 10_000 });
    else setTimeout(cedo, 5000);
  } catch {
    // Nada aqui trava o jogo.
  }
}

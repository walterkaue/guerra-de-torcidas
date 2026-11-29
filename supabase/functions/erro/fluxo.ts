// O caminho da função `erro`, sem Supabase: quem fala com o Auth e o banco é o index.ts, pelos `Servicos`.
// Separado para o teste rodar contra o SQL de verdade (supabase/testes/erros.test.ts).
// Nada de pessoa: o token só serve para achar a sessão do limite por minuto, e o IP, sem sessão, também; os dois
// viram impressão (chaveDoLimiteErro) e nunca ficam junto do erro.

import { chaveDoLimiteErro, conferirErro, type ErroDoNavegador } from '../_shared/jogo/erros.ts';

/** Corpo maior que isto não é de um erro (300 caracteres de mensagem e um token): é descartado sem ler. */
export const MAX_BYTES = 8 * 1024;

export interface Servicos {
  /** Id da sessão (o aparelho) se o token for válido; null se não for, ou se não veio token. */
  sessaoDoToken(token: string): Promise<string | null>;
  /** erro_registrar: devolve se o banco contou. `semSessao`: a chave é do IP (teto próprio). */
  registrar(chave: string, erro: ErroDoNavegador, semSessao: boolean): Promise<boolean>;
  /** Segredo das funções para a impressão do limite (nunca sai do servidor). */
  segredo: string;
}

/**
 * Lê o pedido do celular ({ t?: token, e: erro }), confere e limpa o erro de novo e grava. Devolve se contou.
 * Sem sessão e sem IP, não há como limitar: não grava.
 */
export async function processar(s: Servicos, texto: string, ip: string | null): Promise<boolean> {
  if (!texto || texto.length > MAX_BYTES) return false;
  let corpo: unknown;
  try {
    corpo = JSON.parse(texto);
  } catch {
    return false;
  }
  if (!corpo || typeof corpo !== 'object') return false;
  const { t, e } = corpo as { t?: unknown; e?: unknown };
  const erro = conferirErro(e);
  if (!erro) return false;

  const sessao = typeof t === 'string' && t && t.length <= 4096 ? await s.sessaoDoToken(t) : null;
  if (!sessao && !ip) return false;
  const chave = await chaveDoLimiteErro(sessao ? { sessao } : { ip: ip as string }, s.segredo);
  return s.registrar(chave, erro, !sessao);
}

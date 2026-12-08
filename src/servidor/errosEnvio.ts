// Envio do registro de erros (src/servidor/erros.ts): fora do JS inicial, baixado no 1º erro por import(). Monta só
// os campos de ErroDoNavegador (nunca pilha, endereço completo, apelido ou id), manda sem esperar resposta, em
// text/plain (sem preflight de CORS), com o token da sessão no corpo. Nada aqui lança.

import { limparMensagem, motivoDoErro, nomeDaTela, versaoDoScript, type ErroDoNavegador } from '../jogo/erros';
import { qualidade } from '../telas/qualidade';
import type { ErroCru } from './erros';
import { token } from './funilEnvio';
import { emSiteLocal } from './siteLocal';

const BASE = import.meta.env.VITE_SUPABASE_URL as string | undefined;

/** Hash do index-*.js que está rodando (a versão publicada). */
function versao(): string {
  try {
    const s = document.querySelector<HTMLScriptElement>('script[type="module"][src*="/assets/index-"]');
    return versaoDoScript(s?.src);
  } catch {
    return versaoDoScript(undefined);
  }
}

export function montar(e: ErroCru): ErroDoNavegador {
  let nivel = '';
  try {
    nivel = qualidade().nivel;
  } catch {
    // sem qualidade: ''
  }
  return {
    mensagem: limparMensagem(e.mensagem),
    tela: nomeDaTela(e.tela),
    versao: versao(),
    qualidade: nivel,
    motivo: motivoDoErro(e.erro),
    tipo: e.tipo,
  };
}

export function mandar(e: ErroCru): void {
  try {
    if (!BASE || emSiteLocal()) return;
    const body = JSON.stringify({ t: token(), e: montar(e) });
    fetch(`${BASE}/functions/v1/erro`, { method: 'POST', body, keepalive: true, mode: 'no-cors' }).catch(() => undefined);
  } catch {
    // O erro se perde.
  }
}

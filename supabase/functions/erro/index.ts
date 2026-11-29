// Registro de erros do navegador (backlog F01; docs/jogos/contas.md, "Registro de erros"). Recebe do celular, em
// segundo plano, um erro já limpo (src/jogo/erros.ts) e grava a contagem do dia. Sem verify_jwt: o pedido vai em
// text/plain e no-cors (sem preflight), então o token da sessão, quando há, vem dentro do corpo.
// Responde sempre 204, sem dizer o que contou. Nada aqui imprime o corpo, o token nem o IP.

import { admin, chaveSecreta } from '../_shared/comum.ts';
import { MAX_AGE_CORS, origemPermitida } from '../_shared/cors.ts';
import { MAX_BYTES, processar, type Servicos } from './fluxo.ts';

function vazio(req: Request): Response {
  return new Response(null, {
    status: 204,
    headers: { 'Access-Control-Allow-Origin': origemPermitida(req.headers.get('Origin')), 'Access-Control-Max-Age': String(MAX_AGE_CORS), Vary: 'Origin' },
  });
}

/** Lê o corpo até MAX_BYTES (com ou sem Content-Length); maior que isso, null sem ler o resto. Igual ao do funil. */
async function lerCorpo(req: Request): Promise<string | null> {
  if (Number(req.headers.get('Content-Length') ?? 0) > MAX_BYTES || !req.body) return null;
  const leitor = req.body.getReader();
  const partes: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await leitor.read();
    if (done) break;
    total += value.length;
    if (total > MAX_BYTES) {
      await leitor.cancel();
      return null;
    }
    partes.push(value);
  }
  const tudo = new Uint8Array(total);
  let i = 0;
  for (const p of partes) tudo.set(p, (i += p.length) - p.length);
  return new TextDecoder().decode(tudo);
}

/** IP do aparelho, só para a impressão do limite (nunca gravado). Igual ao do funil. */
function ipDo(req: Request): string | null {
  const h = req.headers;
  return h.get('cf-connecting-ip')?.trim() || h.get('x-real-ip')?.trim() || h.get('x-forwarded-for')?.split(',')[0].trim() || null;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return vazio(req);
  try {
    const texto = await lerCorpo(req);
    if (texto === null) return vazio(req);
    const sb = admin();
    const s: Servicos = {
      async sessaoDoToken(token) {
        const { data, error } = await sb.auth.getClaims(token);
        const c = data?.claims as { role?: string; session_id?: string } | undefined;
        return !error && c?.role === 'authenticated' && typeof c.session_id === 'string' ? c.session_id : null;
      },
      async registrar(chave, erro, semSessao) {
        const { data, error } = await sb.rpc('erro_registrar', { p_chave: chave, p_erro: erro, p_sem_sessao: semSessao });
        if (error) throw new Error(`erro_registrar: ${error.code ?? 'erro'}`);
        return data === true;
      },
      segredo: chaveSecreta(),
    };
    await processar(s, texto, ipDo(req));
  } catch (e) {
    console.error(e instanceof Error ? e.message : 'erro');
  }
  return vazio(req);
});

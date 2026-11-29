// CÓPIA GERADA de src/jogo por scripts/compartilhar.mjs. Não edite aqui: mude em src/jogo e rode `npm run compartilhar`.
// Registro de erros do navegador (backlog F01; docs/jogos/contas.md, "Registro de erros"). Regras puras: o celular
// (src/servidor/erros.ts) limpa e corta antes de mandar, e a função `erro` (cópia em _shared/jogo, por
// `npm run compartilhar`) confere e limpa de novo, porque o corpo pode vir de qualquer um.
// Nada de pessoa: sem id, apelido, IP guardado, endereço completo ou pilha. A mensagem perde URL (fica o nome do
// arquivo), consulta, caminho local, e-mail, IP, número longo, id, token e código antes de sair do aparelho. A
// limpeza é uma rede de segurança, não uma garantia: as mensagens do jogo são códigos curtos (ErroServidor).

/** Tamanho máximo da mensagem guardada (em caracteres). */
export const MAX_MENSAGEM = 300;
/** Erros que um aparelho manda por sessão (aba), no máximo. */
export const MAX_POR_SESSAO = 5;

export const QUALIDADES = ['alta', 'media', 'leve'] as const;
/** `erro`: window.onerror; `promessa`: unhandledrejection. */
export const TIPOS = ['erro', 'promessa'] as const;
export type TipoErro = (typeof TIPOS)[number];

/** O que o celular manda (e o que a função grava, depois de conferir). */
export interface ErroDoNavegador {
  /** Mensagem já limpa e cortada. */
  mensagem: string;
  /** Nome da tela (o `rota.tela` do irPara, sem parâmetros: "lances", "provaResultado"). */
  tela: string;
  /** Hash do index-*.js (a versão publicada) ou "desconhecida". */
  versao: string;
  /** Nível de qualidade gráfica na hora do erro; '' se não deu para saber. */
  qualidade: string;
  /** Código do motivo, quando o erro trazia um (`codigo`, src/servidor/motivo.ts); senão ''. */
  motivo: string;
  tipo: TipoErro;
}

export const VERSAO_DESCONHECIDA = 'desconhecida';
const TELA = /^[a-z][A-Za-z0-9_-]{0,29}$/;
const VERSAO = /^[A-Za-z0-9_-]{1,16}$/;
const MOTIVO = /^[a-z0-9_]{1,40}$/i;

/** Nome do arquivo no fim de uma URL, sem pasta, consulta, linha e coluna; "<url>" se não houver. */
function arquivoDaUrl(url: string): string {
  const semResto = url.replace(/[?#].*$/, '').replace(/(?::\d+)+$/, '');
  const ultimo = semResto.split('/').filter(Boolean).pop() ?? '';
  return /^[\w.-]{1,60}\.(?:m?js|css|html|wasm|json)$/i.test(ultimo) ? ultimo : '<url>';
}

/**
 * Limpa a mensagem para não levar dado de ninguém e para juntar as iguais: uma linha só; URL vira o nome do arquivo;
 * caminho com consulta perde a consulta; caminho local, e-mail, id, IP, token, chave, código de desafio ou do
 * torcedor e número longo viram marcador. Depois corta em MAX_MENSAGEM. Rodar duas vezes dá o mesmo resultado.
 */
export function limparMensagem(texto: unknown): string {
  let s = typeof texto === 'string' ? texto : texto == null ? '' : String(texto);
  s = s.slice(0, 4 * MAX_MENSAGEM);
  s = s
    .replace(/[\p{Cc}\p{Zl}\p{Zp}]+/gu, ' ')
    .replace(/\b(?:blob|data|about|javascript):[^\s'"`()<>]*/gi, '<url>')
    .replace(/\b[a-z][a-z0-9+.-]*:\/\/[^\s'"`()<>[\]{}]*/gi, (u) => arquivoDaUrl(u))
    .replace(/(?:\b[A-Za-z]:\\|\\\\|~\/|\/(?:Users|home|var|private|data|storage|mnt|tmp|root|sdcard)\/)[^\s'"`()<>]*/g, '<caminho>')
    // Caminho sem esquema com consulta ou âncora ("GET /x?codigo=…"): fica só o caminho.
    .replace(/(\/[^\s?#'"`()<>]*)[?#][^\s'"`()<>]+/g, '$1')
    .replace(/\bBearer\s+[^\s'"`()<>]+/gi, 'Bearer <token>')
    .replace(/\bsb_(?:publishable|secret)_[^\s'"`()<>]*/gi, '<chave>')
    .replace(/\beyJ[\w-]*/g, '<token>')
    .replace(/[^\s@'"`()<>,;]+(?:@|%40)[^\s@'"`()<>,;]+/gi, '<email>')
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, '<id>')
    .replace(/(?<![\w.])\d{1,3}(?:\.\d{1,3}){3}(?![\w.])/g, '<ip>')
    .replace(/(?<![\w:])(?:[0-9a-f]{1,4}:){3,7}[0-9a-f]{1,4}(?![\w:])|(?<![\w:])[0-9a-f:]*::[0-9a-f:]*[0-9a-f](?![\w:])/gi, '<ip>')
    // Token (chave, hash longo): 20 ou mais letras, números, _ e -, com algum número, ou 24 ou mais com maiúscula e
    // minúscula. O nome de um arquivo do jogo ("lancesPartida-Bx9kQ2aZ.js") fica.
    .replace(/(?<![A-Za-z0-9-])(?=[\w-]*\d)[\w-]{20,}(?![\w-]|\.(?:m?js|css|html|wasm|json)\b)/g, '<token>')
    .replace(/(?<![A-Za-z0-9-])(?=[\w-]*[A-Z])(?=[\w-]*[a-z])[\w-]{24,}(?![\w-]|\.(?:m?js|css|html|wasm|json)\b)/g, '<token>')
    // Código de 8 (desafio, torcedor): com letra e número; só letras, quando é o alfabeto do código do torcedor
    // (maiúsculas sem I, L e O) ou vem logo depois de "=", ":", "_", "#" ou de "código"/"desafio". Fora o hash no
    // nome de arquivo ("index-AbC12345.js").
    .replace(/(?<![A-Za-z0-9-])(?=[a-z]*\d)(?=\d*[a-z])[a-z0-9]{8}(?![A-Za-z0-9-])/gi, '<codigo>')
    .replace(/(?<![A-Za-z0-9-])[A-HJKMNP-Z2-9]{8}(?![A-Za-z0-9-])/g, '<codigo>')
    .replace(/(?<=[=:_#]|\b(?:c[oó]digo|desafio|code|x1)\s*[:=]?\s*)[a-z0-9]{8}(?![A-Za-z0-9-])/gi, '<codigo>')
    // Número longo (telefone, CPF, cartão), com ou sem separador.
    .replace(/(?<![\w-])\+?\d(?:[\d.\-/ ()]*\d){7,}/g, '<n>')
    .replace(/\s+/g, ' ')
    .trim();
  return Array.from(s).slice(0, MAX_MENSAGEM).join('');
}

/**
 * Nome da tela em que a pessoa estava: o `rota.tela` do irPara (src/app.ts), uma lista fechada, sem parâmetros.
 * Antes da 1ª tela, "carregando"; fora do formato, "outra". O hash do endereço não entra: o jogo navega na memória e
 * o hash só existe nos links de entrada, que vêm de fora.
 */
export function nomeDaTela(tela: string | null | undefined): string {
  if (!tela) return 'carregando';
  return TELA.test(tela) ? tela : 'outra';
}

/** Versão publicada: o hash do index-*.js que o Vite gera. Fora do formato, "desconhecida". */
export function versaoDoScript(src: string | null | undefined): string {
  const m = /\/index-([A-Za-z0-9_-]{1,16})\.js(?:$|[?#])/.exec(src ?? '');
  return m ? m[1] : VERSAO_DESCONHECIDA;
}

/** Código do motivo que o erro traz (`codigo`, como os do servidor); senão ''. */
export function motivoDoErro(e: unknown): string {
  const codigo = (e as { codigo?: unknown } | null)?.codigo;
  return typeof codigo === 'string' && MOTIVO.test(codigo) ? codigo.toLowerCase() : '';
}

/**
 * Erro que não vale mandar: sem mensagem, o "Script error." de script de outro site (o navegador esconde o resto)
 * ou erro de arquivo que não é do jogo (extensão, script injetado). `arquivo` vazio conta como do jogo.
 */
export function deveIgnorar(mensagem: string, arquivo: string | undefined, origemDoSite: string): boolean {
  if (!mensagem.trim() || /^script error\.?$/i.test(mensagem.trim())) return true;
  return !!arquivo && !arquivo.startsWith(`${origemDoSite}/`);
}

/** Confere o que chegou na função: devolve o erro limpo, ou null se não serve. A mensagem é limpa de novo. */
export function conferirErro(x: unknown): ErroDoNavegador | null {
  if (!x || typeof x !== 'object' || Array.isArray(x)) return null;
  const o = x as Record<string, unknown>;
  const mensagem = limparMensagem(typeof o.mensagem === 'string' ? o.mensagem : '');
  if (!mensagem) return null;
  if (typeof o.tela !== 'string' || !TELA.test(o.tela)) return null;
  if (typeof o.versao !== 'string' || !VERSAO.test(o.versao)) return null;
  const qualidade = o.qualidade ?? '';
  if (typeof qualidade !== 'string' || (qualidade !== '' && !(QUALIDADES as readonly string[]).includes(qualidade))) return null;
  const motivo = o.motivo ?? '';
  if (typeof motivo !== 'string' || (motivo !== '' && !MOTIVO.test(motivo))) return null;
  if (typeof o.tipo !== 'string' || !(TIPOS as readonly string[]).includes(o.tipo)) return null;
  return { mensagem, tela: o.tela, versao: o.versao, qualidade, motivo: motivo.toLowerCase(), tipo: o.tipo as TipoErro };
}

/** HMAC-SHA256 em hexadecimal. */
async function hmac(segredo: string, texto: string): Promise<string> {
  const te = new TextEncoder();
  const chave = await crypto.subtle.importKey('raw', te.encode(segredo), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const bytes = await crypto.subtle.sign('HMAC', chave, te.encode(texto));
  return [...new Uint8Array(bytes)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Chave do limite por minuto da função `erro`: a impressão da sessão ou, sem sessão, do IP. Só ela vai para
 * `erros_limite`, que guarda o minuto corrente; nunca fica junto dos erros. Prefixo próprio, diferente do funil.
 */
export async function chaveDoLimiteErro(origem: { sessao: string } | { ip: string }, segredo: string): Promise<string> {
  const texto = 'sessao' in origem ? `sessao:${origem.sessao}` : `ip:${origem.ip}`;
  return (await hmac(segredo, `erro-limite:${texto}`)).slice(0, 32);
}

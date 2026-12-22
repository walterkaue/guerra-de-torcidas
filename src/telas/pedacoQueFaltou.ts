// Um pedaço de tela não baixou (main.ts, `sobDemanda`; blocos.ts, `baixarPedaco`): falta internet ou saiu versão nova
// com a aba aberta? Regra em jogo/versaoNova.ts. O destino atravessa a recarga no `history.state` da própria aba: nada
// fica guardado no aparelho.

import type { Rota } from '../app';
import { oQueFazer, pacoteDaPagina, type OQueFazer } from '../jogo/versaoNova';

interface Recarga {
  versaoNova: string;
  rota: Rota;
}

/** Lido uma vez, na abertura, antes de main.ts limpar o endereço. */
const recarga: Recarga | null = (() => {
  if (typeof history === 'undefined') return null;
  const r = (history.state as { recarga?: Recarga } | null)?.recarga;
  if (!r) return null;
  history.replaceState(null, '');
  return r;
})();

/** Para onde a pessoa ia quando a página recarregou sozinha. */
export const rotaRetomada = (): Rota | undefined => recarga?.rota;

const aberto = (): string | null => pacoteDaPagina(document.documentElement.innerHTML);

async function publicado(): Promise<string | null> {
  try {
    // `reload` passa por cima da cópia do navegador e a atualiza: a recarga já pega a página nova.
    const resp = await fetch('/', { cache: 'reload' });
    return resp.ok ? pacoteDaPagina(await resp.text()) : null;
  } catch {
    return null;
  }
}

/** Diz por que faltou. `recarregar`: a página já está recarregando, e abre em `rota`. */
export async function porQueFaltou(rota: Rota, podeRecarregar = true): Promise<OQueFazer> {
  const novo = await publicado();
  const fazer = oQueFazer({ aberto: aberto(), publicado: novo, jaRecarregouPor: recarga?.versaoNova, tela: rota.tela });
  if (fazer !== 'recarregar') return fazer;
  if (!podeRecarregar) return 'avisar';
  try {
    history.replaceState({ recarga: { versaoNova: novo!, rota } satisfies Recarga }, '');
  } catch {
    return 'avisar';
  }
  location.reload();
  return 'recarregar';
}

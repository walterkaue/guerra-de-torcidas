// De qual rede a pessoa chegou e por onde o link foi (`?de=tt`, `?de=igb`; listas fechadas em src/jogo/funil.ts).
// Conta "chegou" uma vez por carga e "entrou" quando, na mesma visita, um aparelho sem time conclui a escolha do
// time. Só o nome da rede e o do por onde ficam na aba (sessionStorage, para atravessar uma recarga): nunca no
// gdt:prefs, nunca ligados a torcedor, sessão ou IP.

import { ONDES, origemDoLink, ORIGENS, type EventoFunil, type Origem, type OrigemDoLink } from '../jogo/funil';
import { contar } from './funil';

/** "entrou" ligado desde que o Kauê aprovou a frase da "Contagem de uso" nos Termos (docs/termos-x-jogo.md, "Origem por rede"). */
export const ENTROU_LIGADO = true;

const CHAVE = 'gdt:origem';

const em = <T extends readonly string[]>(lista: T, v: string | undefined): v is T[number] => v !== undefined && lista.includes(v);

/** Como a origem fica na aba: `instagram` ou `instagram:bio`. */
const paraGuardar = (o: OrigemDoLink): string => (o.meio ? `${o.tipo}:${o.meio}` : o.tipo);

/** Lê o que ficou na aba; qualquer coisa fora das listas (valor mexido à mão) dá null. */
function guardado(texto: string | null): OrigemDoLink | null {
  const [tipo, meio, ...resto] = (texto ?? '').split(':');
  if (resto.length || !em(ORIGENS, tipo)) return null;
  if (meio === undefined) return { tipo };
  return em(ONDES, meio) ? { tipo, meio } : null;
}

interface Guarda {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export function criarOrigem(d: { contar: (e: EventoFunil) => void; guarda: Guarda | null; entrouLigado: boolean }) {
  let origem: OrigemDoLink | null = null;
  let chegou = false;
  /** Aba anônima ou armazenamento bloqueado: segue só pela memória. */
  const naGuarda = <T>(fn: (g: Guarda) => T): T | null => {
    try {
      return d.guarda ? fn(d.guarda) : null;
    } catch {
      return null;
    }
  };
  return {
    /** Na abertura da página, com `location.search`. Devolve a rede do link (null sem `?de=` válido). */
    chegar(busca: string): Origem | null {
      if (chegou) return origem?.tipo ?? null;
      chegou = true;
      const doLink = origemDoLink(busca);
      if (doLink) {
        origem = doLink;
        naGuarda((g) => g.setItem(CHAVE, paraGuardar(doLink)));
        d.contar({ ev: 'chegou', ...doLink });
        return doLink.tipo;
      }
      // Recarga na mesma aba (o endereço já foi limpo): a origem continua valendo para o "entrou".
      origem = guardado(naGuarda((g) => g.getItem(CHAVE)));
      return null;
    },
    /** Um aparelho sem time concluiu a escolha do time: conta uma vez e esquece a origem. */
    entrou(): void {
      if (!origem) return;
      if (d.entrouLigado) d.contar({ ev: 'entrou', ...origem });
      origem = null;
      naGuarda((g) => g.removeItem(CHAVE));
    },
  };
}

function guardaDaAba(): Guarda | null {
  try {
    return typeof sessionStorage == 'undefined' ? null : sessionStorage;
  } catch {
    return null;
  }
}

/** A origem desta visita (uma por carga da página). */
export const origem = criarOrigem({ contar, guarda: guardaDaAba(), entrouLigado: ENTROU_LIGADO });

// De qual rede a pessoa chegou (`?de=tt`, lista fechada em src/jogo/funil.ts). Conta "chegou" uma vez por carga e
// "entrou" quando, na mesma visita, um aparelho sem time conclui a escolha do time. Só o nome da rede fica na aba
// (sessionStorage, para atravessar uma recarga): nunca no gdt:prefs, nunca ligado a torcedor, sessão ou IP.

import { origemDoLink, ORIGENS, type EventoFunil, type Origem } from '../jogo/funil';
import { contar } from './funil';

/**
 * "entrou" desligado até o Kauê aprovar a frase dos Termos (docs/termos-x-jogo.md, "Origem por rede"): a frase de
 * hoje fala em "links abertos", que cobre o "chegou".
 */
export const ENTROU_LIGADO = false;

const CHAVE = 'gdt:origem';

interface Guarda {
  getItem(k: string): string | null;
  setItem(k: string, v: string): void;
  removeItem(k: string): void;
}

export function criarOrigem(d: { contar: (e: EventoFunil) => void; guarda: Guarda | null; entrouLigado: boolean }) {
  let origem: Origem | null = null;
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
      if (chegou) return origem;
      chegou = true;
      const doLink = origemDoLink(busca);
      if (doLink) {
        origem = doLink;
        naGuarda((g) => g.setItem(CHAVE, doLink));
        d.contar({ ev: 'chegou', tipo: doLink });
        return doLink;
      }
      // Recarga na mesma aba (o endereço já foi limpo): a origem continua valendo para o "entrou".
      const guardada = naGuarda((g) => g.getItem(CHAVE));
      origem = (ORIGENS as readonly string[]).includes(guardada ?? '') ? (guardada as Origem) : null;
      return null;
    },
    /** Um aparelho sem time concluiu a escolha do time: conta uma vez e esquece a origem. */
    entrou(): void {
      if (!origem) return;
      if (d.entrouLigado) d.contar({ ev: 'entrou', tipo: origem });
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

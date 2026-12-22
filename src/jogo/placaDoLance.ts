// Quem abre o link de um lance (#lance/… ou #disputa/…) e é novo passa pela escolha do time e pela idade antes da ficha:
// uma placa curta, nas duas telas, diz qual lance é esse (docs/jogos/lances.md, "Link do lance"). Só título, clube e
// ano: nome de pessoa fica na ficha. Puro: quem baixa o catálogo é telas/placaDoLance.ts.

import type { Rota } from '../app';

/** O mesmo prefixo de `itemPenaltis` (regraLances.ts), sem puxar as tabelas de pontos para a primeira carga. */
const PENALTIS = 'penaltis:';

export interface ItemDoCatalogo {
  id: string;
  titulo: string;
  clube: string;
  /** AAAA-MM-DD */
  data: string;
}

/** O lance do link que segue nesta rota (a escolha do time ou a triagem a caminho dele). Desafio tem a placa dele. */
export function lanceDaRota(rota: Rota): string | undefined {
  if (rota.tela === 'times') return rota.desafio ? undefined : rota.lance;
  if (rota.tela === 'triagem' && rota.depois.tela === 'lances' && !rota.depois.desafio) return rota.depois.lance;
  return undefined;
}

/** O item do catálogo, ou undefined se o id do link não existe mais. */
export const itemDoCatalogo = (id: string, lances: readonly ItemDoCatalogo[], disputas: readonly ItemDoCatalogo[]): ItemDoCatalogo | undefined =>
  id.startsWith(PENALTIS) ? disputas.find((d) => d.id === id.slice(PENALTIS.length)) : lances.find((l) => l.id === id);

export const linhaDaPlaca = (clube: string, data: string): string => `${clube}, ${data.slice(0, 4)}. Agora quem bate é você.`;

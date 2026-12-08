// A leitura das medalhas da própria pessoa, igual para Tabela > Conquistas e o bloco "Conquistas" do Perfil: a ficha de
// cada item (lance ou disputa de pênaltis) e a montagem de minhas_medalhas(). Uma regra só, em um lugar só.

import { DISPUTAS } from '../dados/disputas';
import { LANCES } from '../dados/lances';
import { itemPenaltis } from '../jogo/regraLances';
import { ehItemPenaltis, montarMedalhas, type FichaDoLance, type LinhaMedalha } from '../jogo/lancesTextos';

/**
 * Ficha de cada item da lista. Os itens de pênaltis (`penaltis:<disputa>`) entram antes e depois do corte
 * (docs/jogos/lances.md); disputa ou lance que saiu do catálogo fica de fora.
 */
export function fichaDaMedalha(id: string): FichaDoLance | undefined {
  if (ehItemPenaltis(id)) {
    const d = DISPUTAS.find((x) => itemPenaltis(x.id) === id);
    return d && { titulo: d.titulo, clube: d.clube };
  }
  const l = LANCES.find((x) => x.id === id);
  return l && { titulo: l.titulo, clube: l.clube };
}

/** "Suas medalhas" montadas a partir de minhas_medalhas(): por clube e por lance. */
export const medalhasDaPessoa = (linhas: readonly LinhaMedalha[]) => montarMedalhas(linhas, fichaDaMedalha);

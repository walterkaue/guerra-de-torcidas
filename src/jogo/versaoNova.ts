// Aba aberta antes de uma publicação: o pedaço de tela que ela pede tem o nome da versão antiga e não existe mais no
// site. O erro é igual ao de quem está sem internet, então quem decide é a página publicada: se o pacote dela é outro,
// saiu versão nova. Puro: sem DOM nem rede (quem busca e recarrega é telas/pedacoQueFaltou.ts).

import type { Rota } from '../app';

/** Nome do pacote inicial dentro do HTML da página (`index-AbC123.js`); null em desenvolvimento ou página estranha. */
export const pacoteDaPagina = (html: string): string | null => /\/assets\/(index-[\w-]+\.js)/.exec(html)?.[1] ?? null;

export type OQueFazer = 'semRede' | 'recarregar' | 'avisar';

/**
 * `recarregar` só uma vez por versão nova (`jaRecarregouPor`) e nunca no resultado: ali a partida acabou de fechar e a
 * recarga some com a tela, então quem escolhe a hora é a pessoa (`avisar`).
 */
export function oQueFazer(o: {
  aberto: string | null;
  /** null: a página publicada não respondeu. */
  publicado: string | null;
  jaRecarregouPor?: string | null;
  tela: Rota['tela'];
}): OQueFazer {
  if (!o.aberto || !o.publicado || o.aberto === o.publicado) return 'semRede';
  if (o.jaRecarregouPor === o.publicado || o.tela === 'resultado' || o.tela === 'provaResultado') return 'avisar';
  return 'recarregar';
}

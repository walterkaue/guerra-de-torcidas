// A placa do lance do link na escolha do time e na triagem (regra em jogo/placaDoLance.ts). O catálogo baixa por import()
// (não pesa na 1ª carga, e a tela dos Lances usa o mesmo logo depois); até ele chegar, a vaga já tem a altura da placa,
// para nada pular. Lance que não existe mais, ou sem rede: a vaga some.
// O link do Time do Dia usa o mesmo lugar, com texto fixo (jogo/placaDoDia.ts): já sai pronto, sem baixar nada.

import '../estilos/convite.css';
import { esc, type Rota } from '../app';
import { timePorId } from '../dados/times';
import { linhaDoDia, TITULO_DO_DIA } from '../jogo/placaDoDia';
import { itemDoCatalogo, lanceDaRota, linhaDaPlaca } from '../jogo/placaDoLance';

const placaDoDia = (linha: string): string =>
  `<section class="placa filete placa-triagem" data-placa-dia><p><strong>${TITULO_DO_DIA}</strong><span>${esc(linha)}</span></p></section>`;

/** A placa do que o link trouxe: o Time do Dia, pronta, ou a vaga do lance, que `preencherVagaDoLance` completa. */
export function vagaDoLink(rota: Rota): string {
  const dia = linhaDoDia(rota);
  return dia ? placaDoDia(dia) : vagaDoLance(rota);
}

const vagaDoLance = (rota: Rota): string =>
  lanceDaRota(rota) ? '<section class="placa filete placa-triagem placa-lance" data-placa-lance aria-busy="true"><p><strong>&nbsp;</strong><span>&nbsp;</span></p></section>' : '';

export function preencherVagaDoLance(root: ParentNode, rota: Rota): void {
  const id = lanceDaRota(rota);
  const vaga = root.querySelector<HTMLElement>('[data-placa-lance]');
  if (!id || !vaga) return;
  Promise.all([import('../dados/lances'), import('../dados/disputas'), import('../dados/adversarios')]).then(
    ([{ LANCES }, { DISPUTAS }, { SELECAO }]) => {
      const item = itemDoCatalogo(id, LANCES, DISPUTAS);
      if (!item) return vaga.remove();
      const clube = timePorId(item.clube) ?? SELECAO;
      vaga.style.setProperty('--c1', clube.cores[0]);
      vaga.style.setProperty('--c2', clube.cores[1]);
      vaga.removeAttribute('aria-busy');
      vaga.innerHTML = `<p><strong>${esc(item.titulo)}</strong><span>${esc(linhaDaPlaca(clube.nome, item.data))}</span></p>`;
    },
    () => vaga.remove(),
  );
}

// "Curtiu o jogo?" no resultado, a partir da 2ª partida (regras em jogo/curtiu.ts). Um toque manda a resposta pelo mesmo
// envio do "Achei um erro", com o jogo na tela ("resultado · Prova"). "Faltou algo" abre o campo de texto em seguida;
// "Deu problema" mostra no mesmo lugar os motivos de um toque, e só "Outra coisa" abre o campo de texto.

import '../estilos/curtiu.css';
import { irPara } from '../app';
import { prefs } from '../estado';
import { MOTIVOS_PROBLEMA, RESPOSTAS_CURTIU, telaDoCurtiu } from '../jogo/curtiu';
import type { JogoFunil } from '../jogo/funil';
import { enviarFeedback } from '../servidor/api';

/** Põe a pergunta em `el` (o lugar de convite que `umConvite` deu). Só gasta a vez quando a pessoa chega a ver. */
export function perguntarSeCurtiu(el: HTMLElement | null, jogo: JogoFunil | null = null): void {
  if (!el) return;
  const tela = telaDoCurtiu(jogo);
  el.innerHTML = `<section class="pergunta-curtiu" aria-label="Curtiu o jogo?">
    <p class="rotulo">Curtiu o jogo?</p>
    <div class="curtiu-botoes">
      ${RESPOSTAS_CURTIU.map((r) => `<button type="button" data-curtiu="${r.id}">${r.rotulo}</button>`).join('')}
    </div>
    <p class="curtiu-nota" role="status">Um toque responde. Vai pelo "Achei um erro", só com a tela e o modelo do navegador.</p>
  </section>`;
  const bloco = el.firstElementChild as HTMLElement;
  const nota = bloco.querySelector<HTMLElement>('.curtiu-nota')!;
  const botoes = [...bloco.querySelectorAll<HTMLButtonElement>('[data-curtiu]')];
  const visto = () => prefs.set({ curtiuVisto: true });

  // O bloco fica depois da dobra: a vez só conta quando metade dele aparece acima da barra de baixo, que cobre o fim
  // da tela. Sem o observador, conta já.
  const barra = Math.ceil(document.querySelector('.res-acoes')?.getBoundingClientRect().height ?? 0);
  if (typeof IntersectionObserver === 'undefined') visto();
  else {
    const olho = new IntersectionObserver(
      (es) => {
        if (!es.some((e) => e.isIntersecting)) return;
        olho.disconnect();
        visto();
      },
      { threshold: 0.5, rootMargin: `0px 0px -${barra}px 0px` },
    );
    olho.observe(bloco);
  }

  /** Manda um texto fixo; deu certo, tira os botões e agradece; sem rede, deixa tentar de novo. */
  const mandar = (lista: HTMLButtonElement[], tipo: 'bug' | 'ideia' | 'outro', texto: string, valeu: string) => {
    lista.forEach((o) => (o.disabled = true));
    enviarFeedback(tipo, texto, tela).then(
      () => {
        bloco.querySelector('.curtiu-botoes')?.remove();
        nota.textContent = valeu;
      },
      () => {
        lista.forEach((o) => (o.disabled = false));
        nota.textContent = 'Sem conexão agora. Tenta de novo em instantes.';
      },
    );
  };

  /** Depois de "Deu problema": os motivos de um toque, no mesmo lugar. */
  const mostrarMotivos = () => {
    bloco.querySelector('.rotulo')!.textContent = 'O que aconteceu?';
    const lugar = bloco.querySelector<HTMLElement>('.curtiu-botoes')!;
    lugar.classList.add('curtiu-motivos');
    lugar.innerHTML = MOTIVOS_PROBLEMA.map((m) => `<button type="button" data-motivo="${m.id}">${m.rotulo}</button>`).join('');
    nota.textContent = 'Um toque já ajuda. Escrever é só se quiser, em "Outra coisa".';
    const motivos = [...lugar.querySelectorAll<HTMLButtonElement>('[data-motivo]')];
    motivos[0]?.focus({ preventScroll: true });
    for (const b of motivos)
      b.addEventListener('click', () => {
        const m = MOTIVOS_PROBLEMA.find((x) => x.id === b.dataset.motivo)!;
        if (m.abreTexto || !m.texto) return irPara({ tela: 'feedback', de: tela, tipo: 'bug' });
        mandar(motivos, 'bug', m.texto, 'Anotado! Valeu por avisar.');
      });
  };

  for (const b of botoes)
    b.addEventListener('click', () => {
      const r = RESPOSTAS_CURTIU.find((x) => x.id === b.dataset.curtiu)!;
      visto();
      if (r.abreTexto || r.mostraMotivos) {
        // O toque já vai sozinho; sem rede, o motivo ou a tela do texto avisam quando a pessoa mandar.
        enviarFeedback(r.tipo, r.texto, tela).catch(() => undefined);
        if (r.mostraMotivos) return mostrarMotivos();
        irPara({ tela: 'feedback', de: tela, tipo: r.tipo });
        return;
      }
      mandar(botoes, r.tipo, r.texto, 'Anotado! Valeu por responder.');
    });
}

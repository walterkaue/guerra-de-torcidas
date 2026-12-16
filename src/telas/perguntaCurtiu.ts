// "Curtiu o jogo?" no resultado, a partir da 2ª partida (regras em jogo/curtiu.ts). Um toque manda a resposta pelo mesmo
// envio do "Achei um erro"; "Faltou algo" e "Deu problema" abrem o campo de texto em seguida, para quem quiser contar mais.

import '../estilos/curtiu.css';
import { irPara } from '../app';
import { prefs } from '../estado';
import { RESPOSTAS_CURTIU } from '../jogo/curtiu';
import { enviarFeedback } from '../servidor/api';

/** Põe a pergunta em `el` (o lugar de convite que `umConvite` deu). Só gasta a vez quando a pessoa chega a ver. */
export function perguntarSeCurtiu(el: HTMLElement | null): void {
  if (!el) return;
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

  for (const b of botoes)
    b.addEventListener('click', () => {
      const r = RESPOSTAS_CURTIU.find((x) => x.id === b.dataset.curtiu)!;
      visto();
      const envio = enviarFeedback(r.tipo, r.texto, 'resultado');
      if (r.abreTexto) {
        // O toque já vai sozinho; sem rede, a tela que abre avisa quando a pessoa mandar o texto.
        envio.catch(() => undefined);
        irPara({ tela: 'feedback', de: 'resultado', tipo: r.tipo });
        return;
      }
      botoes.forEach((o) => (o.disabled = true));
      envio.then(
        () => {
          bloco.querySelector('.curtiu-botoes')?.remove();
          nota.textContent = 'Anotado! Valeu por responder.';
        },
        () => {
          botoes.forEach((o) => (o.disabled = false));
          nota.textContent = 'Sem conexão agora. Tenta de novo em instantes.';
        },
      );
    });
}

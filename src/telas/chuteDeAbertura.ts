// Chute de abertura (docs/jogos/contas.md, "Primeiro acesso"): a 1ª tela de quem é novo é um pênalti de verdade, no campo
// do jogo, antes do time e da idade. A moldura (marca, faixa e links) está no index.html e já aparece enquanto o jogo
// baixa; o campo entra nela quando chega (telas/chuteCena.ts). Não vale ponto e não deixa rastro: nada é guardado no
// aparelho, contado nem mandado ao servidor por causa dele. A contagem de uso começa na escolha do time.

import '../estilos/chute.css';
import { irPara, type GolDeAbertura, type Rota } from '../app';

/** A moldura do index.html (<script id="chute">): a mesma antes e depois de o JS chegar, para a tela não pular. */
const moldura = (): string => (window as { __chute?: string }).__chute ?? '';

const escolhaDoTime = (gol?: GolDeAbertura): Rota => ({ tela: 'times', depois: 'primeiraDisputa', primeira: true, gol });

/** O gol que a pessoa acabou de fazer, para o alto da escolha do time. */
export const cenaDoGol = (gol: GolDeAbertura): string => `<img class="chute-foto" src="${gol.foto}" alt="">`;

export function telaChute(root: HTMLElement): (() => void) | void {
  root.innerHTML = moldura();
  const palco = root.querySelector<HTMLElement>('.chute-palco');
  if (!palco) return irPara(escolhaDoTime());
  let saiu = false;
  let limpar: (() => void) | undefined;
  const link = (acao: string, rota: Rota) =>
    root.querySelector(`[data-acao="${acao}"]`)!.addEventListener('click', (e) => {
      e.preventDefault();
      irPara(rota);
    });
  link('termos', { tela: 'termos', de: { tela: 'chute' } });
  link('outro-aparelho', { tela: 'entrar', de: 'chute' });
  link('pular', escolhaDoTime());
  import('./chuteCena').then(
    (m) => {
      if (!saiu) limpar = m.montarChute(root, (gol) => irPara(escolhaDoTime(gol)));
    },
    // Sem o campo (rede caiu no meio): a pessoa segue para o time em vez de ficar olhando.
    () => {
      if (!saiu) irPara(escolhaDoTime());
    },
  );
  return () => {
    saiu = true;
    limpar?.();
  };
}

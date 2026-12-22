// Chute de abertura (docs/jogos/contas.md, "Primeiro acesso"): a 1ª tela de quem é novo é um pênalti de um toque, antes
// do time e da idade. O desenho e o gesto moram no index.html (<script id="chute">), para a bola sair antes de o JS
// chegar; aqui só entram os links do pé e o caminho para a escolha do time. Não vale ponto e não deixa rastro: nada é
// guardado no aparelho, contado nem mandado ao servidor por causa dele. A contagem de uso começa na escolha do time.

import '../estilos/chute.css';
import { irPara, type GolDeAbertura, type Rota } from '../app';

interface ChuteDaCasca {
  voando: boolean;
  gol: GolDeAbertura | null;
  depois: ((gol: GolDeAbertura) => void) | null;
  cena(gol: GolDeAbertura | null): string;
  montar(el: HTMLElement, depois?: (gol: GolDeAbertura) => void): void;
}

const daCasca = (): ChuteDaCasca | undefined => (window as { __chute?: ChuteDaCasca }).__chute;

const escolhaDoTime = (gol?: GolDeAbertura): Rota => ({ tela: 'times', depois: 'primeiraDisputa', primeira: true, gol });

/** O gol com a bola na rede, para o alto da escolha do time. */
export const cenaDoGol = (gol: GolDeAbertura): string => daCasca()?.cena(gol) ?? '';

/** A abertura de quem é novo: se a pessoa já chutou enquanto o jogo baixava, segue dali; senão, a tela do chute. */
export function abrirPeloChute(): void {
  const c = daCasca();
  if (!c) return irPara(escolhaDoTime());
  if (c.gol) return irPara(escolhaDoTime(c.gol));
  if (c.voando) c.depois = (gol) => irPara(escolhaDoTime(gol));
  else irPara({ tela: 'chute' });
}

export function telaChute(root: HTMLElement): (() => void) | void {
  const c = daCasca();
  if (!c) return irPara(escolhaDoTime());
  let saiu = false;
  c.montar(root, (gol) => {
    if (!saiu) irPara(escolhaDoTime(gol));
  });
  const link = (acao: string, rota: Rota) =>
    root.querySelector(`[data-acao="${acao}"]`)!.addEventListener('click', (e) => {
      e.preventDefault();
      irPara(rota);
    });
  link('termos', { tela: 'termos', de: { tela: 'chute' } });
  link('outro-aparelho', { tela: 'entrar', de: 'chute' });
  return () => {
    saiu = true;
  };
}

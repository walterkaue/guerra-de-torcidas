// O campo do chute de abertura: a cobrança do Aquecimento (aquecimento/penalti.ts), com o mesmo motor, estádio, goleiro,
// batedor e arraste da partida. O goleiro sempre erra o canto; se a pessoa manda pra fora ou na trave, bate de novo.
// Não deixa rastro: nada é guardado, contado nem mandado (telas/casca.test.ts confere).

import '../estilos/aquecimento.css';
import { type GolDeAbertura } from '../app';
import { corDeTexto, ID_OUTRO, timePorId, TIMES } from '../dados/times';
import { somRede, somTorcida } from '../jogo/som';
import { estacaoPenalti } from './aquecimento/penalti';

/** O que a faixa diz enquanto a bola está na marca. */
const CONVITE = 'Chute de abertura: arraste da bola pro gol.';
const DE_NOVO = 'Não entrou. Bola na marca: bate de novo!';
/** O gol fica na tela antes da escolha do time; a cobrança perdida, antes da bola nova. */
const MS_DO_GOL = 1500;
const MS_DE_NOVO = 1300;
/** Quando a foto sai: a rede já balançou e a tremida passou. */
const MS_DA_FOTO = 420;

/** Ninguém escolheu time ainda: a arquibancada tem gente de todas as torcidas, e o batedor vai de branco e amarelo. */
const TORCIDA_DE_TODO_MUNDO = {
  cores: ['#f5f5f0', '#e9c75a'] as const,
  outros: [...new Set(TIMES.filter((t) => t.id !== ID_OUTRO).flatMap((t) => t.cores))],
};

export function montarChute(root: HTMLElement, depois: (gol: GolDeAbertura) => void): () => void {
  const palco = root.querySelector<HTMLElement>('.chute-palco')!;
  const faixa = root.querySelector<HTMLElement>('.instrucao')!;
  const grito = root.querySelector<HTMLElement>('.grito')!;
  const tela = root.querySelector<HTMLElement>('.chute')!;
  // Link com ?time=: o campo já vem com a cor e a torcida desse time (a escolha continua sendo da pessoa).
  const sugerido = timePorId(new URLSearchParams(location.search).get('time'));
  const doLink = sugerido?.id === ID_OUTRO ? undefined : sugerido;
  const time = doLink ?? { ...timePorId(ID_OUTRO)!, cores: TORCIDA_DE_TODO_MUNDO.cores as [string, string] };
  const reduzido = matchMedia('(prefers-reduced-motion: reduce)').matches;
  tela.style.setProperty('--c1', doLink ? time.cores[0] : '#101512');
  tela.style.setProperty('--txt', doLink ? corDeTexto(time.cores[0]) : '#f5f5f0');
  let acabou = false;
  let limpar = (): void => {};
  let feito: GolDeAbertura = { foto: '', naEsquerda: false };
  const depoisDe = (ms: number, fn: () => void) => window.setTimeout(() => !acabou && fn(), ms);

  function gritar(texto: string): void {
    grito.querySelector('.grito-frase')!.textContent = texto;
    grito.classList.remove('pulso');
    void grito.offsetWidth;
    grito.classList.add('pulso');
  }

  function bater(convite: string): void {
    limpar();
    palco.replaceChildren();
    faixa.textContent = convite;
    limpar = estacaoPenalti({
      palco,
      time,
      reduzido,
      avisar: (texto) => (faixa.textContent = texto),
      concluir(entrou) {
        somTorcida(entrou ? 'festa' : 'uuuh');
        if (entrou) {
          somRede();
          gritar('GOL!');
          depoisDe(MS_DO_GOL, () => depois(feito));
        } else depoisDe(MS_DE_NOVO, () => bater(DE_NOVO));
      },
      abertura: {
        torcida: doLink ? undefined : TORCIDA_DE_TODO_MUNDO,
        gol: (canvas, quadro, bola) =>
          depoisDe(MS_DA_FOTO, () => (feito = { foto: fotografar(canvas, quadro, bola.y), naEsquerda: bola.x < quadro.x + quadro.w / 2 })),
      },
    });
  }

  bater(CONVITE);
  return () => {
    acabou = true;
    limpar();
  };
}

/** Recorta o gol do canvas na proporção do alto da escolha do time (390 × 150), sem deixar a bola de fora. */
function fotografar(canvas: HTMLCanvasElement, gol: { x: number; y: number; w: number; h: number }, bolaY: number): string {
  const escala = canvas.width / canvas.clientWidth;
  const w = Math.min(canvas.clientWidth, gol.w * 1.25);
  const h = (w * 150) / 390;
  const x = gol.x + gol.w / 2 - w / 2;
  const y = Math.max(0, Math.min(gol.y - h * 0.08, bolaY - h * 0.2), bolaY - h * 0.85);
  const foto = document.createElement('canvas');
  foto.width = Math.round(w * escala);
  foto.height = Math.round(h * escala);
  foto.getContext('2d')!.drawImage(canvas, x * escala, y * escala, w * escala, h * escala, 0, 0, foto.width, foto.height);
  return foto.toDataURL('image/jpeg', 0.85);
}

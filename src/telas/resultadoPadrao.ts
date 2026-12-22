// Resultado padrão dos jogos de partida, enxuto e em duas camadas (docs/visual.md, "Resultado").
// 1. Primeira dobra: título → placar → aviso, se não valeu → placa com os pontos e a "Sua nota", uma frase e a situação →
//    "Desafiar a galera" (ou "Mandar no grupo", sem código) → "Mostrar o resultado" → uma linha do que tem depois →
//    "Ver detalhes da partida". O único botão forte é o amarelo do rodapé.
// 2. "Mostrar o resultado" abre uma folha: a prévia da mensagem, Card, Stories, Emoji e Link.
// 3. "Ver detalhes da partida" abre logo embaixo, na mesma tela: a lembrança da disputa, as novidades (medalha, recorde,
//    3 melhores do dia), as placas, as outras frases, selos, Carreira e peça nova. Medalha, peça ou recorde: estrela no botão.
// 4. Um convite por vez (aviso de domingo, apoio, cidade, "Curtiu o jogo?"), depois dos detalhes.
// Comemoração (ligarConfete): papel picado nas cores do time e vibração, uma vez por resultado, em vitória, recorde
// novo, partida nas 3 melhores do dia, Time do Dia acertado e medalha nova (jogo/confete.ts).

import '../estilos/trofeus.css';
import { esc, irPara } from '../app';
import { prefs } from '../estado';
import { contar as contarFunil } from '../servidor/funil';
import { htmlDoAviso } from '../servidor/motivo';
import { corDeTexto, timePorId, type Time } from '../dados/times';
import type { JogoFunil, Meio, TipoX1 } from '../jogo/funil';
import { textoDoCompartilhar, type DadosDoCard } from '../jogo/cardPersonalizado';
import { contarResultado, jogoDoFunil, perguntaCurtiu } from '../jogo/curtiu';
import { criarComemoracao, pedacosDoConfete, type MotivoDoConfete } from '../jogo/confete';
import { selosDaPosicao, type Desempenho, type Minigame } from '../jogo/posicao';
import { convitePalpite } from '../jogo/palpiteAberto';
import {
  dividirFrases,
  htmlDoBalao,
  linkDoWhatsApp,
  mensagemParaLeitor,
  ordenarNovidades,
  temEstrela,
  type TipoNovidade,
} from '../jogo/resultadoDuasCamadas';
import { escreverNota, type SuaNota } from '../jogo/suaNota';
import { seloPre, selo } from './blocos';
import { abrirCardPersonalizado, desenharComAsEscolhas, prepararBonecoDoCard } from './cardPersonalizado';
import { medirBarraDeBaixo } from './alturaBarra';
import { convidarParaCidade, podeConvidarCidade } from './conviteCidade';
import { folhaNoHistorico, type FolhaNoHistorico } from './folhaNoHistorico';
import { icone } from './icones';
import { perguntarSeCurtiu } from './perguntaCurtiu';
import { qualidade } from './qualidade';
import { vibrar } from './toque';

const semMovimento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Uma novidade da partida, já em HTML: desce para o topo de "Ver detalhes da partida". */
export interface Novidade {
  tipo: TipoNovidade;
  html: string;
}

export interface PartesDoResultado {
  time: Time;
  /** Classe da tela (ex.: "resultado venceu"). */
  classe: string;
  /** Linha pequena em cima ("Na morte súbita", "Time do Dia #7"). */
  rotulo: string;
  /** "Vitória", "Derrota", "Achou!"… */
  titulo: string;
  /** Título em amarelo (ganhou) ou claro. */
  ganhou: boolean;
  /** Placar (HTML). */
  placar: string;
  /** Disputa histórica: o placar de verdade ("Final de 2018: foi 4 x 3."), em texto, no topo dos detalhes. */
  lembranca?: string;
  /** Pontos pro time; null quando o jogo não dá pontos. */
  pontos: { total: number; paraTime: string | null } | null;
  /** "Sua nota" (jogo/suaNota.ts), ao lado dos pontos; a zoeira dela é a primeira das frases. Só em partida que valeu. */
  nota?: SuaNota | null;
  /** Linha curta de situação embaixo dos pontos: o selo "Tá no placar" ou "Subindo pro placar…" (HTML). */
  situacao?: string;
  /** Detalhe em placas (HTML), em "Ver detalhes da partida". */
  detalhe: string;
  /** Frases do narrador (texto). A primeira vai na placa quando não há nota nem desafio recebido. */
  frases: readonly string[];
  /** Selos já prontos (HTML), nos detalhes. */
  selos?: string;
  /** Aviso de partida sem valer (sem rede, treino, sob suspeita…), em texto: na dobra, acima da placa. */
  aviso?: { texto: string; forte: boolean } | null;
  /** Desafio recebido: a linha "você x quem desafiou" (`htmlDoDuelo`), na placa, no lugar da frase. */
  duelo?: string | null;
  /** Medalha, recorde e 3 melhores do dia: no topo dos detalhes. */
  novidades?: readonly (Novidade | null)[];
  /** O texto que vai ao WhatsApp, inteiro (as funções do TEXTOS: textoShareLances, textoSharePenaltis…). */
  mensagem: string;
  /** A partida gerou código de desafio: "Desafiar a galera". Sem: "Mandar no grupo". */
  comDesafio: boolean;
  /**
   * J16 (06/11/2026), só nos Lances: "Mandar no grupo" manda o card com o texto pela folha de compartilhar (o link do
   * WhatsApp fica de reserva) e o botão Emoji sai (o placar em emoji é um quadradinho da tela "Seu card").
   */
  mandarCard?: boolean;
  /** Texto do botão principal. */
  maisUma: string;
  /** 1ª partida: o que tem amanhã. Só aparece se não houver o convite ao Palpite (uma linha só). */
  linhaDeAmanha?: string;
}

/** Selos da posição naquele jogo (novo recorde, posição na semana, recorde). */
export function htmlSelosDaPosicao(d: Desempenho | null, minigame: Minigame): string {
  return selosDaPosicao(d, minigame)
    .map((s) => selo(s.tom === 'ouro' ? `${icone('estrela')} ${esc(s.texto)}` : esc(s.texto), s.tom))
    .join('');
}

/** Recorde novo: os selos da posição, quando a partida bateu o recorde (aí eles não repetem no fim dos detalhes). */
export const novidadeDoRecorde = (d: Desempenho | null, minigame: Minigame): Novidade | null =>
  d?.novoRecorde ? { tipo: 'recorde', html: `<div class="selos">${htmlSelosDaPosicao(d, minigame)}</div>` } : null;

/** Entrou nas 3 melhores do dia, com a lista de hoje. */
export const novidadeDoTop3 = (linha: string | null): Novidade | null =>
  linha ? { tipo: 'top3', html: `<p class="res-linha-novidade">${icone('estrela')}<span>${esc(linha)}</span></p>` } : null;

/**
 * O resultado do desafio recebido: uma linha só, você × quem desafiou (sem apelido, "Rival do dia"), com o número de
 * quem venceu em amarelo. A placa inteira do duelo (bustos, gols, frase) fica nos detalhes.
 */
export function htmlDoDuelo(o: { voce: number; outro: number; nomeDoOutro: string | null; venceu: boolean }): string {
  const nome = o.nomeDoOutro?.trim() || 'Rival do dia';
  return `<p class="res-duelo-curto ${o.venceu ? 'venceu' : 'perdeu'}"><span class="so-leitor">${esc(`Desafio: você ${o.voce}, ${nome} ${o.outro}.`)}</span><span class="res-duelo-linha" aria-hidden="true">
        <span class="lado">Você</span><strong class="voce">${o.voce}</strong><em>x</em><strong class="outro">${o.outro}</strong><span class="lado">${esc(nome)}</span>
      </span></p>`;
}

/** Os formatos: Card, Stories, Emoji (onde existe) e Link. */
const formatos = (comEmoji: boolean) => `
  <button type="button" data-acao="card">${icone('imagem')}Card</button>
  <button type="button" data-acao="share">${icone('celular')}Stories</button>
  ${comEmoji ? `<button type="button" data-acao="emoji">${icone('sorriso')}Emoji</button>` : ''}
  <button type="button" data-acao="copiar">${icone('corrente')}Link</button>`;

/** Dois tiques cinza da mensagem enviada. */
const TIQUES = '<svg class="res-msg-tiques" viewBox="0 0 18 11" aria-hidden="true"><path d="M1 6l3 3 6-7M7 8l1 1 6-7"/></svg>';

/**
 * A folha do "Mostrar o resultado": a prévia da mensagem e os formatos. O balão é a mensagem de verdade (a mesma do link
 * do botão), escondido do leitor de tela, que lê a versão `so-leitor`, uma vez.
 */
const htmlDaFolha = (p: PartesDoResultado) => `<dialog class="ficha-lance res-folha" data-folha aria-labelledby="res-folha-titulo">
      <div class="ficha-corpo">
        <div class="ficha-topo">
          <h2 id="res-folha-titulo" class="res-folha-titulo">Mostrar o resultado</h2>
          <button type="button" class="ficha-fechar" data-fechar-folha aria-label="Fechar">✕</button>
        </div>
        <div class="res-msg">
          <p class="res-msg-rotulo" aria-hidden="true">Vai junto no WhatsApp</p>
          <p class="so-leitor">${esc(mensagemParaLeitor(p.mensagem))}</p>
          <p class="res-msg-balao" aria-hidden="true"><span class="res-msg-texto">${htmlDoBalao(p.mensagem, esc)}</span><span class="res-msg-hora">agora${TIQUES}</span></p>
        </div>
        <div class="formatos${p.mandarCard ? ' tres' : ''}" role="group" aria-label="Formatos">${formatos(!p.mandarCard)}</div>
      </div>
    </dialog>`;

/** "Desafiar a galera" (com código) ou "Mandar no grupo": o mesmo estilo, o mesmo link do wa.me e a mesma contagem. */
const htmlDoMandar = (p: PartesDoResultado) => `<section class="res-mandar" aria-label="Compartilhar">
      <a class="botao botao-mandar" data-mandar data-sem-aviso${!p.comDesafio && p.mandarCard ? ' data-mandar-card' : ''} target="_blank" rel="noopener" href="${linkDoWhatsApp(p.mensagem)}">${icone('balao')}${p.comDesafio ? 'Desafiar a galera' : 'Mandar no grupo'}</a>
      <button type="button" class="res-mostrar" data-acao="mostrar" aria-haspopup="dialog"><span>Mostrar o resultado</span><i aria-hidden="true">${icone('imagem')}${icone('celular')}${p.mandarCard ? '' : icone('sorriso')}${icone('corrente')}</i></button>
    </section>`;

/** Os dois números da placa: "+85 pro Cruzeiro" em amarelo e, se houver, "8,5 Sua nota" em claro. */
function htmlDosNumeros(p: PartesDoResultado, nota: SuaNota | null): string {
  if (!p.pontos) return '';
  return `<div class="res-numeros">
        <p class="res-total"><strong data-contador>+${p.pontos.total}</strong><span>${esc(p.pontos.paraTime ?? 'pontos').replace(/\S+-\S+/g, '<span class="sem-quebra">$&</span>')}</span></p>
        ${nota ? `<p class="res-sua-nota"><span class="so-leitor">Sua nota: ${escreverNota(nota.valor)} de 10.</span><strong aria-hidden="true">${escreverNota(nota.valor)}</strong><span aria-hidden="true">Sua nota</span></p>` : ''}
      </div>`;
}

/** Uma linha só do que tem depois: o jogo do time que ainda espera palpite ou, na 1ª partida, o Time do Dia de amanhã. */
function htmlDoDepois(p: PartesDoResultado): string {
  const c = convitePalpite(p.time.id, new Date(), (id) => timePorId(id)?.nome ?? id);
  if (c)
    return `<section class="res-depois palpite" aria-label="Palpite da Rodada">${icone('calendario')}
        <p><strong>${esc(c.jogo)}</strong><span>${esc(c.linha)}</span></p>
        <button type="button" class="res-palpitar" data-acao="palpitar">Palpitar</button>
      </section>`;
  return p.linhaDeAmanha ? `<p class="res-depois">${icone('calendario')}<span>${esc(p.linhaDeAmanha)}</span></p>` : '';
}

export function htmlResultado(p: PartesDoResultado): string {
  const t = p.time;
  const nota = p.pontos ? (p.nota ?? null) : null;
  const { naPlaca, nosDetalhes } = dividirFrases({ zoeira: nota?.zoeira ?? null, frases: p.frases, comDuelo: !!p.duelo });
  const novidades = ordenarNovidades((p.novidades ?? []).filter((n): n is Novidade => !!n));
  const dentroDaPlaca = `${htmlDosNumeros(p, nota)}
        ${p.duelo ?? (naPlaca ? `<p class="adesivo">${esc(naPlaca)}</p>` : '')}
        ${p.situacao ? `<div class="res-situacao" aria-live="polite">${p.situacao}</div>` : ''}`;
  return `
    <main class="tela ${p.classe} res-padrao"
      style="--c1:${t.cores[0]};--c2:${t.cores[1]};--txt:${corDeTexto(t.cores[0])}">
      <header class="res-topo">
        <div class="res-topo-linha"><p class="rotulo">${esc(p.rotulo)}</p>${seloPre()}</div>
        <h1 class="res-titulo${p.ganhou ? '' : ' neutro'}">${esc(p.titulo)}</h1>
      </header>

      ${p.placar}

      ${p.aviso ? `<p class="res-aviso${p.aviso.forte ? ' forte' : ''}" role="note">${htmlDoAviso(p.aviso.texto, esc)}</p>` : ''}

      ${dentroDaPlaca.trim() ? `<div class="res-valeu${p.pontos ? '' : ' sem-pontos'}">${dentroDaPlaca}</div>` : ''}

      ${htmlDoMandar(p)}

      ${htmlDoDepois(p)}

      <div class="res-detalhes-caixa">
        <button type="button" class="res-ver" data-acao="detalhes" aria-expanded="false" aria-controls="res-detalhes"><span class="res-ver-novo" data-novidade${temEstrela(novidades) ? '' : ' hidden'}>${icone('estrela')}<span class="so-leitor">Tem novidade.</span></span>Ver detalhes da partida</button>
        <section id="res-detalhes" class="res-detalhes" aria-label="Detalhes da partida" hidden>
          ${p.lembranca ? `<p class="res-disputa rotulo">${esc(p.lembranca)}</p>` : ''}
          ${novidades.map((n) => n.html).join('')}
          ${p.detalhe}
          ${nosDetalhes.map((f, i) => `<p class="adesivo${i ? ' segundo' : ''}">${esc(f)}</p>`).join('')}
          <section class="res-selos" aria-label="Seus números" aria-live="polite">
            <div class="selos" data-selos>${p.selos ?? ''}</div>
            <p class="res-nota" data-nota hidden></p>
          </section>
          <div data-carreira hidden></div>
          <div data-peca-nova hidden></div>
        </section>
      </div>

      <!-- Convites: um por vez (umConvite), depois dos detalhes, nunca na primeira dobra. -->
      <div class="res-convites">
        <div data-convite="push"></div>
        <div class="res-apoio" data-convite="apoio"></div>
        <div data-convite="cidade"></div>
        <div data-convite="curtiu"></div>
      </div>

      <div class="res-acoes">
        <button class="botao botao-sec" type="button" data-acao="inicio">Início</button>
        <button class="botao" type="button" data-acao="mais-uma">${esc(p.maisUma)}</button>
      </div>

      ${htmlDaFolha(p)}
    </main>`;
}

/**
 * Onde pôr um convite (aviso de domingo, apoio, cidade ou "Curtiu o jogo?"): o lugar dele, ou null se outro convite já está na tela.
 * Um convite por vez: o primeiro que aparece fica, os outros esperam a próxima partida (sem gastar a vez deles).
 */
export function umConvite(root: HTMLElement, qual: 'push' | 'apoio' | 'cidade' | 'curtiu'): HTMLElement | null {
  const lugares = [...root.querySelectorAll<HTMLElement>('[data-convite]')];
  if (lugares.some((el) => el.dataset.convite !== qual && el.childElementCount > 0)) return null;
  return lugares.find((el) => el.dataset.convite === qual) ?? null;
}

/** Peça nova ou medalha que chegou depois (leem a Carreira e as medalhas): acende a estrela no "Ver detalhes". */
export function avisarNovidade(root: HTMLElement): void {
  root.querySelector<HTMLElement>('[data-novidade]')?.removeAttribute('hidden');
}

/**
 * A primeira dobra (360 × 740 com a fonte do sistema em 130%): tudo até "Mostrar o resultado" sem rolar. Se passa da
 * dobra, aperta em degraus (`data-aperto`, resultado.css): espaços, depois números, depois letra. O que vem embaixo
 * nunca fica cortado pela barra, e nenhum convite entra na dobra: em tela curta, desce para depois dela.
 */
export function ajustarDobra(root: HTMLElement): void {
  const tela = root.querySelector<HTMLElement>('.res-padrao');
  const rodape = root.querySelector<HTMLElement>('.res-acoes');
  if (!tela || !rodape || !tela.isConnected) return;
  // O rodapé numa linha antes de medir a dobra: ele não cresce e não cobre o "Mostrar o resultado".
  for (const b of rodape.querySelectorAll<HTMLElement>('.botao')) caberNumaLinha(b);
  const dobra = () => innerHeight - rodape.getBoundingClientRect().height;
  const topo = (el: Element) => el.getBoundingClientRect().top + scrollY;
  const fundo = (el: Element) => el.getBoundingClientRect().bottom + scrollY;
  const mostrar = root.querySelector<HTMLElement>('.res-mostrar');
  if (mostrar)
    for (let n = 0; n <= 3; n++) {
      tela.dataset.aperto = String(n);
      if (fundo(mostrar) <= dobra()) break;
    }
  // O bloco de toque que a dobra cortaria ao meio (a linha do que tem depois, "Ver detalhes") desce até começar nela.
  const convites = root.querySelector<HTMLElement>('.res-convites');
  const blocos: [HTMLElement | null, Element | null][] = [
    [root.querySelector<HTMLElement>('.res-depois'), root.querySelector('.res-depois')],
    [root.querySelector<HTMLElement>('.res-detalhes-caixa'), root.querySelector('.res-ver')],
  ];
  for (const [bloco] of blocos) if (bloco) bloco.style.marginTop = '';
  if (convites) convites.style.marginTop = '';
  for (const [bloco, medida] of blocos) {
    if (!bloco || !medida) continue;
    const falta = dobra() - topo(medida);
    if (falta > 0 && fundo(medida) > dobra()) bloco.style.marginTop = `${Math.ceil(falta)}px`;
  }
  if (!convites || ![...convites.children].some((c) => c.childElementCount > 0)) return;
  const falta = dobra() - topo(convites);
  if (falta > 0) convites.style.marginTop = `${Math.ceil(falta) + 12}px`;
}

/**
 * O texto do botão do rodapé sempre numa linha ("Jogo de volta" a 360 px com a fonte do sistema em 130%): sem quebra
 * (resultado.css), a letra diminui de 1 em 1 px até caber, nunca abaixo de 14 px e sem reticências. `important`
 * porque a fonte grande do sistema, nas simulações, também vem como estilo do próprio elemento.
 */
function caberNumaLinha(b: HTMLElement): void {
  let px = parseFloat(getComputedStyle(b).fontSize);
  while (b.scrollWidth > b.clientWidth + 1 && px > 14) {
    px -= 1;
    b.style.setProperty('font-size', `${px}px`, 'important');
  }
}

/**
 * Papel picado que cai do alto da tela nas cores do time (o da vitória dos Pênaltis, agora de todos os jogos).
 * Um canvas por cima de tudo, criado na hora e removido no fim (~1,6 s). Movimento reduzido: nada.
 */
function papelDaVitoria(root: HTMLElement, cores: readonly string[]): void {
  const n = pedacosDoConfete(qualidade().nivel, semMovimento());
  if (!n) return;
  const canvas = document.createElement('canvas');
  canvas.className = 'confete';
  canvas.setAttribute('aria-hidden', 'true');
  (root.querySelector('.res-padrao') ?? root).prepend(canvas);
  const c = canvas.getContext('2d');
  if (!c) {
    canvas.remove();
    return;
  }
  const dpr = Math.min(window.devicePixelRatio || 1, qualidade().dprMax, 2);
  const W = (canvas.width = innerWidth * dpr);
  const H = (canvas.height = innerHeight * dpr);
  const pedacos = Array.from({ length: n }, () => ({
    x: Math.random() * W,
    y: -Math.random() * H * 0.4,
    vx: (Math.random() - 0.5) * 3 * dpr,
    vy: (2 + Math.random() * 3) * dpr,
    giro: Math.random() * Math.PI,
    cor: cores[Math.floor(Math.random() * cores.length)],
    t: (6 + Math.random() * 6) * dpr,
  }));
  const inicio = performance.now();
  const quadro = (agora: number) => {
    if (!canvas.isConnected) return;
    const passou = agora - inicio;
    c.clearRect(0, 0, W, H);
    c.globalAlpha = passou > 1200 ? Math.max(0, 1 - (passou - 1200) / 400) : 1;
    for (const p of pedacos) {
      p.x += p.vx;
      p.y += p.vy;
      p.giro += 0.15;
      c.save();
      c.translate(p.x, p.y);
      c.rotate(p.giro);
      c.fillStyle = p.cor;
      c.fillRect(-p.t / 2, -p.t / 4, p.t, p.t / 2);
      c.restore();
    }
    if (passou < 1600) requestAnimationFrame(quadro);
    else canvas.remove();
  };
  requestAnimationFrame(quadro);
}

/** Cores do confete: as duas do time e o amarelo do placar. */
export const coresDoConfete = (t: Time): string[] => [t.cores[0], t.cores[1], '#ffd23f'];

/**
 * Comemoração do resultado: devolve `soltar(motivo)`, que solta o confete e a vibração no primeiro motivo e ignora
 * os seguintes (uma vez por resultado). Tela que já saiu não comemora.
 */
export function ligarConfete(root: HTMLElement, time: Time): (motivo: MotivoDoConfete | null) => boolean {
  const soltar = criarComemoracao({
    desenhar: () => papelDaVitoria(root, coresDoConfete(time)),
    vibrar: () => vibrar('gol'),
  });
  return (motivo) => root.isConnected && soltar(motivo);
}

/** Conta de 0 até `total` em ~700 ms (sem animação para quem pediu menos movimento). */
export function contar(el: HTMLElement | null, total: number): void {
  if (!el) return;
  if (semMovimento() || total <= 0) {
    el.textContent = `+${total}`;
    return;
  }
  el.textContent = '+0';
  const inicio = performance.now();
  const passo = (agora: number) => {
    const t = Math.min(1, (agora - inicio) / 700);
    el.textContent = `+${Math.round(total * (1 - (1 - t) ** 3))}`;
    if (t < 1) requestAnimationFrame(passo);
  };
  requestAnimationFrame(passo);
}

/** Desliga o ajuste da dobra do último resultado (um por vez). */
let pararDeAjustar: (() => void) | null = null;

export interface Compartilhar {
  /** O que o card pode mostrar (o Card abre a tela "Seu card", o Stories manda o card com as escolhas guardadas). */
  dados: Promise<DadosDoCard>;
  /** Sorteia outra frase do narrador para este resultado; sem ela, "Sortear outra frase" fica desligado. */
  sortearFrase?: () => string | null;
  /** Refaz a linha de quem fez com um apelido escolhido na própria tela do card. */
  quemComApelido?: (apelido: string) => string;
  textoShare: string;
  link: string;
  emoji: string;
  maisUma: () => void;
  inicio: () => void;
  /** Funil do X1: o que este resultado é para a contagem. `x1` é o código novo desta partida (o do link compartilhado). */
  funil: { tipo: TipoX1; x1: string } | { tipo: 'resultado'; jogo: JogoFunil };
}

/** Liga "Desafiar a galera" (ou "Mandar no grupo"), a folha dos formatos, os detalhes, Início e "Mais uma". */
export function ligarResultado(root: HTMLElement, o: Compartilhar): void {
  const avisar = (botao: HTMLButtonElement, texto: string) => {
    const antes = botao.innerHTML;
    botao.textContent = texto;
    setTimeout(() => (botao.innerHTML = antes), 1800);
  };
  const botao = (acao: string) => root.querySelector<HTMLButtonElement>(`[data-acao="${acao}"]`)!;
  /** Conta no toque, antes de qualquer await. */
  const contarMeio = (meio: Meio) => contarFunil({ ev: 'compartilhou', meio, ...o.funil } as Parameters<typeof contarFunil>[0]);

  medirBarraDeBaixo(root.querySelector<HTMLElement>('.res-acoes'));

  // Conta este resultado e, a partir da 2ª partida, pergunta uma vez se a pessoa curtiu. O Time do Dia fica de fora: o
  // resultado dele reabre a cada visita no mesmo dia.
  const partidaDeVerdade = !(o.funil.tipo === 'resultado' && o.funil.jogo === 'time_do_dia');
  if (partidaDeVerdade) {
    prefs.set({ resultados: contarResultado(prefs.get()) });
    if (perguntaCurtiu(prefs.get(), podeConvidarCidade())) perguntarSeCurtiu(umConvite(root, 'curtiu'), jogoDoFunil(o.funil));
  }

  // Resultado da 1ª partida de qualquer jogo: convite para a cidade (uma vez por aparelho), se nenhum outro já está na tela.
  void convidarParaCidade(umConvite(root, 'cidade'));

  // Pôster ou "Meu boneco" guardados: lê o boneco já, para o Stories não esperar a rede no toque (14.6).
  prepararBonecoDoCard();

  // "Ver detalhes da partida": abre logo embaixo, na mesma tela.
  const ver = botao('detalhes');
  const detalhes = root.querySelector<HTMLElement>('#res-detalhes')!;
  ver.addEventListener('click', () => {
    const abrir = detalhes.hidden;
    detalhes.hidden = !abrir;
    ver.setAttribute('aria-expanded', String(abrir));
  });

  // "Mostrar o resultado": a folha com a prévia da mensagem e os formatos. O voltar do celular fecha a folha.
  const folha = root.querySelector<HTMLDialogElement>('[data-folha]')!;
  let noHistorico: FolhaNoHistorico | null = null;
  const fecharFolha = () => noHistorico?.fechar();
  botao('mostrar').addEventListener('click', () => {
    if (folha.open) return;
    noHistorico = folhaNoHistorico(() => folha.open && folha.close());
    if (typeof folha.showModal === 'function') folha.showModal();
    else folha.setAttribute('open', '');
    if (semMovimento()) folha.style.animation = 'none';
  });
  folha.addEventListener('close', fecharFolha); // Esc
  folha.addEventListener('click', (e) => {
    if (e.target === folha) fecharFolha(); // tocou fora
  });
  folha.querySelector('[data-fechar-folha]')!.addEventListener('click', fecharFolha);

  root.querySelector('[data-acao="palpitar"]')?.addEventListener('click', () => irPara({ tela: 'palpites' }));

  // A dobra se ajusta já e de novo quando a tela ou um convite muda de tamanho: a fonte chegou, a letra do sistema
  // cresceu, o aparelho girou, o convite entrou. O ajuste sai num setTimeout curto, fora da entrega do ResizeObserver
  // (sem laço) e sem depender de quadro de animação. Um observador por vez: o do resultado anterior sai aqui (o root é
  // o do app inteiro e não avisa a saída).
  ajustarDobra(root);
  pararDeAjustar?.();
  const tela = root.querySelector<HTMLElement>('.res-padrao');
  let quadro = 0;
  const observador =
    typeof ResizeObserver === 'undefined' || !tela
      ? null
      : new ResizeObserver(() => {
          clearTimeout(quadro);
          quadro = window.setTimeout(() => (tela.isConnected ? ajustarDobra(root) : pararDeAjustar?.()), 30);
        });
  if (tela) for (const el of [tela, ...tela.querySelectorAll('.res-convites > *')]) observador?.observe(el);
  pararDeAjustar = () => {
    clearTimeout(quadro);
    observador?.disconnect();
    pararDeAjustar = null;
  };

  // "Desafiar a galera" e "Mandar no grupo": o link do wa.me com a mensagem inteira, direto do toque (sem await), para o
  // link do desafio ir sempre. O toque só conta (meio "grupo", com o tipo do desafio).
  root.querySelector('[data-mandar]')!.addEventListener('click', () => contarMeio('grupo'));

  botao('card').addEventListener('click', () => {
    contarMeio('card');
    abrirCardPersonalizado({
      raiz: root,
      dados: o.dados,
      texto: o.textoShare,
      link: o.link,
      sortearFrase: o.sortearFrase,
      quemComApelido: o.quemComApelido,
    });
  });

  /** O card com as escolhas guardadas, como arquivo e com o texto que vai junto. */
  const cardPronto = async () => {
    const { canvas, comLink } = await desenharComAsEscolhas(await o.dados);
    const texto = textoDoCompartilhar(o.textoShare, o.link, comLink);
    const blob = await new Promise<Blob | null>((ok) => canvas.toBlob(ok, 'image/png'));
    const arquivo = blob ? new File([blob], 'guerra-de-torcidas.png', { type: 'image/png' }) : null;
    return { arquivo, texto, comLink };
  };

  // "Mandar no grupo" com o card (Lances, J16). O card fica pronto de antemão porque, no iPhone, o share tem de sair
  // direto do toque, sem await antes. Sem card pronto ou sem share com arquivo, o link do wa.me segue como sempre.
  const zap = root.querySelector<HTMLAnchorElement>('[data-mandar-card]');
  if (zap) {
    let pronto: { arquivo: File; texto: string; assinatura: string } | null = null;
    const assinatura = () => JSON.stringify([prefs.get().card, prefs.get().apelido, prefs.get().nivelNoCard]);
    const preparar = () => {
      const marca = assinatura();
      void cardPronto()
        .then((c) => {
          if (c.arquivo && marca === assinatura()) pronto = { arquivo: c.arquivo, texto: c.texto, assinatura: marca };
        })
        .catch(() => {
          // sem card pronto: fica o link do WhatsApp
        });
    };
    preparar();
    // Voltou da tela "Seu card": as escolhas podem ter mudado.
    root.addEventListener('close', (e) => { if (e.target !== folha) { pronto = null; preparar(); } }, true);
    zap.addEventListener('click', (e) => {
      const p = pronto;
      if (!p || p.assinatura !== assinatura() || !navigator.canShare?.({ files: [p.arquivo] })) {
        if (p && p.assinatura !== assinatura()) { pronto = null; preparar(); }
        return; // segue o link do WhatsApp
      }
      e.preventDefault();
      navigator.share({ files: [p.arquivo], text: p.texto }).catch(() => {
        // cancelou
      });
    });
  }

  const btnShare = botao('share');
  btnShare.addEventListener('click', async () => {
    contarMeio('stories');
    try {
      const { arquivo, texto, comLink } = await cardPronto();
      if (arquivo && navigator.canShare?.({ files: [arquivo] })) {
        await navigator.share({ files: [arquivo], text: texto });
      } else if (navigator.share) {
        await navigator.share(comLink ? { text: texto, url: o.link } : { text: texto });
      } else {
        await navigator.clipboard.writeText(texto);
        avisar(btnShare, 'Copiado!');
      }
    } catch {
      // cancelou o compartilhamento
    }
  });

  const btnEmoji = root.querySelector<HTMLButtonElement>('[data-acao="emoji"]');
  btnEmoji?.addEventListener('click', async () => {
    contarMeio('emoji');
    try {
      if (navigator.share) await navigator.share({ text: o.emoji });
      else {
        await navigator.clipboard.writeText(o.emoji);
        avisar(btnEmoji, 'Copiado!');
      }
    } catch {
      // cancelou
    }
  });

  const btnCopiar = botao('copiar');
  btnCopiar.addEventListener('click', async () => {
    contarMeio('link');
    try {
      await navigator.clipboard.writeText(o.link);
      avisar(btnCopiar, 'Copiado!');
    } catch {
      avisar(btnCopiar, 'Sem acesso');
    }
  });

  botao('mais-uma').addEventListener('click', o.maisUma);
  botao('inicio').addEventListener('click', o.inicio);
}

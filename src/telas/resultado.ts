// Resultado dos Pênaltis no resultado padrão em duas camadas (telas/resultadoPadrao.ts): VITÓRIA/DERROTA, placar,
// "+85 PRO [TIME]" contando com a situação no placar, um destaque (aviso, desafio recebido, medalha, peça, recorde,
// 3 melhores do dia ou frase), a prévia da mensagem e "Desafiar a galera"; o resto em "Ver detalhes da partida".
// Mais uma / Jogo de volta como ação principal.

import { esc, irPara, type DadosResultado, type Rota } from '../app';
import { SELECAO } from '../dados/adversarios';
import { ID_OUTRO, proTime, timePorId, TIMES } from '../dados/times';
import { apelidoDoCard, prefs } from '../estado';
import { tipoDoJogo, type DadosDoCard } from '../jogo/cardPersonalizado';
import { linhaDoTorcedor } from '../jogo/cardTextos';
import { conviteX1Penaltis, textoSharePenaltis } from '../jogo/convites';
import { notaDosPenaltis } from '../jogo/suaNota';
import { BOTAO_DEPOIS_DA_PRIMEIRA, ehPrimeiraPartida, lanceDepoisDaPrimeira, LINHA_DE_AMANHA } from '../jogo/depoisDaPrimeira';
import { ID_SELECAO, lembrancaDaDisputa } from '../jogo/disputas';
import { placarEmoji } from '../jogo/emoji';
import { escolherFrase } from '../narrador/escolher';
import { eventosDoFim } from '../narrador/lance';
import { contextoDoTime } from '../narrador/sessao';
import { motivoDoConfete } from '../jogo/confete';
import { minhasMedalhas } from '../servidor/api';
import { sorteadorDeFrase } from './cardPersonalizado';
import { mostrarCarreiraNoResultado, nivelParaCard } from './carreira';
import { bomMomentoDosLances } from '../jogo/apoio';
import { oferecerApoio } from './apoio';
import { convidarParaAvisos } from './convitePush';
import { golsDaDisputa, linhaMelhoresDoDia, NOME_DA_MEDALHA, textoForaDasMelhores } from '../jogo/lancesTextos';
import { itemPenaltis } from '../jogo/regraLances';
import { numero, placa, selo } from './blocos';
import { icone } from './icones';
import {
  ariaDoOndeBateu,
  contarMarcas,
  fraseDaDobra,
  marcasDasGravadas,
  montarZonas,
  rotuloOndeBateu,
  type MarcaDeCobranca,
} from '../jogo/ondeBateu';
import { ligarEfeitoNoRanking } from './efeitoRanking';
import {
  contar,
  destaqueDaMedalha,
  destaqueDaPeca,
  destaqueDoDuelo,
  destaqueDoRecorde,
  destaqueDoTop3,
  htmlResultado,
  htmlSelosDaPosicao,
  ligarConfete,
  ligarResultado,
  promoverDestaque,
  umConvite,
} from './resultadoPadrao';
import { mostrarRumoDaDisputa } from './rumoMedalhas';
import { vibrar } from './toque';
import { contar as contarFunil } from '../servidor/funil';

const SITE = 'https://torcida.kauewalter.com.br';
const FALSA = import.meta.env.DEV && new URLSearchParams(location.search).has('homeFalsa');
// Em desenvolvimento, ?penaltiFalso lê as medalhas de mentira (src/dev/penaltiFalso.ts).
const PENALTI_FALSO = import.meta.env.DEV && new URLSearchParams(location.search).has('penaltiFalso');

/** Dobra: uma bolinha por cobrança gravada (mão = pegou, bola = entrou, xis = pra fora) e a frase ao lado. */
function htmlDobraOndeBateu(marcas: readonly MarcaDeCobranca[]): string {
  const { n, m } = contarMarcas(marcas);
  const bolinha = (x: MarcaDeCobranca) =>
    `<i class="ob-bola ${x.desfecho === 'defesa' ? 'pegou' : x.desfecho === 'gol' ? 'entrou' : 'fora'}">${icone(x.desfecho === 'defesa' ? 'mao' : x.desfecho === 'gol' ? 'bola' : 'xis')}</i>`;
  return `<p class="res-onde-dobra"><span class="so-leitor">${esc(fraseDaDobra(n, m))}.</span><span class="ob-bolas" aria-hidden="true">${marcas.map(bolinha).join('')}</span><span class="ob-frase" aria-hidden="true">${esc(fraseDaDobra(n, m))}</span></p>`;
}

/** Detalhes: o gol visto de trás de quem bate, 6 zonas em 3 × 2 com as marcas numeradas, e as de fora embaixo. */
function htmlOndeBateu(apelido: string | null | undefined, marcas: readonly MarcaDeCobranca[]): string {
  const { zonas, fora } = montarZonas(marcas);
  const marca = (x: MarcaDeCobranca) => `<b class="ob-marca ${x.desfecho === 'defesa' ? 'pegou' : x.desfecho === 'gol' ? 'entrou' : 'fora'}">${x.n}</b>`;
  // Linha de cima do gol primeiro (zonas 3, 4, 5), depois a de baixo (0, 1, 2).
  const celulas = [3, 4, 5, 0, 1, 2].map((z) => `<div class="ob-zona">${zonas[z].map(marca).join('')}</div>`).join('');
  const temGol = marcas.some((x) => x.desfecho === 'gol');
  const temDefesa = marcas.some((x) => x.desfecho === 'defesa');
  return `<div class="res-onde" role="img" aria-label="${esc(ariaDoOndeBateu(apelido, marcas))}">
      <p class="rotulo" aria-hidden="true">${esc(rotuloOndeBateu(apelido))}</p>
      <div class="ob-gol" aria-hidden="true">${celulas}</div>
      ${fora.length ? `<div class="ob-fora" aria-hidden="true">${fora.map(marca).join('')}</div>` : ''}
      <p class="ob-legenda" aria-hidden="true">${temDefesa ? '<span><b class="ob-marca pegou"></b>Você pegou</span>' : ''}${temGol ? '<span><b class="ob-marca entrou"></b>Entrou</span>' : ''}${fora.length ? '<span><b class="ob-marca fora"></b>Pra fora</span>' : ''}</p>
    </div>`;
}

/** O lance mais fácil do time, já valendo, sem passar pela lista. Sem o catálogo (rede caiu), abre os Lances. */
async function irAoLanceDoTime(root: HTMLElement, timeId: string): Promise<void> {
  const tela = root.querySelector('.res-padrao');
  const lance = await import('../dados/lances').then((m) => lanceDepoisDaPrimeira(m.LANCES, timeId), () => undefined);
  if (!tela?.isConnected) return; // saiu do resultado enquanto o catálogo chegava
  irPara(lance ? { tela: 'lances', lance: lance.id, jogar: true } : { tela: 'lances' });
}

export function telaResultado(root: HTMLElement, rota: Rota): (() => void) | void {
  if (rota.tela !== 'resultado') return;
  const d: DadosResultado = rota.dados;
  const time = timePorId(d.timeId) ?? TIMES[TIMES.length - 1];
  const outro = time.id === ID_OUTRO;
  const apelido = apelidoDoCard();
  // 1ª partida do aparelho: o botão amarelo chama um lance rápido do time, e o rodapé lembra de amanhã.
  const primeiraPartida = ehPrimeiraPartida(prefs.get(), !!d.desafio);
  const r = d.resultado;
  const p = r.pontos;
  const paraTime = proTime(time);
  // Na disputa histórica (inclusive no X1 recebido) o adversário é o de verdade; o duelo do X1 mostra quem chamou.
  const nomeAdversario = d.disputa?.adversario ?? (d.desafio ? (d.desafio.apelido ?? 'Rival do dia') : 'Máquina');
  // Na disputa da Seleção o placar é da Seleção; os pontos continuam indo para o time.
  const nomeDoLado = d.disputa?.clube === ID_SELECAO ? SELECAO.nome : outro ? 'Você' : time.nome;

  const codigo = d.servidor?.desafio?.codigo;
  const link = codigo ? `${SITE}/?d=${codigo}` : `${SITE}/?time=${time.id}`;
  // "Sua nota": só com a partida fechada pelo servidor e sem suspeita.
  const nota = d.valendo && d.servidor && !d.servidor.sobSuspeita ? notaDosPenaltis(r.cobrancas, r.defesas) : null;
  const convite = conviteX1Penaltis(p.total, paraTime, !!codigo, nota?.valor);
  const textoShare = textoSharePenaltis(convite, link, nota?.zoeira);
  const emoji = placarEmoji({
    resultado: r,
    nomeJogador: outro && !d.disputa ? 'Eu' : nomeDoLado,
    nomeAdversario,
    linhaPontos: `+${p.total}${paraTime ? ` ${paraTime}` : ''}`,
    link,
  });

  const decisao =
    r.decisao === 'par_ou_impar' ? 'No par ou ímpar' : r.decisao === 'morte_subita' ? 'Na morte súbita' : 'Fim de jogo';

  // O valor leva o "+" (pontos); o rótulo leva a quantidade ("3 gols"), para não se ler como 21 gols.
  const quantos = (n: number, um: string, varios: string) => n + ' ' + (n === 1 ? um : varios);
  // Motor 2 (goleiro com alcance): "gols" são os pontos da colocação, e a cavadinha que entra conta só na linha dela.
  const motor2 = r.cobrancas.some((c) => typeof c.goleiroX === 'number');
  const nGols = r.cobrancas.filter((c) => c.desfecho === 'gol' && !(motor2 && c.cavadinha)).length;
  const nAngulos = r.cobrancas.filter((c) => c.desfecho === 'gol' && c.angulo).length;
  const nCavadinhas = r.cobrancas.filter((c) => c.desfecho === 'gol' && c.cavadinha).length;
  const nDefesas = r.defesas.filter((x) => x.desfecho === 'defesa' && x.pontos > 0).length;
  const etiquetas: [string, number][] = [
    [quantos(nGols, 'gol', 'gols'), p.gols],
    [quantos(nAngulos, 'ângulo', 'ângulos'), p.angulos],
    [quantos(nCavadinhas, 'cavadinha', 'cavadinhas'), p.cavadinhas],
    [quantos(nDefesas, 'defesa', 'defesas'), p.defesas],
    ['Vitória', p.vitoria],
    ['5 de 5', p.cincoDeCinco],
  ];

  // Quando a partida não entrou no ranking, a explicação vem no lugar do efeito.
  const situacao = !d.valendo
    ? (d.aviso ?? 'Partida sem valer pontos.')
    : d.servidor?.sobSuspeita
      ? 'Essa ficou fora da tabela até a gente conferir.'
      : !d.servidor?.contaNoRanking
        ? textoForaDasMelhores(d.servidor?.melhoresDoDia)
        : null;
  // Regra de 08/11: o dia vale as 3 melhores partidas de Lances (pênaltis, faltas e cara a cara juntos).
  const melhoresDoDia = !situacao ? linhaMelhoresDoDia(d.servidor?.melhoresDoDia) : null;

  // Desafio por link: placar dos dois lado a lado. Mais pontos vence; empate fica com quem desafiou.
  const cmp = d.servidor?.comparacao;
  const fraseDesafio =
    cmp &&
    escolherFrase(
      cmp.venceu ? 'desafio_vitoria' : 'desafio_derrota',
      { ...contextoDoTime(time, apelido), desafiante: d.desafio?.apelido ?? 'quem te desafiou' },
      Math.random,
    )?.texto;
  // Desafio de pênaltis recebido: onde quem chamou bateu (as defesas contra cobrança gravada). Sem gravada, nada aparece.
  const marcasDeQuemChamou = cmp ? marcasDasGravadas(r.defesas) : [];
  const apelidoDeQuemChamou = cmp?.desafiante ?? d.desafio?.apelido ?? null;
  const blocoDesafio = cmp
    ? placa(
        `<div class="duelo-desafio">
          <div><span data-nome-duelo="voce">Você</span><strong>${p.total}</strong><small>${r.golsJogador} x ${r.golsMaquina}</small></div>
          <em>x</em>
          <div><span data-nome-duelo="outro">${esc(cmp.desafiante ?? 'Rival do dia')}</span><strong>${cmp.pontosDesafiante}</strong><small>${cmp.golsJogadorDesafiante} x ${cmp.golsMaquinaDesafiante}</small></div>
        </div>
        ${fraseDesafio ? `<p class="adesivo">${esc(fraseDesafio)}</p>` : ''}${marcasDeQuemChamou.length ? htmlOndeBateu(apelidoDeQuemChamou, marcasDeQuemChamou) : ''}`,
        { titulo: 'Desafio', filete: true },
      )
    : '';

  // Disputa histórica que contou (servidor fechou e sem suspeita): a linha rumo à medalha. Treino e sem conexão não têm.
  const contouProMedalha = !!d.disputa && !!d.servidor && d.valendo && !d.servidor.sobSuspeita;
  const detalhes = etiquetas.filter(([, v]) => v > 0);
  // O efeito no ranking chega depois (até 1 minuto): começa como selo de espera.
  // Partida que não vale não mostra "+N pro time" (nem o detalhe).
  const pontos = !d.valendo ? null : { total: p.total, paraTime };
  const esperaRanking = !situacao && !!d.servidor && !outro;

  root.innerHTML = htmlResultado({
    time,
    classe: `resultado ${r.venceu ? 'venceu' : 'perdeu'}`,
    rotulo: decisao,
    titulo: r.venceu ? 'Vitória' : 'Derrota',
    ganhou: r.venceu,
    placar: `<section class="res-placar faixa-tv" aria-label="Placar">
        <div><span class="rotulo">${esc(nomeDoLado)}</span><strong>${r.golsJogador}</strong></div>
        <em>x</em>
        <div><span class="rotulo">${esc(nomeAdversario)}</span><strong>${r.golsMaquina}</strong></div>
      </section>
      ${d.disputa ? `<p class="res-disputa rotulo">${esc(lembrancaDaDisputa(d.disputa))}</p>` : ''}`,
    pontos,
    nota,
    situacao: esperaRanking ? selo('Subindo pro placar…', undefined, 'data-selo-ranking') : !situacao ? selo('Tá no placar') : '',
    detalhe: `${
      pontos && detalhes.length > 1 // uma parcela só repetiria o total de cima (J24)
        ? `<div class="numeros${detalhes.length === 3 ? ' tres' : ''}">${detalhes.map(([nome, v]) => numero(`+${v}`, nome)).join('')}</div>`
        : ''
    }${blocoDesafio}${contouProMedalha ? '<div data-rumo hidden></div>' : ''}`,
    frases: d.frasesFinais,
    aviso: situacao ? { texto: situacao, forte: !d.valendo } : null,
    // Destaque da dobra: o desafio recebido, o recorde novo ou as 3 melhores do dia (a medalha e a peça chegam depois).
    destaques: [
      cmp ? destaqueDoDuelo({ voce: p.total, outro: cmp.pontosDesafiante, nomeDoOutro: cmp.desafiante, venceu: cmp.venceu, abaixo: marcasDeQuemChamou.length ? htmlDobraOndeBateu(marcasDeQuemChamou) : undefined }) : null,
      destaqueDoRecorde(d.servidor?.desempenho ?? null, 'lances'),
      destaqueDoTop3(melhoresDoDia),
    ],
    // Recorde novo: os selos da posição vão no destaque (ou descem com ele para os detalhes).
    selos: d.servidor?.desempenho?.novoRecorde ? '' : htmlSelosDaPosicao(d.servidor?.desempenho ?? null, 'lances'),
    mensagem: textoShare,
    // Sem código (sem rede, treino) ou partida sem valer: o "Mandar no grupo" de hoje.
    comDesafio: !!codigo && d.valendo,
    maisUma: primeiraPartida ? BOTAO_DEPOIS_DA_PRIMEIRA : r.venceu ? 'Mais uma' : 'Jogo de volta',
    linhaDoRodape: primeiraPartida ? LINHA_DE_AMANHA : undefined,
  });
  // X1: o busto de cada um ao lado do apelido (sem boneco ou com o interruptor desligado, nada muda).
  if (cmp) void import('./bustosDoDuelo').then((m) => m.bustosDoDuelo(root, d.desafio?.boneco, d.desafio?.timeId));

  contar(root.querySelector<HTMLElement>('[data-contador]'), p.total);
  // Funil do X1: terminou a partida de um X1 recebido (uma vez por tela de resultado).
  const x1Recebido = d.desafio?.id;
  if (x1Recebido) contarFunil({ ev: 'terminou', tipo: 'x1_penaltis', x1: x1Recebido });
  // Confete e vibração, uma vez por resultado: vitória, recorde novo, entrou nas 3 melhores do dia ou medalha nova.
  const comemorar = ligarConfete(root, time);
  comemorar(
    motivoDoConfete({
      venceu: r.venceu,
      novoRecorde: !!d.servidor?.desempenho?.novoRecorde,
      entrouNasMelhores: !!d.servidor && !situacao,
    }),
  );
  // As medalhas são lidas uma vez e servem ao "Rumo às medalhas" e à "Peça nova no vestiário".
  const medalhasLidas =
    contouProMedalha && d.disputa
      ? PENALTI_FALSO
        ? import('../dev/penaltiFalso').then((m) => m.minhasMedalhas())
        : minhasMedalhas()
      : undefined;
  if (contouProMedalha && d.disputa)
    void mostrarRumoDaDisputa({
      alvo: root.querySelector<HTMLElement>('[data-rumo]')!,
      partida: { id: d.disputa.id, titulo: d.disputa.titulo, gols: golsDaDisputa(r.cobrancas), venceu: r.venceu },
      // Subiu de medalha: comemora e, se for mais importante que o destaque da vez, a placa sobe para a dobra.
      aoSubir: (medalha) => {
        comemorar('medalha');
        // "Bronze: O título da Sul-Americana" (o textoDaMedalhaNova diz "no lance", feito para os Lances).
        promoverDestaque(root, destaqueDaMedalha(`${NOME_DA_MEDALHA[medalha]}: ${d.disputa!.titulo}`));
      },
      ler: () => medalhasLidas!,
    });
  // Fim da morte súbita: o coração para (na vitória, quem explode é a comemoração de cima, docs/jogo.md 14.2).
  if (r.decisao === 'morte_subita' && !r.venceu) vibrar('erro');
  // Carreira: só quando o servidor fechou a partida (o XP sai de lá).
  const carreira = d.servidor
    ? mostrarCarreiraNoResultado(
      root.querySelector<HTMLElement>('[data-carreira]'),
      // Em desenvolvimento, ?homeFalsa lê a carreira de mentira (src/dev/homeFalsa.ts).
      FALSA ? () => import('../dev/homeFalsa').then((m) => m.minhaCarreira()) : undefined,
    )
    : Promise.resolve(null);
  // Peça nova no vestiário: só com a disputa fechada pelo servidor, valendo e sem suspeita (import() lazy).
  void import('./pecaNovaBloco').then((m) =>
    m.pecaNovaDoResultado({
      alvo: root.querySelector<HTMLElement>('[data-peca-nova]'),
      contou: !!d.servidor && d.valendo && !d.servidor.sobSuspeita,
      carreira,
      medalhas: medalhasLidas,
      jogadas: d.disputa ? [{ item: itemPenaltis(d.disputa.id), gols: golsDaDisputa(r.cobrancas), recriados: 0, vitorias: r.venceu ? 1 : 0 }] : [],
      comemorar,
    }),
  )
    .then((novas) => novas.length && promoverDestaque(root, destaqueDaPeca(novas.map((p) => p.nome))))
    .catch(() => {});
  // Bom momento para oferecer o aviso de domingo: vitória que valeu pra torcida.
  if (r.venceu && d.valendo) convidarParaAvisos(umConvite(root, 'push'));
  oferecerApoio(
    umConvite(root, 'apoio'),
    bomMomentoDosLances({ venceu: r.venceu, valendo: d.valendo, novoRecorde: !!d.servidor?.desempenho?.novoRecorde }),
  );

  // ---------- efeito no ranking ("subiu de 5º pra 3º") ----------
  // O mesmo fluxo dos Lances (telas/efeitoRanking.ts): selo de espera que vira "Subiu de 5º pra 3º" e a nota.
  const pararEfeito =
    esperaRanking && d.servidor
      ? ligarEfeitoNoRanking(
          { selo: root.querySelector<HTMLElement>('[data-selo-ranking]'), nota: root.querySelector<HTMLElement>('[data-nota]')! },
          { timeId: time.id, semana: d.servidor.semana, confirmadaEm: d.servidor.confirmadaEm, antes: d.servidor.ranking?.antes },
        )
      : null;

  // ---------- card ----------
  // Card personalizável (jogo.md 14.6): o Card abre a tela "Seu card" e o Stories manda o card com as escolhas guardadas.
  const dados = (async (): Promise<DadosDoCard> => ({
    tipo: tipoDoJogo(!!codigo),
    time,
    jogo: 'Disputa de pênaltis',
    destaque: `+${p.total}`,
    quem: { comApelido: linhaDoTorcedor(apelido, p.total, paraTime), semApelido: linhaDoTorcedor(undefined, p.total, paraTime) },
    lance: `${r.golsJogador} x ${r.golsMaquina}`,
    // As duas linhas de emoji do texto (cobranças e defesas), sem o nome dos lados nem o link.
    placarEmoji: emoji
      .split('\n')
      .filter((l) => l.startsWith('Cobranças:') || l.startsWith('Defesas:'))
      .join('\n'),
    frase: d.frasesFinais[0] ?? '',
    novoRecorde: !!d.servidor?.desempenho?.novoRecorde,
    link: link.replace('https://', ''),
    nivel: await nivelParaCard(),
    conteudo: { jogo: 'penaltis', golsJogador: r.golsJogador, golsMaquina: r.golsMaquina },
  }))();

  ligarResultado(root, {
    dados,
    sortearFrase: sorteadorDeFrase(eventosDoFim(r)[0], {
      ...contextoDoTime(time, apelido),
      placar: `${r.golsJogador} x ${r.golsMaquina}`,
      pontos: p.total,
      numero: d.numeroNarrador,
    }),
    quemComApelido: (a) => linhaDoTorcedor(a, p.total, paraTime),
    textoShare,
    link,
    emoji,
    // Revanche: na disputa histórica, joga a mesma de novo; senão (inclusive depois de um X1, que vale uma vez por
    // pessoa: jogo.md, seção 6), partida nova contra a máquina. Depois do corte não há Disputa livre (seção 14.7):
    // sem disputa (livre começada no domingo e fechada na segunda), volta à escolha, no filtro Pênaltis.
    funil: codigo ? { tipo: 'x1_penaltis', x1: codigo } : { tipo: 'resultado', jogo: 'penaltis' },
    maisUma: () => {
      if (primeiraPartida) return void irAoLanceDoTime(root, time.id);
      if (!r.venceu && x1Recebido) contarFunil({ ev: 'revanche', tipo: 'x1_penaltis', x1: x1Recebido });
      irPara(d.disputa ? { tela: 'partida', disputa: d.disputa } : { tela: 'lances', aba: 'penaltis' });
    },
    inicio: () => irPara({ tela: 'inicio' }),
  });

  return () => pararEfeito?.();
}

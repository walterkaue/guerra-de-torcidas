// Aba Perfil (docs/visual.md, seção 3.1): crachá com a carreira, Conquistas (medalhas e troféus da torcida), posição
// na semana, recordes e ajustes. Só a própria pessoa vê: nenhuma lista de outras pessoas, e tudo vem do que o servidor já calcula.
// Baixa sob demanda: não pesa no JS inicial da Home.

import '../estilos/perfil.css';
import '../estilos/trofeus.css';
import '../estilos/cidade.css';
import { esc, irPara, type Rota } from '../app';
import { ID_OUTRO, corDeTexto, timePorId } from '../dados/times';
import { faixaDoAparelho, prefs } from '../estado';
import { rodadaEmFoco, rotuloDoPalpite } from '../jogo/cravaTela';
import { podeTerApelido, podeVerPush } from '../jogo/faixaEtaria';
import { nomeNoCracha } from '../jogo/perfil';
import type { PosicaoSemana } from '../jogo/posicao';
import { ErroServidor, meusRecordes, minhaPosicaoMinigame, minhaPosicaoSemana, type MinigameDoRecorde } from '../servidor/api';
import { jogosDoCrava, minhaPosicaoCrava } from '../servidor/crava';
import { semanaBrasilia } from '../servidor/tempo';
import { montarAparelhos } from './aparelhosLigados';
import { pintarAvatar, pintarBoneco, vestiarioJaAberto } from './bonecoDoAparelho';
import { emCampoLigado, guardarEmCampo } from './bonecoEmCampoGuardado';
import { pecaPorId } from '../jogo/vestiario';
import { linhaDaProxima } from '../jogo/pecaNova';
import { textoDoContador } from '../jogo/vestiarioTela';
import { abrirVestiario } from './vestiario/abrir';
import { aoTocarNoEstado, baixarPedaco, cabecalhoTela, estado, faixa, numero, placa, posicaoHtml, selo } from './blocos';
import { htmlConquistasCarregando, type DestinoDasConquistas } from './conquistasPerfilHtml';
import { carregarCarreiraPerfil } from './carreira';
import { estadoDoAviso, painelDoAviso } from './convitePush';
import { icone } from './icones';
import { avisoCurto } from './avisoCurto';
import { barraNavegacao, ligarBarraNavegacao } from './navegacao';
import { NOME_DO_NIVEL, escolha, escolherQualidade, qualidade } from './qualidade';
import { vibrar } from './toque';
import { minhaCidade } from '../servidor/cidade';
import { rotuloDaCidade } from '../jogo/cidade';

const SERVIDOR = { minhaPosicaoSemana, minhaPosicaoMinigame, minhaPosicaoCrava, jogosDoCrava, meusRecordes };
// Em desenvolvimento, ?homeFalsa troca o servidor por um de mentira (src/dev/homeFalsa.ts).
const FALSA = import.meta.env.DEV && new URLSearchParams(location.search).has('homeFalsa');
const servidor = (): Promise<typeof SERVIDOR> => (FALSA ? import('../dev/homeFalsa') : Promise.resolve(SERVIDOR));

/** "Gráficos: automático (Média)" ou "Gráficos: Leve". */
function rotuloGraficos(): string {
  const nivel = NOME_DO_NIVEL[qualidade().nivel];
  return `${icone('grafico')} Gráficos: ${escolha() === 'auto' ? `automático (${nivel})` : nivel}`;
}

const NOME_DO_RECORDE: Record<MinigameDoRecorde, string> = {
  penaltis: 'Pênaltis',
  prova: 'Prova',
  dia: 'Time do Dia',
  crava: 'Palpite',
  lances: 'Lances',
};

export function telaPerfil(root: HTMLElement, _rota: Rota): () => void {
  const { nivelNoCard, semVibracao } = prefs.get();
  const apelido = podeTerApelido(faixaDoAparelho()) ? prefs.get().apelido : undefined;
  // Lances unificados (jogo.md 14.7): posição e recorde dos pênaltis são os dos Lances (o servidor junta os dois),
  // então o Perfil mostra só "Lances".
  const time = timePorId(prefs.get().time);
  const dono = time ?? timePorId(ID_OUTRO)!;
  let saiu = false;

  // Destaque do cabeçalho: o apelido; sem apelido (ou sem time), o convite para escolher.
  const destaque = !time
    ? `<button class="perfil-destaque convite" type="button" data-acao="trocar">Escolha seu time ${icone('lapis')}</button>`
    : apelido
      ? `<p class="perfil-destaque">${esc(apelido)}</p>`
      : !podeTerApelido(faixaDoAparelho())
        ? `<p class="perfil-destaque">${esc(nomeNoCracha(undefined, time))}</p>`
        : `<button class="perfil-destaque convite" type="button" data-acao="apelido">Dar um apelido (opcional) ${icone('lapis')}</button>`;

  root.innerHTML = `
    <main class="tela perfil"
      style="--c1:${dono.cores[0]};--c2:${dono.cores[1]};--txt:${corDeTexto(dono.cores[0])}">
      ${cabecalhoTela({ titulo: 'Perfil' })}

      <section class="perfil-cab placa filete" aria-label="Seu crachá">
        <span class="avatar avatar-g" data-avatar aria-hidden="true">${icone('pessoa')}</span>
        <div class="perfil-nomes">
          ${destaque}
          ${
            time
              ? `<p class="perfil-time">${esc(nomeNoCracha(undefined, time))}
                  <button class="link-mini" type="button" data-acao="trocar">trocar</button></p>`
              : ''
          }
        </div>
      </section>

      ${
        time
          ? `<section class="placa perfil-vest" aria-label="Seu vestiário" aria-busy="true" data-vestiario>
        <div class="perfil-vest-boneco esq" data-vest-boneco></div>
        <div class="perfil-vest-info">
          <p class="perfil-vest-conta esq" data-vest-conta></p>
          <p class="perfil-vest-prox" data-vest-prox aria-live="polite"></p>
          <button class="botao-linha" type="button" data-acao="vestiario">${vestiarioJaAberto() ? 'Abrir vestiário' : 'Monte seu boneco'}</button>
        </div>
      </section>`
          : ''
      }

      <section class="placa perfil-bloco" aria-label="Sua cidade">
        ${faixa('Cidade')}
        <p class="cidade-perfil" data-cidade aria-live="polite">Buscando…</p>
      </section>

      ${
        time
          ? `<section class="placa" data-carreira aria-label="Sua carreira" hidden></section>

      <section class="placa filete cperf" aria-label="Conquistas">
        ${faixa('Conquistas')}
        <div class="cperf-corpo" data-conquistas aria-busy="true" aria-live="polite">${htmlConquistasCarregando(time.id !== ID_OUTRO)}</div>
      </section>

      <section class="placa" aria-label="Na semana">
        ${faixa('Na semana')}
        <div data-semana aria-live="polite">${estado('carregando', 'Buscando suas posições…')}</div>
      </section>

      <section class="placa" aria-label="Recordes">
        ${faixa('Recordes')}
        <div data-recordes aria-live="polite">${estado('carregando', 'Buscando seus recordes…')}</div>
      </section>`
          : placa(estado('vazio', 'Escolhe o time pra ver sua carreira, sua posição e seus recordes.', { acao: 'Escolher meu time' }), {
              attrs: 'data-sem-time',
            })
      }

      <section class="placa perfil-bloco" aria-label="Outros aparelhos">
        ${faixa('Aparelhos ligados')}
        ${time ? '<div data-aparelhos></div>' : '<p class="vazio">Escolhe o time pra ligar outro aparelho.</p>'}
        <button class="ajuste" type="button" data-acao="aparelho" aria-haspopup="dialog">Outro aparelho</button>
      </section>

      <section class="placa perfil-bloco" aria-label="Aquecimento">
        ${faixa('Aquecimento')}
        ${prefs.get().aquecimento?.aquecido ? '<p class="perfil-selo">' + selo('Aquecido', 'ouro') + '</p>' : ''}
        <button class="ajuste" type="button" data-acao="aquecimento">Rever aquecimento</button>
      </section>

      <section class="placa perfil-bloco" aria-label="Ajustes">
        ${faixa('Ajustes')}
        <button class="ajuste" type="button" data-acao="graficos" aria-live="polite">${rotuloGraficos()}</button>
        <label class="ajuste">Vibração
          <input class="chave" type="checkbox" role="switch" data-vibracao${semVibracao ? '' : ' checked'}>
        </label>
        <label class="ajuste">Mostrar meu nível nos cards
          <input class="chave" type="checkbox" role="switch" data-nivel-card${nivelNoCard ? ' checked' : ''}>
        </label>
        <label class="ajuste">Meu boneco em campo
          <input class="chave" type="checkbox" role="switch" data-em-campo${emCampoLigado() ? ' checked' : ''}>
        </label>
        ${
          podeVerPush(faixaDoAparelho())
            ? `<button class="ajuste" type="button" data-acao="aviso" aria-expanded="false">Aviso de domingo <span data-aviso></span></button>
        <div data-painel-push></div>`
            : ''
        }
        <button class="ajuste" type="button" data-acao="termos">Termos e privacidade</button>
        <button class="ajuste" type="button" data-acao="ver-dados">Ver meus dados</button>
        <button class="ajuste" type="button" data-acao="apagar">Apagar meus dados</button>
      </section>

      ${barraNavegacao('perfil')}
    </main>`;
  ligarBarraNavegacao(root);

  const aqui: Rota = { tela: 'perfil' };
  root.querySelectorAll('[data-acao="trocar"]').forEach((b) =>
    b.addEventListener('click', () => irPara({ tela: 'times', depois: 'perfil' })),
  );
  const semTime = root.querySelector('[data-sem-time]');
  if (semTime) aoTocarNoEstado(semTime, () => irPara({ tela: 'times', depois: 'perfil' }));
  // "Escolha seu apelido" usa o campo e o filtro de sempre, na escolha do time.
  root.querySelector('[data-acao="apelido"]')?.addEventListener('click', () => irPara({ tela: 'times', depois: 'perfil', apelido: true }));
  root.querySelector('[data-acao="vestiario"]')?.addEventListener('click', () => abrirVestiario());
  // Um botão só (J37): a folha oferece as duas saídas, do mesmo tamanho.
  root.querySelector('[data-acao="aparelho"]')?.addEventListener('click', () => {
    const d = document.createElement('dialog');
    d.className = 'ficha-lance';
    d.setAttribute('aria-label', 'Outro aparelho');
    d.innerHTML = `<div class="ficha-corpo">
        <h2 class="perfil-folha-titulo">Outro aparelho</h2>
        ${time ? '<button type="button" class="botao" data-opcao="levar">Levar minha conta pra outro aparelho</button>' : ''}
        <button type="button" class="botao" data-opcao="entrar">Entrar com o código de outro aparelho</button>
        <button type="button" class="botao botao-sec" data-fechar>Fechar</button>
      </div>`;
    d.addEventListener('close', () => d.remove());
    d.addEventListener('click', (e) => {
      if (e.target === d) d.close();
    });
    d.querySelector('[data-fechar]')!.addEventListener('click', () => d.close());
    d.querySelector('[data-opcao="levar"]')?.addEventListener('click', () => irPara({ tela: 'outroAparelho' }));
    d.querySelector('[data-opcao="entrar"]')!.addEventListener('click', () => irPara({ tela: 'entrar', de: 'perfil' }));
    root.append(d);
    if (typeof d.showModal === 'function') d.showModal();
    else d.setAttribute('open', '');
  });
  const elAparelhos = root.querySelector<HTMLElement>('[data-aparelhos]');
  if (elAparelhos) montarAparelhos(elAparelhos, () => saiu);
  root.querySelector('[data-acao="aquecimento"]')?.addEventListener('click', () => irPara({ tela: 'aquecimento', depois: aqui }));
  // Bloco Conquistas: "Suas medalhas" abre Tabela > Conquistas em Medalhas; "Troféus da torcida", na Galeria.
  root.querySelector('[data-conquistas]')?.addEventListener('click', (e) => {
    const ir = (e.target as HTMLElement).closest<HTMLElement>('[data-conq-ir]')?.dataset.conqIr as DestinoDasConquistas | undefined;
    if (ir) irPara({ tela: 'ranking', aba: 'conquistas', ...(ir === 'galeria' ? { sub: 'galeria' as const } : {}) });
  });
  root.querySelector('[data-acao="termos"]')?.addEventListener('click', () => irPara({ tela: 'termos', de: aqui }));
  root.querySelector('[data-acao="ver-dados"]')?.addEventListener('click', () => irPara({ tela: 'termos', de: aqui, ver: true }));
  root.querySelector('[data-acao="apagar"]')?.addEventListener('click', () => irPara({ tela: 'termos', de: aqui, apagar: true }));

  // Gráficos: toque troca automático → alta → média → leve → automático (telas/qualidade.ts).
  const elGraficos = root.querySelector<HTMLButtonElement>('[data-acao="graficos"]')!;
  elGraficos.addEventListener('click', () => {
    const ordem = ['auto', 'alta', 'media', 'leve'] as const;
    escolherQualidade(ordem[(ordem.indexOf(escolha()) + 1) % ordem.length]);
    elGraficos.innerHTML = rotuloGraficos();
  });

  root.querySelector<HTMLInputElement>('[data-vibracao]')!.addEventListener('change', (e) => {
    prefs.set({ semVibracao: !(e.target as HTMLInputElement).checked });
    vibrar('leve');
  });
  root.querySelector<HTMLInputElement>('[data-nivel-card]')!.addEventListener('change', (e) =>
    prefs.set({ nivelNoCard: (e.target as HTMLInputElement).checked }),
  );

  // Meu boneco em campo: o batedor dos jogos é o boneco da pessoa (só visual). Grava no aparelho na hora e no servidor
  // em seguida; se o servidor falhar, volta ao que era e avisa.
  const elEmCampo = root.querySelector<HTMLInputElement>('[data-em-campo]')!;
  /** Tocou no interruptor nesta visita: a leitura do servidor que chegar depois não desfaz o toque. */
  let tocouEmCampo = false;
  elEmCampo.addEventListener('change', () => {
    tocouEmCampo = true;
    const ligado = elEmCampo.checked;
    guardarEmCampo(ligado);
    const salvar = FALSA ? import('../dev/homeFalsa').then((m) => m.salvarEmCampo(ligado)) : import('../servidor/boneco').then((m) => m.salvarEmCampo(ligado));
    salvar.catch((e: unknown) => {
      guardarEmCampo(!ligado);
      if (!saiu) elEmCampo.checked = !ligado;
      avisoCurto(e instanceof ErroServidor && e.codigo === 'limite' ? 'Calma, craque: trocou demais. Tenta de novo daqui a pouco.' : 'Não deu pra mudar agora. Confere a conexão e tenta de novo.');
    });
  });

  // Aviso de domingo: o mesmo painel do sininho da Home.
  const elAviso = root.querySelector<HTMLButtonElement>('[data-acao="aviso"]');
  if (elAviso) {
    const painel = root.querySelector<HTMLElement>('[data-painel-push]')!;
    const texto = root.querySelector<HTMLElement>('[data-aviso]')!;
    const acender = (ligado: boolean) => (texto.textContent = ligado ? 'ligado' : 'desligado');
    void estadoDoAviso().then((e) => !saiu && acender(e === 'ligado'));
    elAviso.addEventListener('click', () => {
      const abrir = !painel.innerHTML.trim();
      elAviso.setAttribute('aria-expanded', String(abrir));
      if (abrir) void painelDoAviso(painel, acender);
      else painel.innerHTML = '';
    });
  }

  const pararBusto = time ? pintarAvatar(root.querySelector<HTMLElement>('[data-avatar]')!, 84) : () => {};
  const pararCorpo: (() => void)[] = [];
  if (time) void carregarVestiario(root.querySelector<HTMLElement>('[data-vestiario]')!);

  /** Bloco Vestiário: o boneco de corpo inteiro, quantas peças tem e a próxima. Sem rede, só o boneco guardado. */
  async function carregarVestiario(el: HTMLElement): Promise<void> {
    const caixa = el.querySelector<HTMLElement>('[data-vest-boneco]')!;
    const conta = el.querySelector<HTMLElement>('[data-vest-conta]')!;
    const prox = el.querySelector<HTMLElement>('[data-vest-prox]')!;
    const pronto = () => {
      el.removeAttribute('aria-busy');
      caixa.classList.remove('esq');
      conta.classList.remove('esq');
    };
    try {
      const { lerDoServidor } = await import('./bonecoPintar');
      const b = await lerDoServidor();
      if (saiu) return;
      // O interruptor nasceu da cópia do aparelho; o servidor manda (outro aparelho pode ter desligado).
      if (!tocouEmCampo && typeof b.emCampo === 'boolean') elEmCampo.checked = b.emCampo;
      pronto();
      pararCorpo.push(pintarBoneco(caixa, { recorte: 'corpo', largura: 76, altura: 112, vestimenta: b.vestimenta, rotulo: 'Seu boneco' }));
      conta.textContent = `${textoDoContador(b.liberadas)} peças`;
      const peca = b.proxima ? pecaPorId(b.proxima.id) : undefined;
      prox.textContent = (peca && b.proxima && linhaDaProxima({ peca, condicao: b.proxima.condicao })) || 'Você tem todas as peças';
    } catch {
      if (saiu) return;
      pronto();
      pararCorpo.push(pintarBoneco(caixa, { recorte: 'corpo', largura: 76, altura: 112, rotulo: 'Seu boneco' }));
      prox.textContent = 'Sem conexão com o vestiário agora.';
    }
  }

  void carregarCidade(root.querySelector<HTMLElement>('[data-cidade]')!);

  // Sem time ainda, não cria login só para isso.
  if (time) {
    carregarCarreiraPerfil(
      root.querySelector<HTMLElement>('[data-carreira]')!,
      () => saiu,
      FALSA ? () => import('../dev/homeFalsa').then((m) => m.minhaCarreira()) : undefined,
    );
    // O bloco Conquistas baixa sob demanda (catálogo dos lances e leitura da Galeria): não pesa no Perfil.
    const elConquistas = root.querySelector<HTMLElement>('[data-conquistas]')!;
    baixarPedaco(elConquistas, () => import('./conquistasPerfil'), (m) => m.carregarConquistasPerfil(elConquistas, () => saiu), () => !saiu);
    void carregarSemana(root.querySelector<HTMLElement>('[data-semana]')!);
    void carregarRecordes(root.querySelector<HTMLElement>('[data-recordes]')!);
  }

  /** "Sua cidade: Caraguatatuba · SP  trocar", ou o convite para escolher. */
  async function carregarCidade(el: HTMLElement): Promise<void> {
    const irParaEscolha = () => irPara({ tela: 'cidade', depois: aqui });
    try {
      const c = await minhaCidade();
      if (saiu) return;
      el.innerHTML = c
        ? `Sua cidade: <strong>${esc(rotuloDaCidade(c.nome, c.uf))}</strong> <button class="link-mini" type="button" data-acao="cidade">trocar</button>`
        : '<button class="ajuste" type="button" data-acao="cidade">Escolher sua cidade</button>';
    } catch {
      if (saiu) return;
      el.innerHTML = 'Não consegui ver sua cidade agora. <button class="link-mini" type="button" data-acao="cidade-de-novo">tentar de novo</button>';
      el.querySelector('[data-acao="cidade-de-novo"]')!.addEventListener('click', () => void carregarCidade(el));
      return;
    }
    el.querySelector('[data-acao="cidade"]')!.addEventListener('click', irParaEscolha);
  }

  /** Erro com "Tentar de novo", que refaz a mesma busca. */
  function semConexao(el: HTMLElement, tentar: () => void): void {
    el.innerHTML = estado('erro', 'Sem conexão com o placar agora.');
    aoTocarNoEstado(el, () => {
      el.innerHTML = estado('carregando', 'Buscando…');
      tentar();
    });
  }

  /** Posição como número grande ("3º de 4"); quem ainda não pontuou ali vê um traço. */
  const posicao = (p: Pick<PosicaoSemana, 'posicao' | 'total'> | null, rotulo: string, tom?: 'destaque') =>
    p?.posicao ? numero(posicaoHtml(p.posicao, p.total), rotulo, tom) : numero('—', rotulo, 'apagado');

  async function carregarSemana(el: HTMLElement): Promise<void> {
    try {
      const api = await servidor();
      const nada = () => null;
      const [geral, prova, dia, lances, jogos] = await Promise.all([
        api.minhaPosicaoSemana(semanaBrasilia()),
        api.minhaPosicaoMinigame('prova').catch(nada),
        api.minhaPosicaoMinigame('dia').catch(nada),
        api.minhaPosicaoMinigame('lances').catch(nada),
        api.jogosDoCrava().catch(() => []),
      ]);
      const rodada = rodadaEmFoco(jogos, new Date());
      const crava = rodada === null ? null : await api.minhaPosicaoCrava(rodada).catch(nada);
      if (saiu) return;
      el.innerHTML = `
        <div class="numeros dois">
          ${posicao(geral, 'Geral na semana', 'destaque')}
          ${geral?.posicao ? numero(geral.pontos.toLocaleString('pt-BR'), geral.pontos === 1 ? 'ponto' : 'pontos') : numero('0', 'pontos', 'apagado')}
        </div>
        <div class="numeros tres">
          ${posicao(prova, 'Prova')}
          ${posicao(dia, 'Time do Dia hoje')}
          ${posicao(lances, 'Lances')}
          ${rodada === null ? '' : posicao(crava, rotuloDoPalpite(jogos, rodada))}
        </div>`;
    } catch {
      if (!saiu) semConexao(el, () => void carregarSemana(el));
    }
  }

  async function carregarRecordes(el: HTMLElement): Promise<void> {
    try {
      const recordes = await (await servidor()).meusRecordes();
      if (saiu) return;
      el.innerHTML = `<div class="numeros tres">${(Object.keys(NOME_DO_RECORDE) as MinigameDoRecorde[])
        .filter((m) => m !== 'penaltis')
        .map((m) => {
          const r = recordes[m];
          return r === null || r === undefined
            ? numero('—', NOME_DO_RECORDE[m], 'apagado')
            : numero(`${r.toLocaleString('pt-BR')}<small>pts</small>`, NOME_DO_RECORDE[m]);
        })
        .join('')}</div>`;
    } catch {
      if (!saiu) semConexao(el, () => void carregarRecordes(el));
    }
  }

  return () => {
    saiu = true;
    pararBusto();
    pararCorpo.forEach((p) => p());
  };
}

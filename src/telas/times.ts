import { conferidoAoSalvar } from '../jogo/apelidoConferido';
import '../estilos/times.css';
import { desafioDoLink, desafioLancesDoLink, desafioProvaDoLink, esc, irPara, linkDoTimeDoDia, x1DoLink, type Rota } from '../app';
import { TIMES, corDeTexto, proTime, type Time } from '../dados/times';
import { APELIDO_MAX, prefs } from '../estado';
import { TIPO_DO_FUNIL, type TipoConvite } from '../jogo/conviteDesafio';
import {
  aquecimentoDepoisDoTime,
  contaComoEntrada,
  destinoDepoisDoTime,
  DICA_DA_FAIXA,
  DICA_DO_GOL,
  DICA_DO_PRIMEIRO_ACESSO,
  dicaDoLink,
  entrarPelo,
  esperaOServidor,
  perguntaDoGol,
  PERGUNTA_DO_TIME,
  timeDaFaixa,
} from '../jogo/primeiroAcesso';
import { ErroServidor } from '../servidor/api';
import { contar, etapa } from '../servidor/funil';
import { origem } from '../servidor/origem';
import { sincronizarTorcedor } from '../servidor/torcedor';
import { cabecalhoTela } from './blocos';
import { cenaDoGol } from './chuteDeAbertura';
import { ajustarNomesDeTime } from './nomesDeTime';
import { preencherVagaDoLance, vagaDoLance } from './placaDoLance';

export function telaTimes(root: HTMLElement, rota: Rota): void {
  const depois = rota.tela === 'times' ? (rota.depois ?? 'partida') : 'partida';
  // Primeiro acesso (docs/jogo.md 14.8): a tela seguinte ao chute de abertura, sem voltar (não há Home atrás dela ainda).
  // Ali, um toque no time já entra (sem "Bora pro jogo"); quem errou troca pelo Perfil ou pela Home.
  const primeira = rota.tela === 'times' && !!rota.primeira;
  // O campo de apelido é do Perfil ("Escolher apelido"): o primeiro acesso e o convite do desafio não perguntam.
  const comApelido = rota.tela === 'times' && rota.apelido === true;
  // Aberta pelo convite do desafio (telas/convite.ts): o voltar leva de volta a ele e "Bora pro jogo" conta o "aceitou".
  const doConvite = rota.tela === 'times' && !!rota.convite && !!rota.desafio;
  const tipoDoConvite: TipoConvite = depois === 'prova' ? 'prova' : depois === 'lances' ? 'lances' : 'penaltis';
  const atual = prefs.get();
  // Aparelho que perdeu a conta: avisa uma vez e limpa a marca.
  const saiuDaConta = !!atual.saiuDaConta;
  if (saiuDaConta) prefs.set({ saiuDaConta: undefined });
  // Link com ?time= no primeiro acesso: a faixa desse time no lugar da grade, com "Outro time" (abre a grade).
  const faixa = timeDaFaixa(primeira, atual.time);

  // Do chute de abertura: o gol no alto e a pergunta sobre ele.
  const gol = primeira && rota.tela === 'times' ? rota.gol : undefined;

  root.innerHTML = `
    <main class="tela times">
      ${gol ? `<div class="times-cena com-gol${gol.naEsquerda ? ' na-esquerda' : ''}">${cenaDoGol(gol)}<p class="adesivo">GOL!</p></div>` : primeira ? '<div class="times-cena"><p class="marca-pequena">Guerra <span>de Torcidas</span></p></div>' : ''}
      ${cabecalhoTela({ titulo: gol ? perguntaDoGol(faixa) : PERGUNTA_DO_TIME, voltar: !primeira, pre: false })}
      ${primeira ? `<p class="campo-dica">${gol ? DICA_DO_GOL : DICA_DO_PRIMEIRO_ACESSO}</p>` : ''}
      ${vagaDoLance(rota)}
      ${saiuDaConta ? '<p class="aviso-caixa" role="note">Este aparelho saiu da conta: foi desconectado em outro aparelho ou a conta foi apagada. Escolha seu time pra começar de novo, ou entre com um código.</p>' : ''}
      ${rota.tela === 'times' && rota.desafio ? '<p class="campo-dica">É só escolher o time: o desafio que te mandaram começa em seguida.</p>' : ''}

      ${faixa ? faixaDaEntrada(faixa, !!gol) : ''}
      <div class="grade-times" ${primeira ? 'aria-label="Times"' : 'role="radiogroup" aria-label="Times"'}${faixa ? ' hidden' : ''}>
        ${TIMES.map(
          (t) => `
          <button type="button" ${primeira ? '' : 'role="radio" '}class="cartao-time${t.cores[0].toLowerCase() === '#ffffff' ? ' clara' : ''}" data-id="${t.id}"
            ${primeira ? '' : `aria-checked="${t.id === atual.time}"`}
            style="--c1:${t.cores[0]};--c2:${t.cores[1]};--c3:${t.cor3 ?? t.cores[1]};--txt:${corDeTexto(t.cores[0])}">
            <span class="nome-time">${esc(t.nome)}</span>
          </button>`,
        ).join('')}
      </div>

      ${
        comApelido
          ? `<label class="campo">
        <span>Seu apelido no card <small>(opcional)</small></span>
        <input type="text" maxlength="${APELIDO_MAX}" autocomplete="off" placeholder="Ex.: Zé da Geral"
          value="${esc(atual.apelido ?? '')}" />
        <small class="erro-campo" role="alert" hidden></small>
      </label>`
          : ''
      }

      <button class="botao" type="button" data-acao="confirmar" ${atual.time ? '' : 'disabled'}${primeira ? ' hidden' : ''}>
        ${depois === 'partida' || depois === 'prova' || depois === 'timeDoDia' || depois === 'lances' ? 'Bora pro jogo' : 'Salvar'}
      </button>
      ${atual.sincronizado ? '' : '<button class="link-feedback" type="button" data-acao="outro-aparelho">Já jogo em outro aparelho</button>'}
    </main>
  `;

  ajustarNomesDeTime(root);
  preencherVagaDoLance(root, rota);
  // Desistência: a escolha do time é a etapa; conclui em confirmar, ou no toque do time no primeiro acesso (o voltar não conclui).
  etapa({ tipo: 'escolha_time', x1: x1DoLink() });
  let escolhido = atual.time;
  let entrando = false;
  const confirmar = root.querySelector<HTMLButtonElement>('[data-acao="confirmar"]')!;
  const input = root.querySelector<HTMLInputElement>('label.campo input');

  const cartoes = root.querySelectorAll<HTMLButtonElement>('.cartao-time, [data-acao="entrar-faixa"]');
  cartoes.forEach((b) => {
    b.addEventListener('click', () => {
      if (primeira) {
        // Um toque e entra: o toque vale como "Bora pro jogo". Os outros cartões travam enquanto salva.
        if (entrando) return;
        escolhido = b.dataset.id;
        cartoes.forEach((o) => {
          o.disabled = true;
          if (o === b) o.setAttribute('aria-busy', 'true');
        });
        b.classList.add('entrando');
        void entrar();
        return;
      }
      escolhido = b.dataset.id;
      root.querySelectorAll('.cartao-time').forEach((o) => o.setAttribute('aria-checked', String(o === b)));
      confirmar.disabled = false;
    });
  });
  root.querySelector('[data-acao="outro-time"]')?.addEventListener('click', () => {
    root.querySelector<HTMLElement>('.faixa-entrada')!.hidden = true;
    if (gol) root.querySelector('.titulo-tela')!.textContent = perguntaDoGol();
    const grade = root.querySelector<HTMLElement>('.grade-times')!;
    grade.hidden = false;
    grade.querySelector<HTMLButtonElement>('.cartao-time')?.focus();
  });

  const erro = root.querySelector<HTMLElement>('.erro-campo');
  const textoBotao = confirmar.textContent;

  const entrar = async (): Promise<void> => {
    if (!escolhido || entrando) return;
    entrando = true;
    if (erro) erro.hidden = true;
    confirmar.disabled = true;
    confirmar.textContent = 'Salvando…';
    const anterior = prefs.get();
    // O apelido só muda quando o campo está na tela (vindo do Perfil); sem ele, o que há no aparelho fica como está.
    // O apelido novo só vai para o card depois que o servidor aceitar (apelidoConferido, J26).
    if (input) {
      const apelidoNovo = input.value.trim().replace(/\s+/g, ' ').slice(0, APELIDO_MAX) || undefined;
      prefs.set({ time: escolhido, apelido: apelidoNovo, apelidoConferido: conferidoAoSalvar(anterior, apelidoNovo) });
    } else {
      prefs.set({ time: escolhido });
    }
    try {
      const gravando = sincronizarTorcedor();
      // Quem vai jogar não espera: a entrada segue por trás, e o que falhar aqui a partida tenta de novo.
      if (esperaOServidor({ depois, comApelido: !!input })) await gravando;
      else gravando.catch(() => {});
    } catch (e) {
      if (input && erro && e instanceof ErroServidor && e.codigo === 'apelido_bloqueado') {
        // Volta o apelido anterior e pede outro.
        prefs.set({ apelido: anterior.apelido, apelidoConferido: anterior.apelidoConferido });
        erro.textContent = 'Esse apelido não passa no filtro. Tenta outro?';
        erro.hidden = false;
        confirmar.disabled = false;
        confirmar.textContent = textoBotao;
        entrando = false;
        input.focus();
        return;
      }
      // Sem internet: fica salvo no aparelho e sobe para o servidor na próxima partida.
    }
    etapa(null);
    if (contaComoEntrada({ timeAntes: anterior.time, primeira })) origem.entrou(); // quem é novo e veio de uma rede (?de=)
    const desafio = rota.tela === 'times' ? rota.desafio : undefined;
    if (doConvite && desafio) contar({ ev: 'aceitou', tipo: TIPO_DO_FUNIL[tipoDoConvite], x1: desafio });
    const lance = rota.tela === 'times' ? rota.lance : undefined;
    // X1 dos Lances (?l=) vai direto ao mesmo lance; o link do lance abre a ficha.
    const destino: Rota = destinoDepoisDoTime(depois, desafio, lance);
    // Aquecimento (docs/jogo.md, 14.4): uma vez por aparelho. Quem chegou por link de desafio vai direto ao desafio
    // e quem é novo, direto ao 1º pênalti; o aquecimento aparece depois, como aviso.
    // O link do lance (#lance/…) e o do Time do Dia (?dia) também pedem o time e seguem para o jogo (14.8).
    const veioPorDesafio = !!desafio || !!lance || !!desafioDoLink() || !!desafioProvaDoLink() || !!desafioLancesDoLink() || linkDoTimeDoDia();
    // No primeiro acesso ele também sai do caminho: a pessoa vai direto ao 1º pênalti e o aquecimento vira o aviso.
    const aquecimento = prefs.get().aquecimento ?? {};
    const quando = aquecimentoDepoisDoTime(aquecimento, { primeira, veioPorDesafio });
    if (quando === 'abrir') return irPara({ tela: 'aquecimento', depois: destino });
    if (quando === 'aviso') prefs.set({ aquecimento: { ...aquecimento, cardNaHome: true } });
    irPara(destino);
  };
  confirmar.addEventListener('click', () => void entrar());

  root.querySelector('[data-acao="outro-aparelho"]')?.addEventListener('click', () => irPara({ tela: 'entrar', de: 'times' }));
  root.querySelector('.voltar')?.addEventListener('click', () => {
    // A lista aberta pelo convite volta ao convite (o desafio continua esperando).
    if (doConvite && rota.tela === 'times' && rota.desafio) return irPara({ tela: 'convite', tipo: tipoDoConvite, codigo: rota.desafio });
    irPara({ tela: depois === 'palpites' || depois === 'perfil' ? depois : 'inicio' });
  });

  if (input && comApelido) {
    input.scrollIntoView({ block: 'center' });
    input.focus({ preventScroll: true });
  }
}

/** A faixa do time que veio no link: o card do time, "Entrar pelo …", e embaixo "Outro time" e a dica da troca. */
function faixaDaEntrada(t: Time, doGol: boolean): string {
  const estilo = `--c1:${t.cores[0]};--c2:${t.cores[1]};--c3:${t.cor3 ?? t.cores[1]};--txt:${corDeTexto(t.cores[0])};--txt2:${corDeTexto(t.cores[1])}`;
  return `<div class="faixa-entrada">
      <button type="button" class="cartao-time faixa-do-time${t.cores[0].toLowerCase() === '#ffffff' ? ' clara' : ''}" data-acao="entrar-faixa" data-id="${t.id}" style="${estilo}">
        <span class="nome-time">${esc(doGol ? `Vai ${proTime(t)}` : entrarPelo(t))}</span>
      </button>
      <button class="botao botao-sec" type="button" data-acao="outro-time">Outro time</button>
      <p class="campo-dica">${doGol ? esc(dicaDoLink(t)) : DICA_DA_FAIXA}</p>
    </div>`;
}

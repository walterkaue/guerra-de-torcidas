import { conferidoAoSalvar } from '../jogo/apelidoConferido';
import '../estilos/times.css';
import { desafioDoLink, desafioLancesDoLink, desafioProvaDoLink, esc, irPara, linkDoTimeDoDia, x1DoLink, type Rota } from '../app';
import { TIMES, corDeTexto } from '../dados/times';
import { APELIDO_MAX, prefs } from '../estado';
import { abreSozinho } from '../jogo/aquecimento';
import { TIPO_DO_FUNIL, type TipoConvite } from '../jogo/conviteDesafio';
import { contaComoEntrada, destinoDepoisDoTime, DICA_DO_PRIMEIRO_ACESSO, PERGUNTA_DO_TIME } from '../jogo/primeiroAcesso';
import { ErroServidor } from '../servidor/api';
import { contar, etapa } from '../servidor/funil';
import { origem } from '../servidor/origem';
import { sincronizarTorcedor } from '../servidor/torcedor';
import { cabecalhoTela } from './blocos';
import { ajustarNomesDeTime } from './nomesDeTime';

export function telaTimes(root: HTMLElement, rota: Rota): void {
  const depois = rota.tela === 'times' ? (rota.depois ?? 'partida') : 'partida';
  // Primeiro acesso (docs/jogo.md 14.8): a primeira tela de quem é novo, sem voltar (não há Home atrás dela ainda).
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

  root.innerHTML = `
    <main class="tela times">
      ${primeira ? '<div class="times-cena"><p class="marca-pequena">Guerra <span>de Torcidas</span></p></div>' : ''}
      ${cabecalhoTela({ titulo: PERGUNTA_DO_TIME, voltar: !primeira, pre: false })}
      ${primeira ? `<p class="campo-dica">${DICA_DO_PRIMEIRO_ACESSO}</p>` : ''}
      ${saiuDaConta ? '<p class="aviso-caixa" role="note">Este aparelho saiu da conta: foi desconectado em outro aparelho ou a conta foi apagada. Escolha seu time pra começar de novo, ou entre com um código.</p>' : ''}
      ${rota.tela === 'times' && rota.desafio ? '<p class="campo-dica">É só escolher o time: o desafio que te mandaram começa em seguida.</p>' : ''}

      <div class="grade-times" role="radiogroup" aria-label="Times">
        ${TIMES.map(
          (t) => `
          <button type="button" role="radio" class="cartao-time${t.cores[0].toLowerCase() === '#ffffff' ? ' clara' : ''}" data-id="${t.id}"
            aria-checked="${t.id === atual.time}"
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

      <button class="botao" type="button" data-acao="confirmar" ${atual.time ? '' : 'disabled'}>
        ${primeira || depois === 'partida' || depois === 'prova' || depois === 'timeDoDia' || depois === 'lances' ? 'Bora pro jogo' : 'Salvar'}
      </button>
      ${atual.sincronizado ? '' : '<button class="link-feedback" type="button" data-acao="outro-aparelho">Já jogo em outro aparelho</button>'}
    </main>
  `;

  ajustarNomesDeTime(root);
  // Desistência: a escolha do time é a etapa; conclui em confirmar (o voltar não conclui).
  etapa({ tipo: 'escolha_time', x1: x1DoLink() });
  let escolhido = atual.time;
  const confirmar = root.querySelector<HTMLButtonElement>('[data-acao="confirmar"]')!;
  const input = root.querySelector<HTMLInputElement>('label.campo input');

  root.querySelectorAll<HTMLButtonElement>('.cartao-time').forEach((b) => {
    b.addEventListener('click', () => {
      escolhido = b.dataset.id;
      root.querySelectorAll('.cartao-time').forEach((o) => o.setAttribute('aria-checked', String(o === b)));
      confirmar.disabled = false;
    });
  });

  const erro = root.querySelector<HTMLElement>('.erro-campo');
  const textoBotao = confirmar.textContent;

  confirmar.addEventListener('click', async () => {
    if (!escolhido) return;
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
      await sincronizarTorcedor();
    } catch (e) {
      if (input && erro && e instanceof ErroServidor && e.codigo === 'apelido_bloqueado') {
        // Volta o apelido anterior e pede outro.
        prefs.set({ apelido: anterior.apelido, apelidoConferido: anterior.apelidoConferido });
        erro.textContent = 'Esse apelido não passa no filtro. Tenta outro?';
        erro.hidden = false;
        confirmar.disabled = false;
        confirmar.textContent = textoBotao;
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
    // Aquecimento (docs/jogo.md, 14.4): uma vez por aparelho, logo depois de escolher o time. Quem chegou por
    // link de desafio vai direto ao desafio; o aquecimento aparece depois, como card na Home.
    // O link do lance (#lance/…) e o do Time do Dia (?dia) também pedem o time e seguem para o jogo (14.8).
    const veioPorDesafio = !!desafio || !!lance || !!desafioDoLink() || !!desafioProvaDoLink() || !!desafioLancesDoLink() || linkDoTimeDoDia();
    const aquecimento = prefs.get().aquecimento ?? {};
    if (abreSozinho(aquecimento, veioPorDesafio)) return irPara({ tela: 'aquecimento', depois: destino });
    if (veioPorDesafio && !aquecimento.visto && !aquecimento.cardNaHome) prefs.set({ aquecimento: { ...aquecimento, cardNaHome: true } });
    irPara(destino);
  });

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

// Página estática do Time do Dia (/time-do-dia/; docs/jogos/conhecimento.md, "Página para a busca"). O jogo inteiro mora
// em '/', com um título só; sem esta página, o Google e os catálogos de jogos diários leem "Guerra de Torcidas" onde deviam
// ler "Time do Dia". Sai no build (plugin em vite.config.ts), com o molde das páginas da Casa. Os números vêm da regra do
// jogo (src/jogo/timeDoDia.ts): mudou lá, muda aqui.

import { pagina } from '../casa/paginas';
import { PERTO_ANOS, PERTO_TITULOS, PONTOS, TENTATIVAS } from '../../src/jogo/timeDoDia';

const SITE = 'https://torcida.kauewalter.com.br/';
export const TITULO = 'Time do Dia: adivinhe o time de futebol em 6 chutes';
export const DESCRICAO =
  'Jogo de futebol grátis no celular: um clube brasileiro secreto por dia, das Séries A, B e C, e 6 chutes com pistas. Sem baixar e sem cadastro.';

const PISTAS: readonly [string, string][] = [
  ['Estado', 'Verde no mesmo estado, amarelo na mesma região.'],
  ['Fundação', `Verde no mesmo ano, amarelo até ${PERTO_ANOS} anos de diferença. A seta diz se o time secreto é mais novo ou mais velho.`],
  ['Títulos do Brasileirão', `Verde com o mesmo número, amarelo até ${PERTO_TITULOS} de diferença. A seta diz se ele tem mais ou menos.`],
  ['Divisão em 2026', 'Verde na mesma divisão, amarelo na vizinha.'],
  ['Cores', 'Verde com as duas iguais, amarelo com uma.'],
  ['Capital ou interior', 'Verde se for igual.'],
];

/** Um exemplo fixo, com um clube da lista do jogo (dia_clubes, conferido em 20/10/2026). Aqui não há segredo: é só treino. */
const EXEMPLO = {
  pistas: [
    ['Fundação', '1912'],
    ['Onde fica', 'Belo Horizonte'],
    ['Cores', 'Verde e preto'],
    ['Em 2026', 'Série B'],
    ['Brasileirão', 'Nenhum título'],
  ],
  resposta: 'América-MG',
} as const;

export function paginaDoDia(sobre: string): { arquivo: string; html: string } {
  const html = pagina({
    sobre,
    caminho: 'time-do-dia/',
    titulo: TITULO,
    descricao: DESCRICAO,
    previa: { titulo: 'Time do Dia: que time é esse?', descricao: 'Um clube secreto por dia, o mesmo pra todo mundo. Você acerta em 6 chutes?' },
    origem: 'scripts/seo/paginaDoDia.ts',
    trilha: [
      ['Guerra de Torcidas', SITE],
      ['Time do Dia', `${SITE}time-do-dia/`],
    ],
    corpo: `<h1>Time do Dia: adivinhe o clube</h1>
      <p class="abertura">Todo dia tem um clube brasileiro secreto, o mesmo pra todo mundo. Você chuta um time, e o jogo mostra o quanto chegou perto. Grátis, sem baixar e sem cadastro.</p>
      <a class="botao" href="/?dia">Jogar o de hoje</a>

      <section class="placa" aria-labelledby="como">
        <h2 class="faixa" id="como">Como joga</h2>
        <p>São ${TENTATIVAS} chutes. Em cada um, você escolhe um dos 60 clubes das Séries A, B e C de 2026 e recebe seis pistas:</p>
        <ul class="lista">${PISTAS.map(([nome, regra]) => `\n          <li><h3>${nome}</h3><p>${regra}</p></li>`).join('')}
        </ul>
      </section>

      <section class="placa" aria-labelledby="treino">
        <h2 class="faixa" id="treino">Aquece com esse</h2>
        <dl>${EXEMPLO.pistas.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>
        <details><summary>Já sei, mostra o time</summary><p class="estadio">${EXEMPLO.resposta}</p></details>
      </section>

      <section class="placa" aria-labelledby="pontos">
        <h2 class="faixa" id="pontos">Quanto vale</h2>
        <p>Acertar de primeira dá ${PONTOS[0]} pontos; no 6º chute, ${PONTOS[TENTATIVAS - 1]}. Eles vão pro placar da sua torcida, numa tabela da semana contra os rivais.</p>
      </section>

      <section class="placa" aria-labelledby="perguntas">
        <h2 class="faixa" id="perguntas">Perguntas de sempre</h2>
        <ul class="lista">
          <li><h3>Que horas troca o time?</h3><p>À meia-noite de Brasília. É uma partida por dia.</p></li>
          <li><h3>Dá pra mandar pro grupo?</h3><p>Dá. O resultado vai em quadradinhos coloridos, sem entregar o time pra quem ainda não jogou.</p></li>
          <li><h3>Por que o jogo pergunta a minha torcida?</h3><p>Porque os pontos vão pra ela. É só na primeira vez, junto com a faixa de idade.</p></li>
        </ul>
      </section>

      <section class="placa" aria-labelledby="mais">
        <h2 class="faixa" id="mais">Tem mais jogo</h2>
        <ul class="links">
          <li><a href="/">O jogo inteiro <span>pênaltis, faltas e perguntas</span></a></li>
          <li><a href="/casa/">Clubes <span>títulos, recordes e estádios</span></a></li>
          <li><a href="/sobre/">Como funciona o jogo</a></li>
          <li><a href="/#termos">Termos e privacidade</a></li>
        </ul>
      </section>

      <footer><p>Página de torcedor, sem ligação com nenhum clube. Projeto independente e gratuito.</p><a href="/?dia">Jogar o de hoje</a></footer>`,
  });
  return { arquivo: 'time-do-dia/index.html', html };
}

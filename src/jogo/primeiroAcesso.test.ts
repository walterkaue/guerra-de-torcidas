// Primeiro acesso (docs/jogo.md 14.8): a escolha do time é a primeira tela de quem é novo.

import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { timePorId } from '../dados/times';
import {
  aquecimentoDepoisDoTime,
  comecaPelaEscolha,
  contaComoEntrada,
  destinoDepoisDoTime,
  dicaDoLink,
  entrarPelo,
  esperaOServidor,
  perguntaDoGol,
  placaDaEntrada,
  PRIMEIRA_DISPUTA,
  timeDaFaixa,
} from './primeiroAcesso';

describe('destino depois da escolha do time', () => {
  it('o item do link do lance atravessa a escolha e abre a ficha', () => {
    expect(destinoDepoisDoTime('lances', undefined, 'corinthians-2012-gol-da-america')).toEqual({
      tela: 'lances',
      desafio: undefined,
      lance: 'corinthians-2012-gol-da-america',
    });
  });

  it('a Prova de um desafio começa sozinha, com a contagem', () => {
    expect(destinoDepoisDoTime('prova', 'abcdefgh')).toEqual({ tela: 'prova', desafio: 'abcdefgh', contagem: true });
  });

  it('o X1 dos Lances segue junto e sem item abre só os Lances', () => {
    expect(destinoDepoisDoTime('lances', 'abcdefgh')).toMatchObject({ tela: 'lances', desafio: 'abcdefgh', lance: undefined });
  });

  it('os outros destinos não levam o item', () => {
    expect(destinoDepoisDoTime('partida', 'abcdefgh')).toEqual({ tela: 'partida', desafio: 'abcdefgh' });
    expect(destinoDepoisDoTime('prova')).toEqual({ tela: 'prova' });
    expect(destinoDepoisDoTime('timeDoDia')).toEqual({ tela: 'timeDoDia' });
    expect(destinoDepoisDoTime(undefined)).toEqual({ tela: 'partida', desafio: undefined });
  });

  it('o "Jogar agora" do Início sem time escolhe o time e abre a partida da 1ª disputa', () => {
    expect(destinoDepoisDoTime('primeiraDisputa')).toEqual({ tela: 'partida', primeira: true });
  });
});

describe('"Jogar agora" do novato', () => {
  it('é a partida da 1ª disputa do time, sem lista nem ficha', () => {
    expect(PRIMEIRA_DISPUTA).toEqual({ tela: 'partida', primeira: true });
  });

  it('o do fim do aquecimento abre essa partida (e não mais a lista dos Lances)', () => {
    const tela = readFileSync(new URL('../telas/aquecimento.ts', import.meta.url), 'utf8');
    const botao = tela.match(/querySelector\('\[data-jogar\]'\)!\.addEventListener\('click', \(\) => irPara\(([^)]*)\)\)/);
    expect(botao?.[1]).toBe('PRIMEIRA_DISPUTA');
  });
});

describe('primeiro acesso', () => {
  it('quem é novo e ia para a Home começa pela escolha do time', () => {
    expect(comecaPelaEscolha({ jaTinhaTime: false, tela: 'inicio', comDesafio: false })).toBe(true);
  });

  it('quem já tem time abre a Home como sempre', () => {
    expect(comecaPelaEscolha({ jaTinhaTime: true, tela: 'inicio', comDesafio: false })).toBe(false);
  });

  it('link de desafio vai ao convite, não à escolha do time nem à Home', () => {
    expect(comecaPelaEscolha({ jaTinhaTime: false, tela: 'inicio', comDesafio: true })).toBe(false);
  });

  it('as outras entradas seguem o caminho delas (Termos, código, Time do Dia e lance já pedem o time sozinhos)', () => {
    for (const tela of ['termos', 'entrar', 'admin', 'times', 'timeDoDia', 'casa', 'cidade']) {
      expect(comecaPelaEscolha({ jaTinhaTime: false, tela, comDesafio: false })).toBe(false);
    }
  });
});

describe('"entrou" da contagem de uso', () => {
  it('aparelho sem time que confirma a escolha conta', () => {
    expect(contaComoEntrada({ timeAntes: undefined, primeira: true })).toBe(true);
    expect(contaComoEntrada({ timeAntes: undefined, primeira: false })).toBe(true);
  });

  it('quem chega novo por um link com ?time= também conta: o time do link é só sugestão', () => {
    expect(contaComoEntrada({ timeAntes: 'gremio', primeira: true })).toBe(true);
  });

  it('quem já tinha time e só trocou não conta', () => {
    expect(contaComoEntrada({ timeAntes: 'gremio', primeira: false })).toBe(false);
  });
});

describe('entrada com um toque no time (Rota 1, 19/12)', () => {
  it('o primeiro acesso vai direto à 1ª disputa do time (a triagem segura em irPara)', () => {
    expect(destinoDepoisDoTime('primeiraDisputa')).toEqual(PRIMEIRA_DISPUTA);
  });

  it('no primeiro acesso o aquecimento não abre: vira o aviso, uma vez', () => {
    expect(aquecimentoDepoisDoTime({}, { primeira: true, veioPorDesafio: false })).toBe('aviso');
    expect(aquecimentoDepoisDoTime({ cardNaHome: true }, { primeira: true, veioPorDesafio: false })).toBe('nada');
    expect(aquecimentoDepoisDoTime({ visto: true }, { primeira: true, veioPorDesafio: false })).toBe('nada');
  });

  it('link de desafio segue igual: aviso, sem abrir', () => {
    expect(aquecimentoDepoisDoTime({}, { primeira: false, veioPorDesafio: true })).toBe('aviso');
  });

  it('a escolha aberta pelo "Jogar agora" do Início de quem não tinha time ainda abre o aquecimento', () => {
    expect(aquecimentoDepoisDoTime({}, { primeira: false, veioPorDesafio: false })).toBe('abrir');
    expect(aquecimentoDepoisDoTime({ visto: true }, { primeira: false, veioPorDesafio: false })).toBe('nada');
  });

  it('a faixa do link usa o artigo certo', () => {
    expect(entrarPelo({ nome: 'Flamengo', artigo: 'o' })).toBe('Entrar pelo Flamengo');
    expect(entrarPelo({ nome: 'Chapecoense', artigo: 'a' })).toBe('Entrar pela Chapecoense');
  });

  it('a faixa só aparece no primeiro acesso, com time que existe e que não é "Outro time"', () => {
    expect(timeDaFaixa(true, 'gremio')?.id).toBe('gremio');
    expect(timeDaFaixa(false, 'gremio')).toBeUndefined();
    expect(timeDaFaixa(true, undefined)).toBeUndefined();
    expect(timeDaFaixa(true, 'nao-existe')).toBeUndefined();
    expect(timeDaFaixa(true, 'outro')).toBeUndefined();
  });
});

describe('o toque no time não espera o servidor (C15, 21/12)', () => {
  it('quem vai jogar troca de tela na hora: a partida, a Prova, os Lances e o Time do Dia já sincronizam sozinhos', () => {
    for (const depois of ['primeiraDisputa', 'partida', 'prova', 'lances', 'timeDoDia', undefined] as const) {
      expect(esperaOServidor({ depois, comApelido: false })).toBe(false);
    }
  });

  it('com o campo de apelido espera: é o servidor que diz se o apelido passa', () => {
    expect(esperaOServidor({ depois: 'perfil', comApelido: true })).toBe(true);
    expect(esperaOServidor({ depois: 'partida', comApelido: true })).toBe(true);
  });

  it('a troca de time do Perfil, dos Palpites e do Início espera, para a tela já abrir com o time novo', () => {
    for (const depois of ['perfil', 'palpites', 'inicio'] as const) {
      expect(esperaOServidor({ depois, comApelido: false })).toBe(true);
    }
  });
});

describe('do chute de abertura para o time e a idade', () => {
  const flamengo = timePorId('flamengo')!;
  const chape = timePorId('chapecoense')!;

  it('a pergunta é sobre o gol; com o time no link, já com o nome dele', () => {
    expect(perguntaDoGol()).toBe('Esse gol vai pra qual torcida?');
    expect(perguntaDoGol(flamengo)).toBe('Esse gol vai pro Flamengo?');
    expect(perguntaDoGol(chape)).toBe('Esse gol vai pra Chapecoense?');
    expect(perguntaDoGol(timePorId('outro'))).toBe('Esse gol vai pra qual torcida?');
    expect(dicaDoLink(chape)).toBe('O link veio com a Chapecoense. Dá pra trocar depois no Perfil.');
  });

  it('a triagem mostra o time que a pessoa tocou, só a caminho da 1ª disputa', () => {
    expect(placaDaEntrada(PRIMEIRA_DISPUTA, flamengo)).toEqual({ titulo: 'Você entra pelo Flamengo', linha: 'O próximo pênalti já vale ponto.' });
    expect(placaDaEntrada(PRIMEIRA_DISPUTA, chape)?.titulo).toBe('Você entra pela Chapecoense');
    expect(placaDaEntrada(PRIMEIRA_DISPUTA, timePorId('outro'))).toBeNull();
    expect(placaDaEntrada(PRIMEIRA_DISPUTA, undefined)).toBeNull();
    expect(placaDaEntrada({ tela: 'prova' }, flamengo)).toBeNull();
  });
});

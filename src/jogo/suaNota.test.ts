import { describe, expect, it } from 'vitest';
import { conviteX1Penaltis, textoSharePenaltis } from './convites';
import { conviteLances, textoShareLances } from './lancesTelaUnica';
import { ZOEIRAS_DA_NOTA, escreverNota, notaDosLances, notaDosPenaltis, type ChuteDaNota, type DefesaDaNota } from './suaNota';

const chute = (desfecho: ChuteDaNota['desfecho'], extra: Partial<ChuteDaNota> = {}): ChuteDaNota => ({ desfecho, angulo: false, cavadinha: false, ...extra });
const vezes = <T,>(n: number, x: T): T[] => Array.from({ length: n }, () => x);
const pegou: DefesaDaNota = { desfecho: 'defesa', pontos: 10 };
const sofreu: DefesaDaNota = { desfecho: 'gol', pontos: 0 };
const LINK = 'https://torcida.kauewalter.com.br/?d=wxyz5678';

describe('sua nota: de 0 a 10, de meio em meio', () => {
  it('tudo no ângulo e tudo defendido dá 10; tudo pra fora e nada defendido fica no chão', () => {
    expect(notaDosPenaltis(vezes(5, chute('gol', { angulo: true })), vezes(5, pegou))?.valor).toBe(10);
    expect(notaDosPenaltis(vezes(5, chute('fora')), vezes(5, sofreu))?.valor).toBe(2);
    expect(notaDosLances(vezes(3, chute('fora')))?.valor).toBe(1);
  });

  it('gol vale mais que trave, que vale mais que defesa do goleiro, que vale mais que bola pra fora', () => {
    const so = (c: ChuteDaNota) => notaDosLances([c])!.valor;
    expect(so(chute('gol', { angulo: true }))).toBeGreaterThan(so(chute('gol')));
    expect(so(chute('gol'))).toBeGreaterThan(so(chute('trave')));
    expect(so(chute('trave'))).toBeGreaterThan(so(chute('defesa')));
    expect(so(chute('defesa'))).toBeGreaterThan(so(chute('barreira')));
    expect(so(chute('barreira'))).toBeGreaterThan(so(chute('fora')));
  });

  it('nos pênaltis, a colocação conta: canto acima do colocado, acima do meio', () => {
    const com = (faixa: ChuteDaNota['faixa']) => notaDosPenaltis([chute('gol', { faixa })], [])!.valor;
    expect(com('canto')).toBeGreaterThan(com('colocado'));
    expect(com('colocado')).toBeGreaterThan(com('meio'));
  });

  it('carimbar o lance de verdade é nota 10', () => {
    expect(notaDosLances([chute('gol', { recriou: true })])?.valor).toBe(10);
  });

  it('o batedor da máquina que errou o gol não entra na conta', () => {
    const base = notaDosPenaltis([chute('gol')], [pegou])!.valor;
    expect(notaDosPenaltis([chute('gol')], [pegou, { desfecho: 'fora', pontos: 0 }])?.valor).toBe(base);
  });

  it('fica sempre de 0 a 10 e de meio em meio, em qualquer partida', () => {
    const tipos = [chute('gol'), chute('gol', { angulo: true }), chute('trave'), chute('defesa'), chute('barreira'), chute('fora')];
    for (let i = 0; i < 6 ** 3; i++) {
      const n = notaDosLances([tipos[i % 6], tipos[Math.floor(i / 6) % 6], tipos[Math.floor(i / 36) % 6]])!.valor;
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThanOrEqual(10);
      expect(Number.isInteger(n * 2)).toBe(true);
    }
  });

  it('sem nenhum chute, não há nota', () => {
    expect(notaDosPenaltis([], [])).toBeNull();
    expect(notaDosLances([])).toBeNull();
  });

  it('escreve com vírgula', () => {
    expect(escreverNota(4.5)).toBe('4,5');
    expect(escreverNota(7)).toBe('7');
    expect(escreverNota(10)).toBe('10');
  });
});

describe('a zoeira combina com o que aconteceu', () => {
  const da = (tipo: keyof typeof ZOEIRAS_DA_NOTA) => ZOEIRAS_DA_NOTA[tipo];

  it('fala do erro que mais apareceu', () => {
    expect(da('fora')).toContain(notaDosLances([chute('gol'), chute('gol'), chute('fora')])!.zoeira);
    expect(da('goleiro')).toContain(notaDosLances([chute('gol'), chute('defesa'), chute('gol')])!.zoeira);
    expect(da('barreira')).toContain(notaDosLances([chute('gol'), chute('gol'), chute('barreira')])!.zoeira);
    expect(da('trave')).toContain(notaDosLances([chute('gol'), chute('trave'), chute('trave')])!.zoeira);
  });

  it('nota alta comemora, nota no chão aponta a saída, e sem chute errado não inventa erro', () => {
    expect(da('gala')).toContain(notaDosLances(vezes(3, chute('gol', { angulo: true })))!.zoeira);
    expect(da('sufoco')).toContain(notaDosLances(vezes(3, chute('fora')))!.zoeira);
    expect(da('raspando')).toContain(notaDosPenaltis(vezes(5, chute('gol', { faixa: 'meio' })), vezes(5, sofreu))!.zoeira);
  });

  it('o mesmo resultado mostra sempre a mesma zoeira', () => {
    const partida = [chute('gol'), chute('fora'), chute('defesa')];
    expect(notaDosLances(partida)).toEqual(notaDosLances(partida));
  });

  it('cabe no balão: até 42 letras, com ponto final e sem número de nota', () => {
    for (const frase of Object.values(ZOEIRAS_DA_NOTA).flat()) {
      expect(frase.length, frase).toBeLessThanOrEqual(42);
      expect(frase, frase).toMatch(/[.!]$/);
      expect(frase, frase).not.toMatch(/\d/);
    }
  });
});

describe('a nota vai na mensagem', () => {
  it('pênaltis: a nota no convite e a zoeira na linha de baixo, com o link no fim', () => {
    const texto = textoSharePenaltis(conviteX1Penaltis(27, 'pro São Paulo', true, 4.5), LINK, 'A arquibancada ganhou uma bola.');
    expect(texto).toBe(`Te desafio nos pênaltis: fiz 27 pro São Paulo, nota 4,5. Faz mais?\nA arquibancada ganhou uma bola.\n${LINK}`);
    expect(conviteX1Penaltis(27, 'pro São Paulo', false, 4.5)).toBe('Fiz 27 pro São Paulo nos Pênaltis, nota 4,5. Vem pro jogo:');
  });

  it('lances: a zoeira vai ao lado dos emojis, e a medalha nova passa na frente dela', () => {
    const convite = conviteLances(96, 'pro Flamengo', true, 8);
    expect(convite).toBe('Te desafio nos Lances do Jogo: fiz 96 pro Flamengo, nota 8. Faz mais?');
    expect(textoShareLances(convite, '⚽⚽🧤', null, LINK, 'A rede trabalhou hoje.')).toBe(`${convite}\n⚽⚽🧤 A rede trabalhou hoje.\n${LINK}`);
    expect(textoShareLances(convite, '⚽⚽🧤', 'Ouro no lance', LINK, 'A rede trabalhou hoje.')).toBe(`${convite}\n⚽⚽🧤 Ouro no lance\n${LINK}`);
  });

  it('nunca passa de 2 linhas antes do link', () => {
    const antes = (t: string) => t.slice(0, t.indexOf('https://')).trimEnd().split('\n').length;
    expect(antes(textoSharePenaltis(conviteX1Penaltis(27, null, true, 4.5), LINK, 'x.'))).toBeLessThanOrEqual(2);
    expect(antes(textoShareLances(conviteLances(27, null, true, 4.5), '⚽⚽⚽', null, LINK, 'x.'))).toBeLessThanOrEqual(2);
  });
});

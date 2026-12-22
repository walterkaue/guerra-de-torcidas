import { describe, expect, it } from 'vitest';
import { conviteX1Penaltis, conviteX1Prova, textoSharePenaltis, textoShareProva } from './convites';
import { linhaDoCard } from './cardProva';
import { conviteLances, textoShareLances } from './lancesTelaUnica';
import { emojisDaPartida, textoDaMedalhaNova } from './lancesTextos';
import {
  dividirFrases,
  htmlDoBalao,
  juntarPedacos,
  linkDoWhatsApp,
  mensagemParaLeitor,
  ordenarNovidades,
  pedacosDaMensagem,
  temEstrela,
} from './resultadoDuasCamadas';

const SITE = 'https://torcida.kauewalter.com.br';
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const desesc = (s: string) => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&amp;/g, '&');
/** O que o balão mostra, como texto: o HTML sem as tags. */
const textoDoBalao = (mensagem: string) => desesc(htmlDoBalao(mensagem, esc).replace(/<[^>]+>/g, ''));
/** O texto que vai no link do WhatsApp. */
const textoDoZap = (href: string) => decodeURIComponent(href.slice(href.indexOf('?text=') + 6));

// As mensagens de verdade dos 3 jogos, montadas pelas mesmas funções das telas (TEXTOS, PR #166).
const MENSAGENS = {
  lances: textoShareLances(
    conviteLances(85, 'pro Flamengo', true),
    emojisDaPartida(['gol', 'defesa', 'gol']),
    textoDaMedalhaNova('bronze', 'A falta do tri'),
    `${SITE}/?l=abcd1234`,
  ),
  penaltis: textoSharePenaltis(conviteX1Penaltis(47, 'pra Chapecoense', true), `${SITE}/?d=wxyz5678`),
  prova: textoShareProva({
    codigo: true,
    convite: conviteX1Prova(58, true),
    linha: linhaDoCard('6 de 8 certas', 58, 'pro Grêmio'),
    escada: '🟩🟩🟥🟩🟩🟩🟥🟩',
    link: `${SITE}/?p=prova999`,
  }),
};

describe('prévia da mensagem do desafio', () => {
  for (const [jogo, mensagem] of Object.entries(MENSAGENS)) {
    it(`${jogo}: o balão mostra exatamente o que vai no link do wa.me (só sem o "https://")`, () => {
      const zap = textoDoZap(linkDoWhatsApp(mensagem));
      expect(zap).toBe(mensagem);
      expect(textoDoBalao(mensagem)).toBe(zap.replace(/https:\/\//g, ''));
      // Mesmas quebras de linha e o link inteiro, com o código do desafio.
      expect(juntarPedacos(pedacosDaMensagem(mensagem))).toBe(zap);
      expect(zap).toMatch(/\/\?[dlp]=[a-z0-9]{8}$/);
    });

    it(`${jogo}: o leitor de tela lê o link como "link do desafio"`, () => {
      const lido = mensagemParaLeitor(mensagem);
      expect(lido.startsWith('Mensagem que vai junto: ')).toBe(true);
      expect(lido).toContain('link do desafio');
      expect(lido).not.toMatch(/https?:|kauewalter/);
      expect(lido).not.toContain('\n');
    });
  }

  it('Lances e Prova mantêm as linhas; pênaltis é uma linha só', () => {
    expect(textoDoBalao(MENSAGENS.lances).split('\n')).toHaveLength(3);
    expect(textoDoBalao(MENSAGENS.prova).split('\n')).toHaveLength(3);
    expect(textoDoBalao(MENSAGENS.penaltis).split('\n')).toHaveLength(1);
  });

  it('o link no balão é um pedaço à parte, sem o "https://"', () => {
    const pedacos = pedacosDaMensagem(MENSAGENS.penaltis);
    expect(pedacos.at(-1)).toEqual({ link: `${SITE}/?d=wxyz5678`, mostra: 'torcida.kauewalter.com.br/?d=wxyz5678' });
    expect(htmlDoBalao(MENSAGENS.penaltis, esc)).toContain('<span class="res-msg-link">torcida.kauewalter.com.br/?d=wxyz5678</span>');
  });

  it('escapa o texto (o apelido nunca vai no balão, mas nada passa cru)', () => {
    expect(htmlDoBalao('<b>oi</b> https://x.y/?a=1&b=2', esc)).toBe('&lt;b&gt;oi&lt;/b&gt; <span class="res-msg-link">x.y/?a=1&amp;b=2</span>');
  });
});

describe('o que fica na 1ª dobra e o que desce para os detalhes', () => {
  it('a frase da placa é a zoeira da nota; sem nota, a melhor do narrador; o resto vai para os detalhes', () => {
    expect(dividirFrases({ zoeira: 'Bateu no meio e rezou.', frases: ['A', 'B'], comDuelo: false })).toEqual({ naPlaca: 'Bateu no meio e rezou.', nosDetalhes: ['A', 'B'] });
    expect(dividirFrases({ zoeira: null, frases: ['A', 'B'], comDuelo: false })).toEqual({ naPlaca: 'A', nosDetalhes: ['B'] });
    expect(dividirFrases({ zoeira: null, frases: [], comDuelo: false })).toEqual({ naPlaca: null, nosDetalhes: [] });
  });

  it('desafio recebido: o placar do desafio ocupa o lugar da frase, e todas as frases descem', () => {
    expect(dividirFrases({ zoeira: 'Z', frases: ['A'], comDuelo: true })).toEqual({ naPlaca: null, nosDetalhes: ['Z', 'A'] });
  });

  it('as novidades descem nesta ordem: medalha, recorde, 3 melhores do dia', () => {
    const n = [{ tipo: 'top3' as const }, { tipo: 'recorde' as const }, { tipo: 'medalha' as const }];
    expect(ordenarNovidades(n).map((x) => x.tipo)).toEqual(['medalha', 'recorde', 'top3']);
    expect(n[0].tipo).toBe('top3'); // não mexe na lista de quem chamou
  });

  it('a estrela no "Ver detalhes" é só para medalha e recorde (3 melhores do dia acontece quase sempre)', () => {
    expect(temEstrela([{ tipo: 'medalha' }])).toBe(true);
    expect(temEstrela([{ tipo: 'top3' }, { tipo: 'recorde' }])).toBe(true);
    expect(temEstrela([{ tipo: 'top3' }])).toBe(false);
    expect(temEstrela([])).toBe(false);
  });
});

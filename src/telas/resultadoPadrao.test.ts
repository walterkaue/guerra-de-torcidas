// O HTML do resultado padrão, sem navegador: a ordem da 1ª dobra e a mensagem igual nos dois lugares.
import { afterEach, describe, expect, it, vi } from 'vitest';

// As telas leem o endereço da página ao carregar (parâmetros de desenvolvimento).
vi.hoisted(() => {
  Object.assign(globalThis, { location: { search: '', hash: '', hostname: 'localhost', pathname: '/', href: 'http://localhost/' } });
});

import { timePorId } from '../dados/times';
import { esquecerDoPalpite, guardarDoPalpite } from '../jogo/palpiteAberto';
import { htmlResultado, htmlDoDuelo, novidadeDoTop3, type PartesDoResultado } from './resultadoPadrao';

const MENSAGEM = 'Te desafio nos pênaltis: fiz 85 pro Cruzeiro, nota 7. Faz mais?\nhttps://torcida.kauewalter.com.br/?d=abcd1234';
const base: PartesDoResultado = {
  time: timePorId('cruzeiro')!,
  classe: 'resultado venceu',
  rotulo: 'Fim de jogo',
  titulo: 'Vitória',
  ganhou: true,
  placar: '<section class="res-placar"></section>',
  lembranca: 'Final de 1976: foi 3 x 2.',
  pontos: { total: 85, paraTime: 'pro Cruzeiro' },
  nota: { valor: 7, zoeira: 'O goleiro saiu de luva quente.' },
  situacao: '<span class="selo">Tá no placar</span>',
  detalhe: '<div class="numeros"></div>',
  frases: ['Frase do narrador.'],
  novidades: [novidadeDoTop3('Suas 3 melhores hoje: 85')],
  mensagem: MENSAGEM,
  comDesafio: true,
  maisUma: 'Mais uma',
  linhaDeAmanha: 'Amanhã tem Time do Dia novo. Volta aí!',
};
/** O que fica antes de "Ver detalhes da partida" (a dobra) e o que fica dentro dele. */
const partes = (p: Partial<PartesDoResultado> = {}) => {
  const html = htmlResultado({ ...base, ...p });
  const corte = html.indexOf('id="res-detalhes"');
  return { html, dobra: html.slice(0, corte), detalhes: html.slice(corte, html.indexOf('class="res-convites"')) };
};

afterEach(() => esquecerDoPalpite());

describe('resultado padrão', () => {
  it('a dobra, na ordem: título, placar, placa, mandar, mostrar, o que tem depois, detalhes', () => {
    const { dobra } = partes();
    const ordem = ['res-titulo', 'res-placar', 'res-valeu', 'res-numeros', 'adesivo', 'res-situacao', 'botao-mandar', 'res-mostrar', 'res-depois', 'res-ver'].map((c) => dobra.indexOf(c));
    expect(ordem.every((n) => n > 0)).toBe(true);
    expect([...ordem].sort((a, b) => a - b)).toEqual(ordem);
  });

  it('lembrança, 3 melhores do dia e as outras frases descem para os detalhes', () => {
    const { dobra, detalhes } = partes();
    for (const t of ['Final de 1976', 'Suas 3 melhores hoje', 'Frase do narrador.']) {
      expect(dobra).not.toContain(t);
      expect(detalhes).toContain(t);
    }
    expect(dobra).toContain('O goleiro saiu de luva quente.');
  });

  it('desafio recebido: o placar do desafio na placa, a frase nos detalhes', () => {
    const { dobra, detalhes } = partes({ duelo: htmlDoDuelo({ voce: 85, outro: 62, nomeDoOutro: 'Zé <b', venceu: true }) });
    expect(dobra).toContain('Desafio: você 85, Zé &#60;b 62.');
    expect(dobra).not.toContain('O goleiro saiu de luva quente.');
    expect(detalhes).toContain('O goleiro saiu de luva quente.');
  });

  it('o botão manda a mesma mensagem que a folha mostra, e só o amarelo do rodapé é botão forte', () => {
    const { html } = partes();
    expect(html).toContain(`href="https://wa.me/?text=${encodeURIComponent(MENSAGEM)}"`);
    expect(html).toContain('torcida.kauewalter.com.br/?d=abcd1234</span>');
    expect(html.match(/class="botao"/g)).toHaveLength(1);
    expect(html).not.toContain('botao-zap');
  });

  it('sem código, "Mandar no grupo"; sem valer, aviso acima e nenhuma placa de pontos', () => {
    const { dobra } = partes({ comDesafio: false, pontos: null, nota: null, situacao: '', aviso: { texto: 'Caiu a conexão: essa partida não vale pontos.', forte: true } });
    expect(dobra).toContain('Mandar no grupo');
    expect(dobra).not.toContain('res-numeros');
    expect(dobra.indexOf('res-aviso')).toBeLessThan(dobra.indexOf('Frase do narrador.'));
  });

  it('uma linha só do que tem depois: o convite ao Palpite passa na frente do Time do Dia de amanhã', () => {
    expect(partes().dobra).toContain('Amanhã tem Time do Dia novo.');
    guardarDoPalpite(
      [{ id: 'j', rodada: 1101, competicao: 'Mineiro', fase: null, mandante_id: 'cruzeiro', visitante_id: 'atletico-mg', inicio: new Date(Date.now() + 86_400_000).toISOString(), status_api: 'TIMED', confirmado_em: null, anulado: false }],
      new Set(),
    );
    const { dobra } = partes();
    expect(dobra).toContain('Cruzeiro x Atlético-MG');
    expect(dobra).not.toContain('Amanhã tem');
    expect(partes({ linhaDeAmanha: undefined }).dobra.match(/class="res-depois/g)).toHaveLength(1);
  });
});

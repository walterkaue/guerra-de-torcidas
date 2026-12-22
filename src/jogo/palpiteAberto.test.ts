import { afterEach, describe, expect, it } from 'vitest';
import { convitePalpite, esquecerDoPalpite, guardarDoPalpite, jogoParaPalpitar, type JogoDoConvite } from './palpiteAberto';

const NOMES: Record<string, string> = { cruzeiro: 'Cruzeiro', 'atletico-mg': 'Atlético-MG', vasco: 'Vasco' };
const nome = (id: string) => NOMES[id] ?? id;

/** Especial de estadual: Cruzeiro x Atlético-MG, dom 17/01/2027, 17h de Brasília. */
const CLASSICO: JogoDoConvite = {
  id: 'j1',
  rodada: 1101,
  mandante_id: 'cruzeiro',
  visitante_id: 'atletico-mg',
  mandante_fora: null,
  visitante_fora: null,
  competicao: 'Mineiro',
  fase: null,
  inicio: '2027-01-17T20:00:00Z',
  status_api: 'TIMED',
  confirmado_em: null,
  anulado: false,
};
const SEMANA_DO_JOGO = new Date('2027-01-12T15:00:00Z');
const semPalpite = new Set<string>();

afterEach(() => esquecerDoPalpite());

describe('jogo para palpitar', () => {
  const achar = (o: Partial<JogoDoConvite> = {}, time = 'cruzeiro', agora = SEMANA_DO_JOGO, feitos: ReadonlySet<string> = semPalpite) =>
    jogoParaPalpitar([{ ...CLASSICO, ...o }], feitos, time, agora)?.id ?? null;

  it('o jogo aberto do time, em casa ou fora, sem palpite', () => {
    expect(achar()).toBe('j1');
    expect(achar({}, 'atletico-mg')).toBe('j1');
  });

  it('não chama: time sem jogo, já palpitou, já começou, adiado, anulado', () => {
    expect(achar({}, 'vasco')).toBeNull();
    expect(achar({}, 'cruzeiro', SEMANA_DO_JOGO, new Set(['j1']))).toBeNull();
    expect(achar({}, 'cruzeiro', new Date('2027-01-17T20:00:01Z'))).toBeNull();
    expect(achar({ status_api: 'POSTPONED' })).toBeNull();
    expect(achar({ anulado: true })).toBeNull();
  });

  it('só o jogo da rodada que a aba Palpites abre: um especial a mais de 7 dias espera', () => {
    expect(achar({}, 'cruzeiro', new Date('2027-01-05T15:00:00Z'))).toBeNull();
  });
});

describe('convite no resultado', () => {
  it('usa o que a Home já leu: nome dos times, dia e hora, sem prazo nem contagem', () => {
    guardarDoPalpite([CLASSICO], semPalpite);
    const c = convitePalpite('cruzeiro', SEMANA_DO_JOGO, nome);
    expect(c).toEqual({ jogo: 'Cruzeiro x Atlético-MG', linha: 'Dom 17/01, 17h. Qual é o seu palpite?' });
    expect(`${c?.jogo} ${c?.linha}`).not.toMatch(/fecha|falta|corre|última|só até/i);
  });

  it('a Home não leu, ou não soube dos palpites da pessoa: sem convite', () => {
    expect(convitePalpite('cruzeiro', SEMANA_DO_JOGO, nome)).toBeNull();
    guardarDoPalpite([CLASSICO], null);
    expect(convitePalpite('cruzeiro', SEMANA_DO_JOGO, nome)).toBeNull();
  });

  it('depois de palpitar, some até a Home ler de novo', () => {
    guardarDoPalpite([CLASSICO], semPalpite);
    esquecerDoPalpite();
    expect(convitePalpite('cruzeiro', SEMANA_DO_JOGO, nome)).toBeNull();
  });
});

import { describe, expect, it } from 'vitest';
import {
  corpoEspecial,
  diaEHoraDeBrasilia,
  esperandoPlacar,
  formDoJogo,
  FORA,
  inicioDeBrasilia,
  linhaDaRodadaFechada,
  resumoDaRodada,
  seloEmAberto,
  sincronizacaoCalma,
  TEXTO_SINC_CALMA,
  textoDoErro,
  tituloEspecial,
  validarForm,
  type FormEspecial,
} from './adminEspeciais';

const base: FormEspecial = {
  competicao: ' Copa do Brasil ',
  fase: 'Final · volta',
  mandante: 'flamengo',
  mandanteFora: '',
  visitante: FORA,
  visitanteFora: ' Time X ',
  dia: '2026-12-06',
  hora: '16:00',
};

describe('jogos especiais do admin', () => {
  it('monta o ISO de Brasília e volta', () => {
    expect(inicioDeBrasilia('2026-12-06', '16:00')).toBe('2026-12-06T16:00:00-03:00');
    expect(diaEHoraDeBrasilia('2026-12-06T19:00:00Z')).toEqual({ dia: '2026-12-06', hora: '16:00' });
    expect(diaEHoraDeBrasilia('2026-12-07T01:30:00Z')).toEqual({ dia: '2026-12-06', hora: '22:30' });
  });

  it('monta o corpo com id ou nome de fora', () => {
    expect(corpoEspecial('criar', base)).toEqual({
      acao: 'criar',
      competicao: 'Copa do Brasil',
      fase: 'Final · volta',
      mandante: { id: 'flamengo' },
      visitante: { fora: 'Time X' },
      inicio: '2026-12-06T16:00:00-03:00',
    });
    expect(corpoEspecial('editar', base, 'j1').jogoId).toBe('j1');
  });

  it('valida o formulário', () => {
    expect(validarForm(base)).toBeNull();
    expect(validarForm({ ...base, competicao: ' ' })).toMatch(/competição/);
    expect(validarForm({ ...base, visitante: 'flamengo' })).toMatch(/mesmo time/);
    expect(validarForm({ ...base, mandante: FORA, mandanteFora: 'Y' })).toMatch(/time do jogo/);
    expect(validarForm({ ...base, visitanteFora: '' })).toMatch(/nome/);
    expect(validarForm({ ...base, dia: '' })).toMatch(/inválidos/);
    expect(validarForm({ ...base, fase: 'x'.repeat(41) })).toMatch(/40/);
  });

  it('explica os motivos do servidor', () => {
    expect(textoDoErro('ja_comecou')).toMatch(/horário/);
    expect(textoDoErro('tem_palpite')).toMatch(/anule/);
    expect(textoDoErro('coisa_nova')).toContain('coisa_nova');
    expect(textoDoErro(null)).toMatch(/Tente/);
    for (const m of ['sem_time_do_jogo', 'sem_time_dos_20', 'fora_e_time_do_jogo', 'fora_e_dos_20', 'brasileirao_so_com_times_do_jogo', 'brasileirao_so_com_os_20']) {
      expect(textoDoErro(m)).toMatch(/time do jogo|times do jogo/);
    }
  });

  it('título e formulário de um jogo cadastrado', () => {
    expect(tituloEspecial({ competicao: 'Supercopa', fase: null })).toBe('Supercopa');
    expect(tituloEspecial({ competicao: 'Copa', fase: 'Final' })).toBe('Copa · Final');
    const f = formDoJogo({ competicao: 'C', fase: null, mandante_id: null, visitante_id: 'palmeiras', mandante_fora: 'Z', visitante_fora: null, inicio: '2026-12-06T19:00:00Z' });
    expect(f).toMatchObject({ mandante: FORA, mandanteFora: 'Z', visitante: 'palmeiras', fase: '', hora: '16:00' });
  });
});

// Limpeza do #admin (20/12/2026): sincronização calma fora de temporada, "Esperando o placar", rodada fechada numa linha.
const agora = new Date('2026-12-20T18:00:00Z');
const h = (horas: number) => new Date(agora.getTime() + horas * 3600_000).toISOString();
const jogo = (id: string, rodada: number, horas: number, extra: Record<string, unknown> = {}) => ({
  id,
  rodada,
  inicio: h(horas),
  status_api: 'TIMED',
  confirmado_em: null as string | null,
  anulado: false,
  competicao: null as string | null,
  ...extra,
});

describe('sincronização fora de temporada', () => {
  const falha404 = { ok: false, mensagem: 'API 2027 respondeu 404' };

  it('404 só do ano da configuração, antes da 1ª rodada: calma', () => {
    expect(sincronizacaoCalma(falha404, 2027, [jogo('a', 38, -400)], agora)).toBe(true);
    expect(TEXTO_SINC_CALMA(2027)).toBe(
      'A API ainda não tem a temporada 2027. É o esperado até janeiro; os jogos especiais não dependem dela.',
    );
  });

  it('qualquer outra falha continua falha', () => {
    expect(sincronizacaoCalma({ ok: false, mensagem: 'API 2027 respondeu 429' }, 2027, [], agora)).toBe(false);
    expect(sincronizacaoCalma({ ok: false, mensagem: 'API 2026 respondeu 404' }, 2027, [], agora)).toBe(false);
    expect(sincronizacaoCalma({ ok: false, mensagem: 'API 2026 respondeu 500; API 2027 respondeu 404' }, 2027, [], agora)).toBe(false);
    expect(sincronizacaoCalma({ ok: false, mensagem: 'API 2027 respondeu 404; Time sem par' }, 2027, [], agora)).toBe(false);
    expect(sincronizacaoCalma({ ok: false, mensagem: 'Falta o segredo FOOTBALL_DATA_TOKEN nas funções.' }, 2027, [], agora)).toBe(false);
    expect(sincronizacaoCalma({ ok: false, mensagem: null }, 2027, [], agora)).toBe(false);
    expect(sincronizacaoCalma(falha404, null, [], agora)).toBe(false);
  });

  it('deu certo não é "calma": é sincronização normal', () => {
    expect(sincronizacaoCalma({ ok: true, mensagem: null }, 2027, [], agora)).toBe(false);
  });

  it('com a 1ª rodada do ano já começada, o 404 volta a ser falha', () => {
    const comecou = [jogo('p', 2701, -2)];
    expect(sincronizacaoCalma(falha404, 2027, comecou, agora)).toBe(false);
    expect(sincronizacaoCalma(falha404, 2027, [jogo('p', 2701, 200)], agora)).toBe(true);
  });

  it('de 20/01 em diante vale o aviso da 1ª rodada, não a calma', () => {
    expect(sincronizacaoCalma(falha404, 2027, [], new Date('2027-01-19T12:00:00Z'))).toBe(true);
    expect(sincronizacaoCalma(falha404, 2027, [], new Date('2027-01-20T03:00:00Z'))).toBe(false);
  });
});

describe('Esperando o placar', () => {
  it('jogo que já começou, sem confirmar nem anular, especial ou de rodada, do mais antigo ao mais novo', () => {
    const jogos = [
      jogo('futuro', 2701, 5),
      jogo('rodada', 38, -30),
      jogo('confirmado', 38, -50, { confirmado_em: h(-40) }),
      jogo('anulado', 38, -50, { anulado: true }),
      jogo('especial', 1010, -4, { competicao: 'Estadual' }),
    ];
    expect(esperandoPlacar(jogos, agora).map((j) => j.id)).toEqual(['rodada', 'especial']);
  });

  it('deixa de fora as rodadas 32 a 37 de 2026 (regra de operação depois do zerar)', () => {
    expect(esperandoPlacar([jogo('velho', 37, -500), jogo('ok', 38, -30)], agora).map((j) => j.id)).toEqual(['ok']);
  });

  it('nada esperando: lista vazia', () => {
    expect(esperandoPlacar([jogo('a', 38, -30, { confirmado_em: h(-1) })], agora)).toEqual([]);
  });
});

describe('rodada fechada numa linha', () => {
  it('toda confirmada', () => {
    const r = resumoDaRodada(Array.from({ length: 10 }, (_, i) => jogo(`j${i}`, 38, -100, { confirmado_em: h(-90) })));
    expect(r).toEqual({ total: 10, confirmados: 10, anulados: 0, fechada: true });
    expect(linhaDaRodadaFechada(38, r)).toBe('38ª rodada de 2026: 10 de 10 confirmados');
  });

  it('com anulado também fecha, e a linha diz', () => {
    const jogos = [jogo('a', 2738, -9, { confirmado_em: h(-1) }), jogo('b', 2738, -9, { anulado: true })];
    const r = resumoDaRodada(jogos);
    expect(r.fechada).toBe(true);
    expect(linhaDaRodadaFechada(2738, r)).toBe('38ª rodada de 2027: 1 de 2 confirmados e 1 anulado');
  });

  it('com jogo por confirmar, ou vazia, não fecha', () => {
    expect(resumoDaRodada([jogo('a', 38, -9, { confirmado_em: h(-1) }), jogo('b', 38, -9)]).fechada).toBe(false);
    expect(resumoDaRodada([]).fechada).toBe(false);
  });
});

describe('selo do jogo sem placar', () => {
  const esp = (horas: number) => jogo('e', 1010, horas, { competicao: 'Estadual' });

  it('especial: Aberto, Rolando até 3 h do início, depois Esperando o placar', () => {
    expect(seloEmAberto(esp(2), agora)).toBe('Aberto');
    expect(seloEmAberto(esp(-1), agora)).toBe('Rolando');
    expect(seloEmAberto(esp(-2.99), agora)).toBe('Rolando');
    expect(seloEmAberto(esp(-3), agora)).toBe('Esperando o placar');
    expect(seloEmAberto(esp(-72), agora)).toBe('Esperando o placar');
  });

  it('rodada do Brasileirão segue "Não confirmado"', () => {
    expect(seloEmAberto(jogo('r', 38, -10), agora)).toBe('Não confirmado');
  });
});

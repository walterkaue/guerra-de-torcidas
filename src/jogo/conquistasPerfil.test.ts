import { describe, expect, it } from 'vitest';
import { timePorId } from '../dados/times';
import {
  CONVITE_SEM_MEDALHA,
  montarConquistasDoPerfil,
  rumoMaisPerto,
  textoDosTrofeus,
  torcidaNoPerfil,
  totaisDasMedalhas,
} from './conquistasPerfil';
import { montarEstante, type Trofeu } from './galeria';
import { MEDALHAS } from './lances';
import { montarMedalhas, type LinhaMedalha } from './lancesTextos';

const ficha = (id: string) => ({ titulo: `Lance ${id}`, clube: id.startsWith('penaltis:') ? 'flamengo' : 'sao-paulo' });
const linha = (lance_id: string, gols: number, recriados = 0, vitorias = 0): LinhaMedalha => ({ lance_id, gols, recriados, vitorias, medalha: null });
const sp = timePorId('sao-paulo')!;
const chape = timePorId('chapecoense')!;
const trofeu = (t: Partial<Trofeu>): Trofeu => ({ trofeu: 'campeao_semana', prateleira: 'trofeus', time_id: 'sao-paulo', semana: '2026-11-30', mes: null, serie: null, ...t });

describe('bloco Conquistas do Perfil: medalhas', () => {
  it('com medalhas: os três totais (a mesma soma das Conquistas) e o rumo da mais perto de sair', () => {
    const m = montarMedalhas([linha('a', 52, 11), linha('b', 24, 3), linha('c', 7), linha('penaltis:x', 12, 0, 2)], ficha);
    const c = montarConquistasDoPerfil(m, null);
    expect(c.medalhas).toEqual({ ouro: 1, prata: 1, bronze: 2 });
    expect(c.medalhas).toEqual(totaisDasMedalhas(m.porClube));
    expect(c.semMedalha).toBe(false);
    // Faltam 13 no "c" (7/20), 26 no "b" (24/50) e 38 na disputa (12/50): o "c" está mais perto.
    expect(c.linha).toEqual({ texto: 'Rumo à prata · 7/20', titulo: 'Lance c' });
  });

  it('o rumo usa a linha do resultado: ouro em gols e em carimbados, e a disputa de pênaltis', () => {
    expect(rumoMaisPerto(montarMedalhas([linha('b', 24, 3)], ficha).porLance)?.texto).toBe('Rumo ao ouro · 24/50');
    expect(rumoMaisPerto(montarMedalhas([linha('b', 53, 7)], ficha).porLance)?.texto).toBe('Rumo ao ouro · 7/10 carimbando');
    expect(rumoMaisPerto(montarMedalhas([linha('penaltis:x', 12, 0, 2)], ficha).porLance)?.texto).toMatch(/^Rumo à prata/);
  });

  it('empate no que falta: vai o de mais gols', () => {
    const m = montarMedalhas([linha('a', 3), linha('b', 23)], ficha);
    // "a" falta 2 pro bronze; "b" falta 27 pro ouro... e um terceiro com 18 (falta 2 pra prata) empata com "a".
    const m2 = montarMedalhas([linha('a', 3), linha('d', 18), linha('b', 23)], ficha);
    expect(rumoMaisPerto(m.porLance)?.titulo).toBe('Lance a');
    expect(rumoMaisPerto(m2.porLance)?.titulo).toBe('Lance d');
  });

  it('tudo ouro completo: sem linha', () => {
    const c = montarConquistasDoPerfil(montarMedalhas([linha('a', 60, 12)], ficha), null);
    expect(c.medalhas.ouro).toBe(1);
    expect(c.linha).toBeNull();
  });

  it('sem nenhuma medalha (nem leitura, nem gols de sobra): convite com o número da régua', () => {
    for (const linhas of [[], [linha('a', 3)]]) {
      const c = montarConquistasDoPerfil(montarMedalhas(linhas, ficha), null);
      expect(c.semMedalha).toBe(true);
      expect(c.medalhas).toEqual({ ouro: 0, prata: 0, bronze: 0 });
      expect(c.linha).toEqual({ texto: CONVITE_SEM_MEDALHA });
    }
    expect(CONVITE_SEM_MEDALHA).toContain(`${MEDALHAS[0].acertos} gols`);
    expect(MEDALHAS[0]).toMatchObject({ medalha: 'bronze', acertos: 5 });
  });

  it('convite sem urgência e neutro de gênero (as palavras proibidas, src/palavrasProibidas.test.ts)', () => {
    expect(CONVITE_SEM_MEDALHA).not.toMatch(/falta pouco|volte|corre|hoje|dias seguidos|sequência|\bele\b|\bela\b/i);
  });
});

describe('bloco Conquistas do Perfil: troféus da torcida', () => {
  it('com troféu: a mesma conta do "N troféus" da Galeria e o desenho certo', () => {
    const umaFlamula = torcidaNoPerfil(montarEstante([trofeu({})]), sp);
    expect(umaFlamula).toEqual({ total: 1, desenho: 'flamula', texto: '1 troféu do São Paulo' });
    const comTaca = torcidaNoPerfil(montarEstante([trofeu({}), trofeu({ trofeu: 'campeao_temporada', semana: null, mes: '2026-12-01' })]), sp);
    expect(comTaca).toMatchObject({ total: 2, desenho: 'taca', texto: '2 troféus do São Paulo' });
    expect(torcidaNoPerfil(montarEstante([trofeu({ trofeu: 'maior_torcida', prateleira: 'vitrine' })]), sp).desenho).toBe('megafone');
  });

  it('artigo do time', () => {
    expect(textoDosTrofeus(3, chape)).toBe('3 troféus da Chapecoense');
  });

  it('sem troféu ou em pré-temporada: tracejado e "Ainda não"', () => {
    expect(torcidaNoPerfil(montarEstante([]), sp)).toEqual({ total: 0, desenho: 'vazio', texto: 'Ainda não' });
    expect(torcidaNoPerfil(null, sp)).toEqual({ total: 0, desenho: 'vazio', texto: 'Ainda não' });
  });

  it('"Outro time": a metade da torcida não aparece', () => {
    const c = montarConquistasDoPerfil(montarMedalhas([], ficha), null);
    expect(c.torcida).toBeNull();
  });
});

import { describe, expect, it, vi } from 'vitest';
import { timePorId } from '../dados/times';
import { CONVITE_SEM_MEDALHA, montarConquistasDoPerfil, torcidaNoPerfil } from '../jogo/conquistasPerfil';
import { montarEstante } from '../jogo/galeria';
import { montarMedalhas, type LinhaMedalha } from '../jogo/lancesTextos';

vi.mock('../app', () => ({ esc: (s: string) => s }));
const { htmlConquistasCarregando, htmlConquistasErro, htmlConquistasProntas } = await import('./conquistasPerfilHtml');

const ficha = (id: string) => ({ titulo: `Lance ${id}`, clube: 'sao-paulo' });
const linha = (lance_id: string, gols: number, recriados = 0): LinhaMedalha => ({ lance_id, gols, recriados, vitorias: 0, medalha: null });
const sp = timePorId('sao-paulo')!;
const flamula = montarEstante([{ trofeu: 'campeao_semana', prateleira: 'trofeus', time_id: 'sao-paulo', semana: '2026-11-30', mes: null, serie: null }]);
const quantas = (html: string, trecho: string) => html.split(trecho).length - 1;

describe('HTML do bloco Conquistas do Perfil', () => {
  it('com medalhas e troféu: as duas metades, cada uma abrindo a sua sub-aba', () => {
    const c = montarConquistasDoPerfil(montarMedalhas([linha('a', 52, 11), linha('b', 24, 3)], ficha), torcidaNoPerfil(flamula, sp));
    const html = htmlConquistasProntas(c, { cores: sp.cores, brilho: true });
    expect(html).toContain('data-conq-ir="medalhas"');
    expect(html).toContain('data-conq-ir="galeria"');
    expect(html).toContain('Ver medalhas');
    expect(html).toContain('Ver galeria');
    expect(html).toContain('Rumo ao ouro · 24/50');
    expect(html).toContain('1 troféu do São Paulo');
    expect(html).toContain('Troféus da torcida no jogo');
    expect(html).toContain('svg-flamula');
    expect(html).toContain(sp.cores[0]);
    // Ouro e prata cheios; o bronze (zero) tracejado. O brilho só no ouro.
    expect(html).toContain('class="medalha ouro brilha"');
    expect(html).toContain('class="medalha prata"');
    expect(html).toContain('class="medalha bronze vazia"');
    expect(quantas(html, 'brilha')).toBe(1);
  });

  it('sem brilho pedido (movimento reduzido ou Leve): nenhuma classe de brilho', () => {
    const c = montarConquistasDoPerfil(montarMedalhas([linha('a', 52, 11)], ficha), null);
    expect(htmlConquistasProntas(c, { cores: [] })).not.toContain('brilha');
  });

  it('sem medalha: as três tracejadas e o convite', () => {
    const c = montarConquistasDoPerfil(montarMedalhas([], ficha), torcidaNoPerfil(flamula, sp));
    const html = htmlConquistasProntas(c, { cores: sp.cores, brilho: true });
    expect(quantas(html, ' vazia"')).toBe(3);
    expect(html).toContain(CONVITE_SEM_MEDALHA);
    expect(html).not.toContain('brilha');
  });

  it('sem troféu: a taça tracejada e "Ainda não"', () => {
    const c = montarConquistasDoPerfil(montarMedalhas([linha('a', 6)], ficha), torcidaNoPerfil(montarEstante([]), sp));
    const html = htmlConquistasProntas(c, { cores: sp.cores });
    expect(html).toContain('svg-taca vazia');
    expect(html).toContain('Ainda não');
    expect(html).toContain('data-conq-ir="galeria"');
  });

  it('"Outro time": só a metade das medalhas, no bloco pronto e no esqueleto', () => {
    const c = montarConquistasDoPerfil(montarMedalhas([linha('a', 6)], ficha), null);
    const html = htmlConquistasProntas(c, { cores: [] });
    expect(html).toContain('data-conq-ir="medalhas"');
    expect(html).not.toContain('data-conq-ir="galeria"');
    expect(html).not.toContain('Troféus da torcida');
    expect(htmlConquistasCarregando(false)).not.toContain('Troféus da torcida');
  });

  it('carregando: a mesma estrutura do pronto, parada e sem toque', () => {
    const html = htmlConquistasCarregando(true);
    expect(quantas(html, 'class="cperf-area')).toBe(2);
    expect(html).not.toContain('data-conq-ir');
    expect(html).not.toContain('<button');
    expect(html).toContain('Buscando suas conquistas');
  });

  it('erro: o estado de sempre, com "Tentar de novo"', () => {
    const html = htmlConquistasErro();
    expect(html).toContain('e-erro');
    expect(html).toContain('Tentar de novo');
    expect(html).toContain('data-estado-acao');
  });

  it('nenhum amarelo no bloco (o amarelo é só do botão principal da tela)', () => {
    const c = montarConquistasDoPerfil(montarMedalhas([linha('a', 52, 11)], ficha), torcidaNoPerfil(flamula, sp));
    const html = htmlConquistasProntas(c, { cores: sp.cores, brilho: true });
    expect(html).not.toMatch(/destaque|botao(?!-)|amarelo/);
  });
});

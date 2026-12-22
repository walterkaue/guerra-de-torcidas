// Nomes que saíram das fichas por orientação do advogado (docs/jogo.md, "Nomes reais"). A trava é para não voltarem
// numa importação de catálogo ou da Casa.
import { describe, expect, it } from 'vitest';
import { CASAS } from './casa/dados.gerado';
import { DISPUTAS } from './disputas';
import { LANCES } from './lances';

const temNome = (texto: string, nome: string): boolean => new RegExp(`(^|[^\\p{L}])${nome}([^\\p{L}]|$)`, 'u').test(texto);

describe('nomes fora do jogo', () => {
  it('a campanha da Chapecoense de 2016 não cita jogador', () => {
    const fichas = [...LANCES, ...DISPUTAS].filter((l) => l.id.startsWith('chapecoense-2016-'));
    expect(fichas).toHaveLength(3);
    for (const l of fichas) {
      for (const nome of ['Gil', 'Ananias', 'Dener', 'Tiaguinho', 'Danilo']) {
        expect(temNome(`${l.titulo} ${l.ficha}`, nome), `${l.id}: ${nome}`).toBe(false);
      }
    }
  });

  it('Garrincha não aparece em nenhuma Casa, e as listas do Botafogo não pulam posição', () => {
    for (const casa of Object.values(CASAS)) {
      for (const r of [...casa.recordes.gols, ...casa.recordes.jogos]) expect(r.nome).not.toMatch(/Garrincha/);
    }
    const { gols, jogos } = CASAS.botafogo!.recordes;
    expect(gols.map((r) => `${r.posicao} ${r.nome}`)).toEqual(['1 Quarentinha', '2 Carvalho Leite']);
    expect(jogos.map((r) => `${r.posicao} ${r.nome}`)).toEqual(['1 Nilton Santos']);
  });

  it('o título do lance da Arena Barueri não aponta para quem bateu', () => {
    expect(LANCES.find((l) => l.id === 'sao-paulo-2011-gol-100')!.titulo).toBe('A falta da Arena Barueri');
  });
});

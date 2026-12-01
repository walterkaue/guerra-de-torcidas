import { readFileSync } from 'node:fs';
import { afterEach, describe, expect, it } from 'vitest';
import { AVISO_PRE_TEMPORADA } from './posicao';
import {
  anotarTemporadas,
  avisoPreTemporada,
  definirPreTemporada,
  emPreTemporada,
  maisRecenteEmPre,
  preTemporadaConhecida,
} from './preTemporada';

afterEach(() => definirPreTemporada(null));

const DEZ_ESTREIA = { mes: '2026-12-01', pre_temporada: false };
const NOV_PRE = { mes: '2026-11-01', pre_temporada: true };

describe('estado da pré-temporada (segue o banco)', () => {
  it('sem resposta do banco: não sabe, e não há aviso', () => {
    expect(preTemporadaConhecida()).toBe(false);
    expect(emPreTemporada()).toBe(false);
    expect(avisoPreTemporada()).toBeNull();
  });

  it('temporada mais recente em pré-temporada: aviso de hoje', () => {
    anotarTemporadas([NOV_PRE]);
    expect(preTemporadaConhecida()).toBe(true);
    expect(emPreTemporada()).toBe(true);
    expect(avisoPreTemporada()).toBe(AVISO_PRE_TEMPORADA);
  });

  it('a estreia (pre_temporada false) tira o aviso, em qualquer ordem da lista', () => {
    anotarTemporadas([DEZ_ESTREIA, NOV_PRE]);
    expect(emPreTemporada()).toBe(false);
    expect(avisoPreTemporada()).toBeNull();
    anotarTemporadas([NOV_PRE, DEZ_ESTREIA]);
    expect(avisoPreTemporada()).toBeNull();
    expect(preTemporadaConhecida()).toBe(true);
  });

  it('só a mais recente vale; sem temporada nenhuma, não é pré-temporada', () => {
    expect(maisRecenteEmPre([{ mes: '2027-01-01', pre_temporada: true }, DEZ_ESTREIA])).toBe(true);
    expect(maisRecenteEmPre([])).toBe(false);
  });
});

/** Contexto de canvas que só anota os textos desenhados. */
function contextoFalso(): { c: CanvasRenderingContext2D; textos: { texto: string; y: number }[] } {
  const textos: { texto: string; y: number }[] = [];
  const c = { fillText: (texto: string, _x: number, y: number) => textos.push({ texto, y }) } as unknown as CanvasRenderingContext2D;
  return { c, textos };
}

describe('rodapé dos cards (Telão, Temporada, Troféu e personalizados)', async () => {
  const { rodape } = await import('./card');

  it('em pré-temporada: link, aviso e a linha fixa, como hoje', () => {
    definirPreTemporada(true);
    const { c, textos } = contextoFalso();
    rodape(c, 'https://torcida.kauewalter.com.br', 'Linha fixa', 1696);
    expect(textos.map((t) => t.texto)).toEqual(['torcida.kauewalter.com.br', AVISO_PRE_TEMPORADA, 'Linha fixa']);
    expect(textos[2].y).toBe(1696 + 56 + 48);
  });

  it('fora da pré-temporada (a estreia) ou sem resposta do banco: sem aviso, e a linha fixa sobe', () => {
    for (const estado of [false, null]) {
      definirPreTemporada(estado);
      const { c, textos } = contextoFalso();
      rodape(c, 'https://torcida.kauewalter.com.br', 'Linha fixa', 1696);
      expect(textos.map((t) => t.texto)).toEqual(['torcida.kauewalter.com.br', 'Linha fixa']);
      expect(textos[1].y).toBe(1696 + 56);
    }
  });
});

describe('nenhum lugar desenha o aviso fixo', () => {
  // O aviso só sai por avisoPreTemporada() (cards) e seloPre() (telas). temporada.ts usa o texto só quando a
  // própria temporada lida do banco é de pré-temporada.
  const PERMITIDOS = ['src/jogo/preTemporada.ts', 'src/jogo/posicao.ts', 'src/jogo/temporada.ts', 'src/telas/blocos.ts'];
  const ARQUIVOS = ['src/jogo/card.ts', 'src/jogo/cardPoster.ts', 'src/jogo/cardPlacarSeco.ts', 'src/telas/inicio.ts', 'src/telas/resultadoPadrao.ts'];

  it('cards e telas não importam AVISO_PRE_TEMPORADA', () => {
    for (const arq of ARQUIVOS) {
      expect(PERMITIDOS).not.toContain(arq);
      expect(readFileSync(arq, 'utf8'), arq).not.toContain('AVISO_PRE_TEMPORADA');
    }
    for (const arq of ['src/jogo/card.ts', 'src/jogo/cardPoster.ts', 'src/jogo/cardPlacarSeco.ts']) {
      expect(readFileSync(arq, 'utf8'), arq).toContain('avisoPreTemporada()');
    }
  });
});

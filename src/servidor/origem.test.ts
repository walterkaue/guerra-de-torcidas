import { describe, expect, it } from 'vitest';
import type { EventoFunil } from '../jogo/funil';
import { criarOrigem, ENTROU_LIGADO } from './origem';

/** Um sessionStorage de mentira (ou um que recusa tudo, como na aba anônima de alguns navegadores). */
function guarda(quebrada = false) {
  const m = new Map<string, string>();
  return {
    m,
    getItem: (k: string) => {
      if (quebrada) throw new Error('bloqueado');
      return m.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (quebrada) throw new Error('bloqueado');
      m.set(k, v);
    },
    removeItem: (k: string) => {
      if (quebrada) throw new Error('bloqueado');
      m.delete(k);
    },
  };
}

function montar(opcoes: { entrouLigado?: boolean; guarda?: ReturnType<typeof guarda> } = {}) {
  const eventos: EventoFunil[] = [];
  const g = opcoes.guarda ?? guarda();
  const origem = criarOrigem({ contar: (e) => eventos.push(e), guarda: g, entrouLigado: opcoes.entrouLigado ?? true });
  return { eventos, origem, g };
}

describe('origem da visita', () => {
  it('conta "chegou" quando a página abre com ?de= válido', () => {
    const { eventos, origem } = montar();
    origem.chegar('?de=tt');
    expect(eventos).toEqual([{ ev: 'chegou', tipo: 'tiktok' }]);
  });

  it('não conta nada sem ?de= ou com valor fora da lista', () => {
    const { eventos, origem } = montar();
    origem.chegar('');
    origem.chegar('?de=orkut');
    origem.chegar('?d=abcd2345');
    expect(eventos).toEqual([]);
  });

  it('conta uma vez por carga, mesmo chamado de novo', () => {
    const { eventos, origem } = montar();
    origem.chegar('?de=ig');
    origem.chegar('?de=ig');
    expect(eventos).toHaveLength(1);
  });

  it('conta "entrou" quando o aparelho sem time conclui a escolha, uma vez só', () => {
    const { eventos, origem } = montar();
    origem.chegar('?de=yt');
    origem.entrou();
    origem.entrou();
    expect(eventos).toEqual([
      { ev: 'chegou', tipo: 'youtube' },
      { ev: 'entrou', tipo: 'youtube' },
    ]);
  });

  it('não conta "entrou" de quem não veio de rede nenhuma', () => {
    const { eventos, origem } = montar();
    origem.chegar('');
    origem.entrou();
    expect(eventos).toEqual([]);
  });

  it('a origem atravessa uma recarga da mesma aba (triagem, aquecimento) sem contar "chegou" de novo', () => {
    const g = guarda();
    const a = montar({ guarda: g });
    a.origem.chegar('?de=wa');
    // A página recarrega já sem o ?de= (o endereço foi limpo); a aba é a mesma.
    const b = montar({ guarda: g });
    b.origem.chegar('');
    b.origem.entrou();
    expect(b.eventos).toEqual([{ ev: 'entrou', tipo: 'whatsapp' }]);
    // Depois do "entrou", a aba esquece a origem.
    const c = montar({ guarda: g });
    c.origem.chegar('');
    c.origem.entrou();
    expect(c.eventos).toEqual([]);
  });

  it('com o armazenamento da aba bloqueado, segue contando pela memória e não quebra', () => {
    const { eventos, origem } = montar({ guarda: guarda(true) });
    origem.chegar('?de=fb');
    origem.entrou();
    expect(eventos).toEqual([
      { ev: 'chegou', tipo: 'facebook' },
      { ev: 'entrou', tipo: 'facebook' },
    ]);
  });

  it('o "entrou" está ligado no app (frase aprovada nos Termos) e entra na contagem junto do "chegou"', () => {
    expect(ENTROU_LIGADO).toBe(true);
    const { eventos, origem } = montar({ entrouLigado: ENTROU_LIGADO });
    origem.chegar('?de=ig');
    origem.entrou();
    expect(eventos).toEqual([
      { ev: 'chegou', tipo: 'instagram' },
      { ev: 'entrou', tipo: 'instagram' },
    ]);
  });

  it('com o "entrou" desligado, só o "chegou" é contado', () => {
    const { eventos, origem } = montar({ entrouLigado: false });
    origem.chegar('?de=tt');
    origem.entrou();
    expect(eventos).toEqual([{ ev: 'chegou', tipo: 'tiktok' }]);
  });

  it('nunca guarda nada além do nome da rede', () => {
    const { origem, g } = montar();
    origem.chegar('?de=tt&time=flamengo&d=abcd2345');
    expect([...g.m.values()]).toEqual(['tiktok']);
  });
});

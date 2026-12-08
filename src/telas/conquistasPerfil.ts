// Bloco "Conquistas" do Perfil (docs/visual.md, seção 3.1): baixa sob demanda, com o catálogo dos lances (para a ficha
// das medalhas) e a leitura da Galeria. Só leitura, do que o servidor já calcula: minhas_medalhas() (a mesma leitura e a
// mesma montagem de Tabela > Conquistas) e galeria_trofeus() do time do coração (a mesma conta do "N troféus" da
// Galeria). Nada novo no servidor.

import { ID_OUTRO, timePorId } from '../dados/times';
import { prefs } from '../estado';
import { montarConquistasDoPerfil, torcidaNoPerfil, type TorcidaNoPerfil } from '../jogo/conquistasPerfil';
import { galeriaEmPreTemporada, montarEstante, type Trofeu } from '../jogo/galeria';
import type { LinhaMedalha } from '../jogo/lancesTextos';
import { minhasMedalhas } from '../servidor/api';
import { servidorDaGaleria } from '../servidor/galeria';
import { aoTocarNoEstado } from './blocos';
import { htmlConquistasCarregando, htmlConquistasErro, htmlConquistasProntas } from './conquistasPerfilHtml';
import { medalhasDaPessoa } from './medalhasDaPessoa';
import { qualidade } from './qualidade';

/** O que o bloco lê: as medalhas da pessoa e, da Galeria, as temporadas (pré ou não) e os troféus do time. */
export interface FonteDasConquistas {
  minhasMedalhas(): Promise<LinhaMedalha[]>;
  temporadas(): Promise<{ mes: string; pre_temporada: boolean }[]>;
  trofeusDoTime(timeId: string): Promise<Trofeu[]>;
}

// Em desenvolvimento, ?homeFalsa troca o servidor por um de mentira (src/dev/homeFalsa.ts, &conquistas=).
const FALSA = import.meta.env.DEV && new URLSearchParams(location.search).has('homeFalsa');

async function fonte(): Promise<FonteDasConquistas> {
  if (FALSA) return import('../dev/homeFalsa');
  const g = await servidorDaGaleria();
  return { minhasMedalhas, temporadas: () => g.temporadas(), trofeusDoTime: (id) => g.trofeusDoTime(id) };
}

const semMovimento = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

/** Pinta o bloco em `el` (o corpo da placa, com o esqueleto já posto pelo Perfil). Sem rede: erro com "Tentar de novo". */
export function carregarConquistasPerfil(el: HTMLElement, saiu: () => boolean): void {
  const timeId = prefs.get().time;
  const time = timePorId(timeId);
  // "Outro time": a Galeria não tem estante própria dessa torcida, então a metade dela não aparece.
  const oficial = time && time.id !== ID_OUTRO ? time : null;

  async function ler(): Promise<void> {
    try {
      const api = await fonte();
      const torcida: Promise<TorcidaNoPerfil | null> = oficial
        ? api.temporadas().then(async (t) => torcidaNoPerfil(galeriaEmPreTemporada(t) ? null : montarEstante(await api.trofeusDoTime(oficial.id)), oficial))
        : Promise.resolve(null);
      const [linhas, daTorcida] = await Promise.all([api.minhasMedalhas(), torcida]);
      if (saiu()) return;
      const dados = montarConquistasDoPerfil(medalhasDaPessoa(linhas), daTorcida);
      el.innerHTML = htmlConquistasProntas(dados, {
        cores: oficial?.cores ?? [],
        brilho: !semMovimento() && qualidade().nivel !== 'leve',
      });
      el.removeAttribute('aria-busy');
    } catch {
      if (saiu()) return;
      // O erro fica na altura do esqueleto: nada embaixo sobe e desce.
      el.style.minHeight = `${el.offsetHeight}px`;
      el.innerHTML = htmlConquistasErro();
      el.removeAttribute('aria-busy');
      aoTocarNoEstado(el, () => {
        el.innerHTML = htmlConquistasCarregando(!!oficial);
        el.setAttribute('aria-busy', 'true');
        void ler();
      });
    }
  }
  void ler();
}

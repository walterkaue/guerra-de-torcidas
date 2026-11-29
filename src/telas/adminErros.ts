// "Erros" no painel #admin (backlog F01): os erros do navegador dos últimos 7 dias, já agrupados pela função
// `erros_recentes` (só administrador). Sem pilha, sem pessoa: só mensagem, tela, versão, motivo e qualidade.

import type { SupabaseClient } from '@supabase/supabase-js';
import { esc } from '../app';
import { ERROS_LIGADO } from '../servidor/erros';
import { estado, numero } from './blocos';

const ERROS: Record<string, string> = { sem_permissao: 'Esta conta não é de administrador.' };

export interface GrupoDeErro {
  mensagem: string;
  tela: string;
  versao: string;
  motivo: string;
  qualidades: string[];
  vezes: number;
  primeira: string;
  ultima: string;
}

export const NOTA_DESLIGADO = 'O registro está desligado até os Termos citarem os erros (ERROS_LIGADO em src/servidor/erros.ts).';
export const TEXTO_VAZIO = 'Nenhum erro nos últimos 7 dias.';

export const textoDeVezes = (n: number) => `${n} ${n === 1 ? 'vez' : 'vezes'}`;

/** "tela · versão · motivo · qualidades", sem as partes vazias. */
export function textoDaLinha(g: Pick<GrupoDeErro, 'tela' | 'versao' | 'motivo' | 'qualidades'>): string {
  return [g.tela, g.versao, g.motivo, g.qualidades.join('/')].filter(Boolean).join(' · ');
}

const quando = (iso: string): string => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime())
    ? '?'
    : d.toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
};

export const textoDasDatas = (g: Pick<GrupoDeErro, 'primeira' | 'ultima'>): string =>
  `primeira ${quando(g.primeira)} · última ${quando(g.ultima)}`;

function grupoHtml(g: GrupoDeErro): string {
  return `<article class="admin-erro">
    <p class="admin-erro-msg">${esc(g.mensagem)}</p>
    <p class="nota">${esc(textoDaLinha(g))}</p>
    <p class="nota"><strong>${esc(textoDeVezes(g.vezes))}</strong> · ${esc(textoDasDatas(g))}</p>
  </article>`;
}

/** Desenha a lista em `el`. */
export function montarErros(el: HTMLElement, sb: SupabaseClient): () => void {
  let saiu = false;
  const aviso = ERROS_LIGADO ? '' : `<p class="nota">${esc(NOTA_DESLIGADO)}</p>`;

  async function carregar(): Promise<void> {
    el.innerHTML = aviso + estado('carregando', 'Carregando…');
    const { data, error } = await sb.rpc('erros_recentes');
    if (saiu) return;
    if (error) {
      el.innerHTML = `${aviso}<p class="admin-alerta">${esc(`Não deu pra ler os erros: ${ERROS[error.message] ?? error.message}`)}</p>`;
      return;
    }
    const linhas = (data ?? []) as GrupoDeErro[];
    if (!linhas.length) {
      el.innerHTML = aviso + estado('vazio', TEXTO_VAZIO);
      return;
    }
    const total = linhas.reduce((t, l) => t + Number(l.vezes), 0);
    el.innerHTML = `${aviso}<div class="numeros dois">${numero(String(total), total === 1 ? 'vez' : 'vezes', 'destaque')}${numero(String(linhas.length), linhas.length === 1 ? 'erro diferente' : 'erros diferentes')}</div>
      <div class="admin-revisao">${linhas.map(grupoHtml).join('')}</div>`;
  }

  void carregar();
  return () => {
    saiu = true;
  };
}

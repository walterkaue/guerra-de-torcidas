// Jogos especiais no #admin: parte pura (corpo da chamada, horário de Brasília, texto dos erros). A tela mora em admin.ts.
// Contrato da função jogos-especiais: supabase/functions/jogos-especiais/index.ts.

import { anoDaRodada, numeroDaRodada, ordinalRodada, primeiraRodada } from '../jogo/crava';

export type LadoEspecial = { id: string } | { fora: string };

export interface FormEspecial {
  competicao: string;
  fase: string;
  /** Id de um time do jogo, ou FORA para "Time de fora". */
  mandante: string;
  mandanteFora: string;
  visitante: string;
  visitanteFora: string;
  /** AAAA-MM-DD e HH:MM, em horário de Brasília. */
  dia: string;
  hora: string;
}

export const FORA = '__fora';
export const MAX_TITULO = 40;
export const MAX_NOME = 30;

export const DICA_ESPECIAL =
  'Vale o placar dos 90 minutos. Prorrogação e pênaltis não contam. Adiado: mude o horário. Não disputado: anule.';

const MOTIVOS: Record<string, string> = {
  sem_titulo: 'Falta a competição.',
  titulo_longo: `Competição e fase aceitam até ${MAX_TITULO} caracteres.`,
  nome_longo: `O nome do time de fora aceita até ${MAX_NOME} caracteres.`,
  lado_invalido: 'Escolha o time ou o nome do time de fora.',
  sem_time_do_jogo: 'Pelo menos um dos times tem de ser um time do jogo.',
  sem_time_dos_20: 'Pelo menos um dos times tem de ser um time do jogo.',
  brasileirao_so_com_times_do_jogo: 'Jogo do Brasileirão só com dois times do jogo.',
  brasileirao_so_com_os_20: 'Jogo do Brasileirão só com dois times do jogo.',
  mesmo_time: 'Mandante e visitante não podem ser o mesmo time.',
  time_invalido: 'Time inválido: escolha na lista.',
  fora_e_time_do_jogo: 'Esse é um time do jogo: escolha na lista.',
  fora_e_dos_20: 'Esse é um time do jogo: escolha na lista.',
  texto_proibido: 'Texto com palavra proibida ou nome de patrocinador. Troque o texto.',
  texto_invalido: 'Texto inválido: use só letras, números e pontuação simples.',
  inicio_no_passado: 'O horário tem de ser no futuro.',
  inicio_longe: 'O horário passa de 400 dias à frente: confira o ano.',
  ja_existe: 'Esse jogo já está cadastrado (mesmos times e horário perto).',
  sem_jogo: 'Esse jogo não existe mais. Recarregue a página.',
  inicio_invalido: 'Dia ou hora inválidos.',
  especial_nao_encontrado: 'Esse jogo não existe mais. Recarregue a página.',
  jogo_fechado: 'Esse jogo já foi confirmado: corrija o placar.',
  ja_comecou: 'Depois do início, só dá para mudar o horário (jogo adiado).',
  tem_palpite: 'Já tem palpite nesse jogo: anule em vez de apagar. Com palpite, os times não mudam.',
  nao_admin: 'Esta conta não é de administrador.',
};

/** Frase curta em português para o motivo que a função devolve; o que não conhece sai como veio. */
export function textoDoErro(motivo: string | null | undefined): string {
  if (!motivo) return 'Não deu certo. Tente de novo.';
  return MOTIVOS[motivo] ?? `Não deu certo (${motivo}).`;
}

/** ISO com o fuso de Brasília (-03:00), a partir do dia e da hora digitados. */
export function inicioDeBrasilia(dia: string, hora: string): string {
  return `${dia}T${hora}:00-03:00`;
}

/** Separa um instante ISO em dia (AAAA-MM-DD) e hora (HH:MM) de Brasília, para preencher o formulário. */
export function diaEHoraDeBrasilia(inicio: string): { dia: string; hora: string } {
  const d = new Date(Date.parse(inicio) - 3 * 3600_000).toISOString();
  return { dia: d.slice(0, 10), hora: d.slice(11, 16) };
}

export function tituloEspecial(j: { competicao: string | null; fase: string | null }): string {
  const c = j.competicao ?? '';
  return j.fase ? `${c} · ${j.fase}` : c;
}

function lado(escolha: string, fora: string): LadoEspecial {
  return escolha === FORA ? { fora: fora.trim() } : { id: escolha };
}

/** Confere o que dá para conferir no aparelho; o banco confere de novo. Devolve a frase do erro, ou null. */
export function validarForm(f: FormEspecial): string | null {
  if (!f.competicao.trim()) return MOTIVOS.sem_titulo;
  if (f.competicao.trim().length > MAX_TITULO || f.fase.trim().length > MAX_TITULO) return MOTIVOS.titulo_longo;
  if (!f.mandante || !f.visitante) return MOTIVOS.lado_invalido;
  if (f.mandante === FORA && !f.mandanteFora.trim()) return 'Falta o nome do mandante.';
  if (f.visitante === FORA && !f.visitanteFora.trim()) return 'Falta o nome do visitante.';
  if (f.mandante === FORA && f.visitante === FORA) return MOTIVOS.sem_time_do_jogo;
  if (f.mandante !== FORA && f.mandante === f.visitante) return MOTIVOS.mesmo_time;
  if ((f.mandante === FORA && f.mandanteFora.trim().length > MAX_NOME) || (f.visitante === FORA && f.visitanteFora.trim().length > MAX_NOME)) {
    return MOTIVOS.nome_longo;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.dia) || !/^\d{2}:\d{2}$/.test(f.hora)) return MOTIVOS.inicio_invalido;
  return null;
}

/** Corpo da chamada criar/editar para a função jogos-especiais. */
export function corpoEspecial(acao: 'criar' | 'editar', f: FormEspecial, jogoId?: string): Record<string, unknown> {
  return {
    acao,
    ...(jogoId ? { jogoId } : {}),
    competicao: f.competicao.trim(),
    fase: f.fase.trim(),
    mandante: lado(f.mandante, f.mandanteFora),
    visitante: lado(f.visitante, f.visitanteFora),
    inicio: inicioDeBrasilia(f.dia, f.hora),
  };
}

/** Formulário preenchido a partir de um jogo já cadastrado (Editar). */
export function formDoJogo(j: {
  competicao: string | null;
  fase: string | null;
  mandante_id: string | null;
  visitante_id: string | null;
  mandante_fora: string | null;
  visitante_fora: string | null;
  inicio: string;
}): FormEspecial {
  return {
    competicao: j.competicao ?? '',
    fase: j.fase ?? '',
    mandante: j.mandante_id ?? FORA,
    mandanteFora: j.mandante_fora ?? '',
    visitante: j.visitante_id ?? FORA,
    visitanteFora: j.visitante_fora ?? '',
    ...diaEHoraDeBrasilia(j.inicio),
  };
}

// ---------------------------------------------------------------------------------------------------------------------
// Limpeza do #admin (docs/jogos/crava.md, "No #admin"): sincronização calma fora de temporada, bloco "Esperando o
// placar", rodada toda fechada numa linha e o selo do especial. Puro: a tela (admin.ts) só desenha.

/** O mínimo de um jogo que estas regras leem (o `Jogo` do servidor serve). */
export interface JogoDoAdmin {
  id: string;
  rodada: number;
  inicio: string;
  confirmado_em: string | null;
  anulado: boolean;
  competicao?: string | null;
}

const HORA = 3600_000;
/** O especial fica "Rolando" até 3 horas depois do início; depois, "Esperando o placar". */
const ROLANDO_MS = 3 * HORA;
/**
 * Rodadas do Brasileirão de antes desta (as 32ª a 37ª de 2026) não entram em "Esperando o placar": mexer nelas devolve
 * os pontos da rodada inteira (regra de operação "Palpite depois do zerar", docs/proximos-passos.md).
 */
export const RODADA_MINIMA_DO_ADMIN = 38;

export const TEXTO_SINC_CALMA = (ano: number): string =>
  `A API ainda não tem a temporada ${ano}. É o esperado até janeiro; os jogos especiais não dependem dela.`;

const especial = (j: { competicao?: string | null }) => j.competicao != null;

/**
 * A última sincronização falhou só porque a API ainda não tem a temporada da configuração ("API 2027 respondeu 404",
 * sem outra falha nem "Time sem par"), a 1ª rodada desse ano não começou e ainda não é 20/01 (dali em diante vale o
 * aviso da 1ª rodada). Aí a tela fica calma, sem alerta; qualquer outra falha segue como falha.
 */
export function sincronizacaoCalma(
  ultima: { ok: boolean; mensagem: string | null },
  ano: number | null,
  jogos: readonly JogoDoAdmin[],
  agora: Date,
): boolean {
  if (ultima.ok || ano === null || ultima.mensagem !== `API ${ano} respondeu 404`) return false;
  if (agora.getTime() >= Date.UTC(ano, 0, 20, 3)) return false;
  const primeira = numeroDaRodada(ano, primeiraRodada(ano));
  return !jogos.some((j) => !especial(j) && j.rodada === primeira && Date.parse(j.inicio) <= agora.getTime());
}

/** Jogos que já começaram e não foram confirmados nem anulados (especiais e de rodada), do mais antigo ao mais novo. */
export function esperandoPlacar<J extends JogoDoAdmin>(jogos: readonly J[], agora: Date): J[] {
  return jogos
    .filter(
      (j) =>
        !j.confirmado_em &&
        !j.anulado &&
        Date.parse(j.inicio) <= agora.getTime() &&
        (especial(j) || j.rodada >= RODADA_MINIMA_DO_ADMIN),
    )
    .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio));
}

export interface ResumoDaRodada {
  total: number;
  confirmados: number;
  anulados: number;
  /** Todos confirmados ou anulados: a rodada vira uma linha só. */
  fechada: boolean;
}

export function resumoDaRodada(jogos: readonly JogoDoAdmin[]): ResumoDaRodada {
  const anulados = jogos.filter((j) => j.anulado).length;
  const confirmados = jogos.filter((j) => !j.anulado && j.confirmado_em).length;
  return { total: jogos.length, confirmados, anulados, fechada: jogos.length > 0 && confirmados + anulados === jogos.length };
}

/** "38ª rodada de 2026: 10 de 10 confirmados" (com anulado: "… e 1 anulado"). */
export function linhaDaRodadaFechada(rodada: number, r: ResumoDaRodada): string {
  const anulados = r.anulados ? ` e ${r.anulados} ${r.anulados === 1 ? 'anulado' : 'anulados'}` : '';
  return `${ordinalRodada(rodada)} rodada de ${anoDaRodada(rodada) ?? ''}: ${r.confirmados} de ${r.total} confirmados${anulados}`;
}

/** Selo de um jogo sem placar confirmado nem anulação. */
export function seloEmAberto(j: JogoDoAdmin, agora: Date): 'Aberto' | 'Rolando' | 'Esperando o placar' | 'Não confirmado' {
  if (!especial(j)) return 'Não confirmado';
  const desde = agora.getTime() - Date.parse(j.inicio);
  if (desde < 0) return 'Aberto';
  return desde < ROLANDO_MS ? 'Rolando' : 'Esperando o placar';
}

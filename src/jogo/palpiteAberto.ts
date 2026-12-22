// Convite ao Palpite na tela de resultado (docs/jogos/crava.md): o jogo do time da pessoa que ainda aceita palpite e
// que ela não palpitou. Usa só o que a Home já leu nesta visita (guardarDoPalpite); sem isso, não há convite, e o
// resultado nunca chama o servidor por causa dele. Só informa: sem prazo, contagem nem "fecha em". Puro, sem DOM.

import { adiado, faseDoJogo, horaDoJogo, ladoDoJogo, rodadaEmFoco, type JogoBasico } from './cravaTela';

export interface JogoDoConvite extends JogoBasico {
  mandante_id: string | null;
  visitante_id: string | null;
  mandante_fora?: string | null;
  visitante_fora?: string | null;
}

let lido: { jogos: readonly JogoDoConvite[]; feitos: ReadonlySet<string> | null } | null = null;

/** A Home guarda os jogos e os ids já palpitados (null: não deu para saber). */
export function guardarDoPalpite(jogos: readonly JogoDoConvite[], feitos: ReadonlySet<string> | null): void {
  lido = { jogos, feitos };
}

/** Palpitou ou mudou de conta: o que a Home leu não vale mais. */
export function esquecerDoPalpite(): void {
  lido = null;
}

/** O próximo jogo do time, aberto e sem palpite, na rodada que a aba Palpites abre (o botão cai nele). */
export function jogoParaPalpitar(
  jogos: readonly JogoDoConvite[],
  feitos: ReadonlySet<string>,
  timeId: string,
  agora: Date,
): JogoDoConvite | null {
  const foco = rodadaEmFoco(jogos, agora);
  return (
    jogos
      .filter((j) => j.rodada === foco && (j.mandante_id === timeId || j.visitante_id === timeId))
      .filter((j) => faseDoJogo(j, agora) === 'aberto' && !adiado(j) && !feitos.has(j.id))
      .sort((a, b) => Date.parse(a.inicio) - Date.parse(b.inicio))[0] ?? null
  );
}

export interface ConvitePalpite {
  /** "Cruzeiro x Atlético-MG" */
  jogo: string;
  /** "Dom 17/01, 17h. Qual é o seu palpite?" */
  linha: string;
}

export function convitePalpite(timeId: string, agora: Date, nomeDoTime: (id: string) => string): ConvitePalpite | null {
  if (!lido?.feitos) return null;
  const j = jogoParaPalpitar(lido.jogos, lido.feitos, timeId, agora);
  if (!j) return null;
  const quando = horaDoJogo(j.inicio).replace(' · ', ', ');
  return {
    jogo: `${ladoDoJogo(j, 'm', nomeDoTime).nome} x ${ladoDoJogo(j, 'v', nomeDoTime).nome}`,
    linha: `${quando.charAt(0).toUpperCase()}${quando.slice(1)}. Qual é o seu palpite?`,
  };
}

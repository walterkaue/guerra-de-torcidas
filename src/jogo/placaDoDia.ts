// Quem abre o link do Time do Dia (?dia) e é novo passa pela escolha do time e pela idade antes do jogo: a mesma placa
// curta do link de lance (jogo/placaDoLance.ts) diz, nas duas telas, o que vem depois (docs/jogos/conhecimento.md, "Link
// do Time do Dia"). Texto fixo, sem falar da idade. Puro.

import type { Rota } from '../app';
import { TENTATIVAS } from './timeDoDia';

export const TITULO_DO_DIA = 'Time do Dia';

/** A linha da placa nesta rota, ou undefined se ela não leva ao Time do Dia. */
export function linhaDoDia(rota: Rota): string | undefined {
  const comeco = `Um clube secreto, ${TENTATIVAS} chutes.`;
  if (rota.tela === 'times' && rota.depois === 'timeDoDia') return `${comeco} Seus pontos vão pra torcida que você escolher.`;
  if (rota.tela === 'triagem' && rota.depois.tela === 'timeDoDia') return `${comeco} Já vai começar.`;
  return undefined;
}

// Sincroniza o Brasileirão (competição BSA da API v4 do football-data.org): o ano de `config_crava.ano_brasileirao`
// (rodadas 32 a 38 em 2026; 1 a 38 de 2027 em diante) e cada ano anterior que ainda tenha jogo adiado pendente.
// Chamada pelo agendamento do banco (pg_cron, a cada 30 min em dia de jogo e às 6h no resto) e pelo
// botão "Sincronizar agora" do #admin. Fica aberta (o agendador não tem sessão), mas recusa nova
// chamada com menos de 2 minutos da anterior, para ninguém gastar a cota de 10 chamadas por minuto.
// Uma sincronização = 1 chamada à API por ano buscado (a temporada inteira de uma vez), no máximo 3.
// Falha de um ano não derruba os outros. O número da rodada leva o ano (ver numeroDaRodada, em crava.ts).
// Nunca mexe no placar confirmado: só no horário, no status e no placar que veio da API.
// Da mesma resposta sai a tabela `resultados_temporada` (jogos já terminados, qualquer rodada).

import { admin, lerCorpo, servir } from '../_shared/comum.ts';
import { numeroDaRodada } from '../_shared/jogo/crava.ts';
import {
  anoDaConfig,
  anosParaBuscar,
  fechoDaSincronizacao,
  lerPartidas,
  lerResultados,
  type JogoSincronizado,
  type PartidaApi,
  type ResultadoTemporada,
} from '../_shared/jogo/footballData.ts';

const API = 'https://api.football-data.org/v4/competitions/BSA/matches';
const INTERVALO_MIN_MS = 2 * 60_000;

servir(async (req) => {
  const sb = admin();
  const corpo = await lerCorpo(req);
  const origem = corpo.origem === 'admin' ? 'admin' : 'agenda';

  const { data: ultima, error: eU } = await sb
    .from('sincronizacoes')
    .select('quando')
    .order('quando', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (eU) throw eU;
  if (ultima && Date.now() - Date.parse(ultima.quando) < INTERVALO_MIN_MS) {
    return { ok: false, motivo: 'cedo', ultima: ultima.quando };
  }

  // Registra a tentativa antes de chamar a API (é ela que segura o intervalo mínimo).
  const { data: registro, error: eR } = await sb.from('sincronizacoes').insert({ origem }).select('id').single();
  if (eR) throw eR;
  const fechar = async (campos: Record<string, unknown>) => {
    const { error } = await sb.from('sincronizacoes').update(campos).eq('id', registro.id);
    if (error) console.error(error);
  };

  const token = Deno.env.get('FOOTBALL_DATA_TOKEN');
  if (!token) {
    await fechar({ mensagem: 'Falta o segredo FOOTBALL_DATA_TOKEN nas funções.' });
    return { ok: false, motivo: 'sem_token' };
  }

  // Ano da configuração (sem a linha ou com valor inválido: 2026) e anos anteriores com jogo pendente.
  const { data: cfg, error: eC } = await sb.from('config_crava').select('valor').eq('chave', 'ano_brasileirao').maybeSingle();
  if (eC) throw eC;
  const anoConfig = anoDaConfig(cfg?.valor);
  // Só os de antes do ano da configuração (o número da rodada segue a ordem do tempo; o especial não tem api_id).
  const { data: pendentes, error: eP } = await sb
    .from('jogos')
    .select('rodada')
    .not('api_id', 'is', null)
    .is('confirmado_em', null)
    .eq('anulado', false)
    .not('status_api', 'in', '(FINISHED,AWARDED)')
    .lt('rodada', numeroDaRodada(anoConfig, 1));
  if (eP) throw eP;
  const anos = anosParaBuscar(anoConfig, pendentes ?? []);

  const falhas: string[] = [];
  const todosSemPar = new Set<string>();
  let totalJogos = 0;
  let totalResultados = 0;
  let respondeu = 0;

  for (const ano of anos) {
    const resposta = await fetch(`${API}?season=${ano}`, { headers: { 'X-Auth-Token': token } });
    if (!resposta.ok) {
      falhas.push(`API ${ano} respondeu ${resposta.status}`);
      continue;
    }
    respondeu++;
    const { matches } = (await resposta.json()) as { matches?: PartidaApi[] };
    const { jogos, semPar } = lerPartidas(matches ?? [], ano);
    semPar.forEach((n) => todosSemPar.add(n));

    if (jogos.length) {
      // As linhas de `rodadas` primeiro (ano e rodada_do_ano são calculados pelo banco).
      const numeros = [...new Set(jogos.map((j: JogoSincronizado) => j.rodada))].map((numero) => ({ numero }));
      const { error: eRod } = await sb.from('rodadas').upsert(numeros, { onConflict: 'numero', ignoreDuplicates: true });
      if (eRod) {
        await fechar({ mensagem: `Falha ao gravar rodadas de ${ano}: ${eRod.message}`, sem_par: [...todosSemPar] });
        throw eRod;
      }
      const agora = new Date().toISOString();
      const { error } = await sb
        .from('jogos')
        .upsert(jogos.map((j) => ({ ...j, atualizado_em: agora })), { onConflict: 'api_id' });
      if (error) {
        await fechar({ mensagem: `Falha ao gravar ${ano}: ${error.message}`, sem_par: [...todosSemPar] });
        throw error;
      }
      totalJogos += jogos.length;
    }

    // Resultados da temporada inteira (tabela e indicadores da aba Palpites), da mesma chamada.
    const resultados: ResultadoTemporada[] = lerResultados(matches ?? [], ano);
    if (resultados.length) {
      const agora = new Date().toISOString();
      const { error } = await sb
        .from('resultados_temporada')
        .upsert(resultados.map((r) => ({ ...r, atualizado_em: agora })), { onConflict: 'api_id' });
      if (error) {
        await fechar({ mensagem: `Falha ao gravar resultados de ${ano}: ${error.message}`, sem_par: [...todosSemPar] });
        throw error;
      }
      totalResultados += resultados.length;
    }
  }

  if (totalJogos) {
    const { error: eT } = await sb.rpc('atualizar_travas');
    if (eT) throw eT;
  }

  const semPar = [...todosSemPar].sort();
  const { ok, mensagem } = fechoDaSincronizacao(respondeu, falhas, semPar);
  await fechar({ ok, jogos: totalJogos, sem_par: semPar, mensagem });
  if (!ok) return { ok: false, motivo: 'api', mensagem: falhas.join('; ') };
  return { ok: true, jogos: totalJogos, resultados: totalResultados, semPar };
});

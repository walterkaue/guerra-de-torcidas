# Próximos passos

> **A lista única de pendências é o painel do projeto** (Kauê, Chat, Code e Gemini, cada passo com dono, prazo e critério de pronto). O Code não grava nele: quem confere o PR marca o passo como feito, com a evidência. Este arquivo guarda só as **regras de operação que valem sempre**.
> Regras do jogo: `docs/jogo.md` e `docs/jogos/`. Ideias sem decisão: `docs/backlog.md`. Histórico: `docs/decisoes.md` e os PRs. Onde a `main` está: o `git log`.
> **Como manter:** pendência nova não entra aqui; vai ao painel pelo Chat. Regra de operação que deixou de valer sai no mesmo PR que a mudou. Teto de ~15 KB (um teste confere).

## Regras de operação

- **Funções dos Lances:** não volte `lances`, `nova-partida`, `lance-penalti` e `fechar-partida` para versões de antes de 08/11/2026: já há partidas com a faixa gravada e a regra nova.
- **Palpite depois do zerar (02/12/2026):** no `#admin`, só mexa em jogo de rodada a partir da 38ª de 2026. Confirmar, corrigir ou anular jogo das rodadas 32 a 37 devolve os pontos da rodada inteira para a semana que já vale (backlog D15, até a trava existir). O bloco "Esperando o placar" já deixa essas rodadas de fora.
- **Virada para 2028:** trocar `ano_brasileirao` para 2028 em `config_crava` (Table Editor do Supabase). A lista de times de 2028 se decide no fim de 2027.
- **Supabase Pro** quando qualquer cota do Free passar de 75% (A01): banco 375 de 500 MB, saída 3,75 de 5 GB por mês, arquivos 750 MB, 37.500 usuários ativos por mês, 375 mil chamadas de função por mês. O Chat olha o tamanho do banco na leitura semanal; o resto aparece no painel de uso do Supabase. O Free não guarda cópia automática (a cópia semanal está em `docs/jogos/contas.md`) e pausa depois de 1 semana sem uso; um agendamento evita.
- **Robôs do Gemini:** ficam os 5 crons, sem cobrança (07/11/2026). Ajuste de cron só se os erros 429 crescerem.

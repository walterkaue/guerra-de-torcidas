-- Palpite da Rodada: o ano do Brasileirão (PALPITE-2027; decisão do Kauê em 01/12/2026; docs/jogos/crava.md,
-- "O ano do Brasileirão"). A rodada 32 de 2027 não pode cair na rodada 32 de 2026.
--
-- O desenho: a chave rodadas.numero não muda de nome nem de tipo, e passa a levar o ano de 2027 em diante.
--   2026: 32 a 38, como nasceram.      2027: 2701 a 2738.      2028: 2801 a 2838 (ano - 2000, vezes 100, mais a rodada).
--   Jogos especiais: de 1001 a 2700 (a sequência deles ganha esse teto; as duas faixas nunca se encontram).
-- jogos.rodada, certezas.rodada e crava_pontos.rodada apontam para essa chave, então cada linha já sabe o seu ano,
-- sem coluna repetida que pudesse discordar. O que é separado por rodada (a trava contra pontos em dobro de
-- aplicar_pontos_crava, o teto de 300, a certeza, a Carreira, a junção de contas, crava_rodada) fica separado por
-- ano sem mudar. A ordem dos números é a do tempo: 38 (2026) < especiais < 2701 (2027) < 2801 (2028).
--
-- Muda só onde o número era lido como "rodada de 1 a 38":
--   1. rodadas: a faixa aceita os anos novos; colunas calculadas `ano` e `rodada_do_ano` (ninguém grava nelas);
--   2. resultados_temporada: coluna `ano` (as linhas de hoje são de 2026);
--   3. config_crava: `ano_brasileirao` (o ano que a sincronização busca; troca-se o valor, não o código) e o modo
--      ensaio passa a ser 9999 (99 ficaria abaixo das rodadas de 2027);
--   4. pontos_semana: o especial soma sempre que não for modo ensaio (antes: quando valendo_desde_rodada era até 38);
--   5. Palpiteiro do Brasileirão por ano: crava_totais, ranking_crava e minha_posicao_crava ganham p_ano; no
--      Brasileirão, quem tem 0 ponto não tem posição (decisão de 01/12/2026).
-- Só acrescenta: nenhuma coluna ou tabela é apagada ou renomeada. As três funções do item 5 são recriadas com um
-- parâmetro a mais (com valor padrão: quem chama só com p_rodada continua funcionando).
-- Nenhuma permissão nova de escrita para anon ou authenticated.

-- ---------------------------------------------------------------------------
-- 1. Rodadas: a faixa de cada ano e as colunas calculadas
-- ---------------------------------------------------------------------------
alter table public.rodadas drop constraint rodadas_numero_check;
alter table public.rodadas add constraint rodadas_numero_check check (
  (not especial and (numero between 1 and 38
                     or (numero between 2701 and 9938 and numero % 100 between 1 and 38)))
  or (especial and numero between 1001 and 2700));

alter sequence public.rodadas_especiais maxvalue 2700;

alter table public.rodadas
  -- Ano do Brasileirão. Vazio no jogo especial.
  add column ano smallint generated always as (
    (case when especial then null when numero <= 38 then 2026 else 2000 + numero / 100 end)::smallint) stored,
  -- A rodada dentro do campeonato (1 a 38). Vazia no jogo especial.
  add column rodada_do_ano smallint generated always as (
    (case when especial then null when numero <= 38 then numero else numero % 100 end)::smallint) stored;

-- ---------------------------------------------------------------------------
-- 2. Resultados da temporada (tabela do campeonato e indicadores): cada linha com o seu ano
-- ---------------------------------------------------------------------------
alter table public.resultados_temporada
  add column ano smallint not null default 2026 check (ano between 2026 and 2099);
create index resultados_temporada_ano on public.resultados_temporada (ano, inicio);

-- ---------------------------------------------------------------------------
-- 3. Configuração
-- ---------------------------------------------------------------------------
insert into public.config_crava (chave, valor, descricao) values
  ('ano_brasileirao', 2027,
   'Ano do Brasileirão que a sincronização busca na API (rodadas 1 a 38; em 2026, 32 a 38). Na virada, troque para o ano novo. Ano anterior com jogo adiado ainda sem placar continua sendo buscado sozinho.');

-- Qualquer valor acima de 38 era modo ensaio; agora o modo ensaio é 9999.
update public.config_crava set valor = 9999 where chave = 'valendo_desde_rodada' and valor > 38;
update public.config_crava
set descricao = 'Só rodadas do Brasileirão com número (chave) a partir deste somam no ranking da semana. O número leva o ano: 32 = 32ª de 2026; 2701 = 1ª de 2027. Jogo especial soma sempre, menos no modo ensaio. Modo ensaio (nada soma): 9999.'
where chave = 'valendo_desde_rodada';

-- ---------------------------------------------------------------------------
-- 4. Ranking da semana. Igual ao de 20261111000000_jogos_especiais.sql, menos a linha do especial: ele soma
--    sempre que não for modo ensaio. Com valendo_desde_rodada em 32, somam a 32ª a 38ª de 2026, os especiais e
--    todas as rodadas de 2027 em diante (2701 é maior que 32).
-- ---------------------------------------------------------------------------
create or replace function public.pontos_semana(p_semana date)
returns table (torcedor_id uuid, time_id text, minigame text, pontos integer, quando timestamptz, de_partida boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.torcedor_id, p.time_id, p.minigame, p.pontos, p.fechada_em, true
  from public.partidas p
  where p.semana = p_semana and p.conta_no_teto and not p.sob_suspeita
  union all
  -- Time do Dia: uma por dia, conta na semana do dia (o dia já respeita a tolerância de 00h05).
  select d.torcedor_id, d.time_id, 'dia', d.pontos::integer, d.fechada_em, true
  from public.dia_partidas d
  where d.dia between p_semana and p_semana + 6
    and d.fechada_em is not null and not d.amistoso and not d.sob_suspeita
  union all
  select c.torcedor_id, c.time_id, 'crava', c.pontos, c.criado_em, false
  from public.crava_pontos c
  join public.rodadas r on r.numero = c.rodada
  cross join (
    select coalesce((select k.valor from public.config_crava k where k.chave = 'valendo_desde_rodada'), 9999) as desde
  ) v
  where c.semana = p_semana
    and v.desde < 9999
    and (r.especial or r.numero >= v.desde);
$$;

-- ---------------------------------------------------------------------------
-- 5. Palpiteiro do Brasileirão por ano
-- ---------------------------------------------------------------------------
drop function public.minha_posicao_crava(smallint);
drop function public.ranking_crava(smallint);
drop function public.crava_totais(smallint);

-- Total de cada pessoa (por time) numa rodada, ou no Brasileirão de um ano (p_rodada nulo), sem os especiais.
-- Com p_rodada, p_ano não é lido (o número da rodada já leva o ano). Sem os dois: o ano mais recente com jogo
-- do Brasileirão confirmado. Conta quem palpitou em jogo já confirmado, mesmo sem ponto.
create function public.crava_totais(p_rodada smallint, p_ano smallint default null)
returns table (torcedor_id uuid, time_id text, total integer, ultima timestamptz)
language sql
stable
security definer
set search_path = ''
as $$
  with qual as (
    select coalesce(
      p_ano,
      (select max(r.ano) from public.jogos j join public.rodadas r on r.numero = j.rodada
       where not r.especial and j.confirmado_em is not null),
      2026)::smallint as ano
  ),
  base as (
    select pa.torcedor_id, coalesce(pa.time_id, 'outro') as time_id
    from public.palpites pa
    join public.jogos j on j.id = pa.jogo_id
    join public.rodadas r on r.numero = j.rodada
    cross join qual q
    where (case when p_rodada is null then not r.especial and r.ano = q.ano else j.rodada = p_rodada end)
      and j.confirmado_em is not null and not j.anulado
    group by 1, 2
  ),
  pts as (
    select c.torcedor_id, c.time_id, sum(c.pontos) as total, max(c.criado_em) as ultima
    from public.crava_pontos c
    join public.rodadas r on r.numero = c.rodada
    cross join qual q
    where case when p_rodada is null then not r.especial and r.ano = q.ano else c.rodada = p_rodada end
    group by 1, 2
  )
  select b.torcedor_id, b.time_id, greatest(coalesce(p.total, 0), 0)::integer, p.ultima
  from base b
  left join pts p on p.torcedor_id = b.torcedor_id and p.time_id = b.time_id;
$$;

-- Ranking das torcidas no palpite: média dos 30 melhores palpiteiros, vagas vazias a 80% da média geral.
-- Igual ao de 20261019200000_crava.sql, com o ano.
create function public.ranking_crava(p_rodada smallint default null, p_ano smallint default null)
returns table (time_id text, palpiteiros integer, media30 numeric, posicao integer)
language sql
stable
security definer
set search_path = ''
as $$
  with tot as (
    select t.* from public.crava_totais(p_rodada, p_ano) t
    join public.times tm on tm.id = t.time_id and tm.oficial
  ),
  geral as (select coalesce(avg(total), 0) as media from tot),
  ord as (
    select tot.*, row_number() over (partition by tot.time_id order by tot.total desc, tot.ultima asc nulls last) as n
    from tot
  ),
  por_time as (
    select tm.id as time_id,
           count(o.torcedor_id)::integer as palpiteiros,
           coalesce(sum(o.total) filter (where o.n <= 30), 0) as soma30,
           count(o.torcedor_id) filter (where o.n <= 30) as n30,
           max(o.ultima) as chegou_em
    from public.times tm
    left join ord o on o.time_id = tm.id
    where tm.oficial
    group by tm.id
  ),
  calc as (
    select pt.time_id, pt.palpiteiros, pt.chegou_em,
           round(case when pt.palpiteiros = 0 then 0
                      else (pt.soma30 + (30 - pt.n30) * 0.8 * g.media) / 30 end, 2) as media30
    from por_time pt cross join geral g
  )
  select c.time_id, c.palpiteiros, c.media30,
         (row_number() over (order by c.media30 desc, c.chegou_em asc nulls last, c.time_id))::integer
  from calc c;
$$;

-- Posição da própria pessoa ("37º de 412"), sem mostrar ninguém. No Brasileirão (p_rodada nulo), só entra na
-- conta quem tem ponto: quem tem 0 não ganha posição (nada de "1º" empatado com 0). Na rodada, como sempre.
create function public.minha_posicao_crava(p_rodada smallint default null, p_ano smallint default null)
returns table (posicao integer, total integer, pontos integer)
language sql
stable
security definer
set search_path = ''
as $$
  with pessoas as (
    select t.torcedor_id, sum(t.total)::integer as pontos
    from public.crava_totais(p_rodada, p_ano) t
    group by t.torcedor_id
  ),
  ord as (
    select p.*, (rank() over (order by p.pontos desc))::integer as posicao, (count(*) over ())::integer as total
    from pessoas p
    where p_rodada is not null or p.pontos > 0
  )
  select o.posicao, o.total, o.pontos from ord o where o.torcedor_id = auth.uid();
$$;

-- ---------------------------------------------------------------------------
-- Permissões explícitas (as mesmas das três funções que saíram)
-- ---------------------------------------------------------------------------
revoke execute on function public.crava_totais(smallint, smallint), public.ranking_crava(smallint, smallint),
  public.minha_posicao_crava(smallint, smallint)
  from public, anon, authenticated;
grant execute on function public.ranking_crava(smallint, smallint) to anon, authenticated;
grant execute on function public.minha_posicao_crava(smallint, smallint) to authenticated;
grant execute on function public.crava_totais(smallint, smallint) to service_role;
-- pontos_semana fica como estava (create or replace mantém as permissões).

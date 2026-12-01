-- Times de 2027 (TIMES-2027; decisão de 01/12/2026, rota A, "quem entra não sai"; docs/jogo.md, seção 4, e
-- docs/jogos/rankings.md, "A temporada"): Novorizontino, Juventude, Vila Nova e Fortaleza viram times do jogo, ao
-- lado dos 20. Escolhíveis, no ranking da semana, nas 52 semanas e no Palpite assim que esta migração for publicada;
-- fora das divisões até 31/01/2027 e na Série B das torcidas a partir de 01/02/2027 (a B fica com 14).
--
-- O desenho: times.oficial continua dizendo "time do jogo" (ranking, Palpite, especiais, Seja sócio, tudo igual) e
-- uma coluna nova, times.entra_nas_divisoes, diz a partir de que mês o time entra nas divisões. Vazia = desde sempre
-- (os 20). Só duas funções leem a coluna:
--   - abrir_serie_unica: a série única (o teste de novembro e a estreia que o zerar abre) leva só os times que já
--     entraram no mês dela. Zerando até 06/12, a estreia é dezembro; de 07/12 em diante, janeiro. Nas duas, 20 times.
--   - fechar_temporada: ao abrir o mês seguinte, time do jogo que não estava em série nenhuma e já pode entrar entra na
--     Série B. Em 01/02/2027 (com a estreia em dezembro ou em janeiro) a A fica com 10 e a B com 14.
-- E uma correção que os 4 tornariam visível: na Galeria, time fora das séries não disputa o campeão da semana (sem
-- isso, em janeiro os 4 formariam uma "série única" só deles, com troféu). Vale também nas semanas sem temporada (entre
-- o zerar e a estreia): só disputa quem já pode entrar nas divisões, para a regra não depender do dia do zerar.
--
-- Os pontos não mudam: a tabela de 20 posições ('unica') já dá 0 do 19º em diante, então as posições 21 a 24 das 52
-- semanas valem 0; na Série B, do 11º em diante vale 0, como já era.
--
-- Por fim, a trava dos jogos do Palpite e a conferência dos especiais passam a dizer "time do jogo" em vez de "um dos
-- 20" nos motivos que o #admin traduz: sem_time_dos_20 → sem_time_do_jogo, fora_e_dos_20 → fora_e_time_do_jogo,
-- brasileirao_so_com_os_20 → brasileirao_so_com_times_do_jogo. A regra é a mesma.
--
-- Só acrescenta: nenhuma coluna ou tabela é apagada ou renomeada. Pode rodar de novo sem estragar.

-- ---------------------------------------------------------------------------
-- 1. Os 4 times
-- ---------------------------------------------------------------------------
alter table public.times add column if not exists entra_nas_divisoes date
  check (entra_nas_divisoes is null or extract(day from entra_nas_divisoes) = 1);

comment on column public.times.entra_nas_divisoes is
  'Primeiro mês em que o time entra nas divisões das torcidas (série única ou Série B). Vazio = desde sempre.';

insert into public.times (id, oficial, entra_nas_divisoes) values
  ('novorizontino', true, '2027-02-01'), ('juventude', true, '2027-02-01'),
  ('vila-nova', true, '2027-02-01'), ('fortaleza', true, '2027-02-01')
on conflict (id) do nothing;

-- A semana aberta já tem ranking gravado só com os 20: anotada na fila, a rotina do minuto (ou o fechamento da
-- semana, que consome a fila) refaz a conta com os 24. Sem isso, uma semana publicada no meio e sem ninguém jogando
-- depois fecharia copiando o ranking de 20. Semana travada não muda (recalcular_ranking não grava nela).
insert into public.ranking_fila (semana)
select distinct r.semana from public.ranking_semana r where not public.semana_travada(r.semana);

-- ---------------------------------------------------------------------------
-- 2. Série única: só quem já entrou no mês dela
-- ---------------------------------------------------------------------------
-- Igual à de 20261101000000_temporada.sql, com o filtro de entra_nas_divisoes.
create or replace function public.abrir_serie_unica(p_mes date, p_pre_temporada boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.temporada (mes, pre_temporada) values (p_mes, p_pre_temporada);
  insert into public.temporada_serie (mes, time_id, serie)
  select p_mes, t.id, 'unica' from public.times t
  where t.oficial and (t.entra_nas_divisoes is null or t.entra_nas_divisoes <= p_mes);
end;
$$;

-- ---------------------------------------------------------------------------
-- 3. Fechamento do mês: quem chega entra na Série B
-- ---------------------------------------------------------------------------
-- Igual à de 20261101000000_temporada.sql; muda só o fim (o mês seguinte recebe também quem chega).
create or replace function public.fechar_temporada(p_mes date, p_agora timestamptz default now())
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_proximo date := (p_mes + interval '1 month')::date;
  v_ultima date := public.semana_de(v_proximo - 1);
  v_semana date;
  v_pre_temporada boolean;
begin
  select t.pre_temporada into v_pre_temporada
  from public.temporada t
  where t.mes = p_mes and t.fechada_em is null
  for update;

  if not found then
    return;
  end if;

  for v_semana in
    select s::date
    from generate_series(public.semana_de(p_mes + 6)::timestamp, v_ultima::timestamp, interval '7 days') s
  loop
    perform public.fechar_semana(v_semana, p_agora);
    if not public.semana_travada(v_semana) then
      return;
    end if;
  end loop;

  update public.temporada_serie s set
    posicao_final = c.posicao,
    destino = case
      when s.serie = 'unica' and c.posicao <= 10 then 'a'
      when s.serie = 'a' and c.posicao <= 8 then 'a'
      when s.serie = 'b' and c.posicao <= 2 then 'a'
      else 'b'
    end
  from public.classificacao_temporada c
  where s.mes = p_mes and c.mes = p_mes and c.time_id = s.time_id;

  update public.temporada t set
    fechada_em = p_agora,
    campeao_estreia_id = (
      select s.time_id from public.temporada_serie s
      where s.mes = p_mes and s.serie = 'unica' and s.posicao_final = 1 and not t.pre_temporada
    )
  where t.mes = p_mes;

  insert into public.temporada (mes, pre_temporada) values (v_proximo, v_pre_temporada);
  insert into public.temporada_serie (mes, time_id, serie)
  select v_proximo, s.time_id, s.destino from public.temporada_serie s where s.mes = p_mes;
  -- Time do jogo que ainda não estava em série nenhuma e já pode entrar começa na Série B.
  insert into public.temporada_serie (mes, time_id, serie)
  select v_proximo, t.id, 'b' from public.times t
  where t.oficial
    and (t.entra_nas_divisoes is null or t.entra_nas_divisoes <= v_proximo)
    and not exists (select 1 from public.temporada_serie s where s.mes = p_mes and s.time_id = t.id);
end;
$$;

-- ---------------------------------------------------------------------------
-- 4. Galeria: campeão da semana só entre quem está na série do mês
-- ---------------------------------------------------------------------------
-- Igual à de 20261106000000_galeria_52_semanas.sql, com uma mudança em "semanas": o time sem série no mês (os 4 de 2027
-- até janeiro) fica fora do campeão da semana. Mês sem temporada (as semanas entre o zerar e a estreia) segue numa
-- série única, só com quem já pode entrar nas divisões naquele mês. A Maior torcida (soma geral) não muda.
create or replace function public.galeria_trofeus(p_time_id text default null)
returns table (trofeu text, prateleira text, time_id text, semana date, mes date, serie text)
language sql
stable
security definer
set search_path = ''
as $$
  with semanas as (
    select f.semana, f.time_id, f.ativos, f.soma, f.posicao_campeao, f.posicao_soma,
      coalesce(s.serie, 'unica') as serie,
      (s.time_id is null and (m.mes is not null
        or coalesce(t.entra_nas_divisoes > date_trunc('month', f.semana::timestamp)::date, false))) as fora_da_serie
    from public.fechamento_semana f
    join public.times t on t.id = f.time_id
    left join public.temporada_serie s
      on s.mes = date_trunc('month', f.semana::timestamp)::date and s.time_id = f.time_id
    left join public.temporada m on m.mes = date_trunc('month', f.semana::timestamp)::date
    where f.confirmada_em is not null and not public.semana_pre_temporada(f.semana)
  ),
  na_serie as (
    select o.*, row_number() over (partition by o.semana, o.serie order by o.posicao_campeao) as n
    from semanas o
    where not o.fora_da_serie
  ),
  trofeus as (
    select 'campeao_semana' as trofeu, 'trofeus' as prateleira, o.time_id, o.semana, null::date as mes, o.serie
    from na_serie o
    where o.n = 1 and o.ativos > 0
    union all
    select 'maior_torcida', 'vitrine', o.time_id, o.semana, null, null
    from semanas o
    where o.posicao_soma = 1 and o.soma > 0
    union all
    select v.trofeu, 'trofeus', s.time_id, null, s.mes, s.serie
    from public.temporada_serie s
    join public.temporada t on t.mes = s.mes and t.fechada_em is not null and not t.pre_temporada
    cross join lateral (values
      ('campeao_temporada', s.serie = 'a' and s.posicao_final = 1),
      ('campeao_serie_b', s.serie = 'b' and s.posicao_final = 1),
      ('acesso', s.serie = 'b' and s.destino = 'a'),
      ('rebaixamento', s.serie = 'a' and s.destino = 'b')
    ) v (trofeu, ganhou)
    where v.ganhou
    union all
    select 'campeao_estreia', 'trofeus', t.campeao_estreia_id, null, t.mes, 'unica'
    from public.temporada t
    where t.campeao_estreia_id is not null and t.fechada_em is not null and not t.pre_temporada
  )
  select x.trofeu, x.prateleira, x.time_id, x.semana, x.mes, x.serie
  from trofeus x
  where p_time_id is null or x.time_id = p_time_id
  order by coalesce(x.semana, x.mes) desc, x.prateleira, x.trofeu, x.serie, x.time_id;
$$;

-- ---------------------------------------------------------------------------
-- 5. Palpite: "time do jogo" nos motivos da trava e dos especiais
-- ---------------------------------------------------------------------------
-- Igual à de 20261129200000_texto_livre_especial.sql; muda só o nome do último motivo.
create or replace function public.jogo_conferir_formato()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_especial boolean;
  v_texto_mudou boolean := true;
begin
  if tg_op = 'UPDATE' then
    v_texto_mudou := (new.competicao, new.fase, new.mandante_fora, new.visitante_fora)
      is distinct from (old.competicao, old.fase, old.mandante_fora, old.visitante_fora);
  end if;
  select r.especial into v_especial from public.rodadas r where r.numero = new.rodada;
  if v_especial then
    if new.competicao is null then raise exception 'especial_sem_titulo'; end if;
    if new.api_id is not null then raise exception 'especial_com_api'; end if;
    if exists (select 1 from public.jogos j where j.rodada = new.rodada and j.id <> new.id) then
      raise exception 'especial_um_jogo';
    end if;
    if (new.mandante_id is not null and not exists (select 1 from public.times t where t.id = new.mandante_id and t.oficial))
       or (new.visitante_id is not null and not exists (select 1 from public.times t where t.id = new.visitante_id and t.oficial)) then
      raise exception 'time_invalido';
    end if;
    if v_texto_mudou then
      if not (public.texto_livre_valido(new.competicao) and public.texto_livre_valido(new.fase)
              and public.texto_livre_valido(new.mandante_fora) and public.texto_livre_valido(new.visitante_fora)) then
        raise exception 'texto_invalido';
      end if;
      if not (public.texto_sem_aposta(new.competicao) and public.texto_sem_aposta(new.fase)
              and public.texto_sem_aposta(new.mandante_fora) and public.texto_sem_aposta(new.visitante_fora)) then
        raise exception 'texto_proibido';
      end if;
    end if;
  elsif new.competicao is not null or new.mandante_id is null or new.visitante_id is null then
    raise exception 'brasileirao_so_com_times_do_jogo';
  end if;
  return new;
end;
$$;

-- Igual à de 20261111000000_jogos_especiais.sql; mudam só os nomes de dois motivos.
create or replace function public.especial_conferir(
  p_competicao text, p_fase text,
  p_mandante_id text, p_mandante_fora text, p_visitante_id text, p_visitante_fora text
)
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if p_competicao is null then raise exception 'sem_titulo'; end if;
  if char_length(p_competicao) > 40 or coalesce(char_length(p_fase), 0) > 40 then raise exception 'titulo_longo'; end if;
  if coalesce(char_length(p_mandante_fora), 0) > 30 or coalesce(char_length(p_visitante_fora), 0) > 30 then
    raise exception 'nome_longo';
  end if;
  if (p_mandante_id is null) = (p_mandante_fora is null) or (p_visitante_id is null) = (p_visitante_fora is null) then
    raise exception 'lado_invalido';
  end if;
  if p_mandante_id is null and p_visitante_id is null then raise exception 'sem_time_do_jogo'; end if;
  if p_mandante_id = p_visitante_id then raise exception 'mesmo_time'; end if;
  if (p_mandante_id is not null and not exists (select 1 from public.times t where t.id = p_mandante_id and t.oficial))
     or (p_visitante_id is not null and not exists (select 1 from public.times t where t.id = p_visitante_id and t.oficial)) then
    raise exception 'time_invalido';
  end if;
  -- O time de fora não pode ser um time do jogo escrito à mão (sairia sem as cores dele): "Vila Nova" vira "vila-nova".
  if exists (select 1 from public.times t
             where t.oficial and t.id in (
               regexp_replace(translate(lower(coalesce(p_mandante_fora, '')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '\s+', '-', 'g'),
               regexp_replace(translate(lower(coalesce(p_visitante_fora, '')), 'áàâãäéèêëíìîïóòôõöúùûüç', 'aaaaaeeeeiiiiooooouuuuc'), '\s+', '-', 'g'))) then
    raise exception 'fora_e_time_do_jogo';
  end if;
  if not (public.texto_sem_aposta(p_competicao) and public.texto_sem_aposta(p_fase)
          and public.texto_sem_aposta(p_mandante_fora) and public.texto_sem_aposta(p_visitante_fora)) then
    raise exception 'texto_proibido';
  end if;
end;
$$;

-- ---------------------------------------------------------------------------
-- 6. Prova de Boleiro: o sorteio da escada só entre clubes com pergunta ativa
-- ---------------------------------------------------------------------------
-- Os 4 de 2027 são times do jogo, mas as perguntas deles chegam em janeiro. A função prova lê esta lista numa chamada
-- só e sorteia os 4 clubes da escada entre eles (docs/jogos/conhecimento.md). Só o servidor chama.
create or replace function public.prova_clubes_com_perguntas()
returns setof text
language sql
stable
security definer
set search_path = ''
as $$
  select distinct p.clube from public.perguntas p
  join public.times t on t.id = p.clube and t.oficial
  where p.status = 'ativa';
$$;

-- ---------------------------------------------------------------------------
-- 7. Permissões explícitas (create or replace mantém as de antes; repetidas aqui para ficar claro)
-- ---------------------------------------------------------------------------
revoke execute on function public.abrir_serie_unica(date, boolean), public.fechar_temporada(date, timestamptz),
  public.jogo_conferir_formato(), public.especial_conferir(text, text, text, text, text, text)
  from public, anon, authenticated;
grant execute on function public.abrir_serie_unica(date, boolean), public.fechar_temporada(date, timestamptz)
  to service_role;
revoke execute on function public.prova_clubes_com_perguntas() from public, anon, authenticated;
grant execute on function public.prova_clubes_com_perguntas() to service_role;
revoke execute on function public.galeria_trofeus(text) from public;
grant execute on function public.galeria_trofeus(text) to anon, authenticated, service_role;

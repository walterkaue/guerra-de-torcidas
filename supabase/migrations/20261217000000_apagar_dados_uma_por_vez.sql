-- Apagar meus dados: uma chamada por vez por conta (docs/jogos/contas.md, "Apagar meus dados").
--
-- Só recria apagar_meus_dados com uma trava no começo. O resto é igual à versão de 20261103400000_codigo_torcedor.sql,
-- e as permissões continuam as mesmas (create or replace não mexe nelas). Nenhuma coluna ou tabela muda.

create or replace function public.apagar_meus_dados()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'sem_login' using errcode = '42501';
  end if;
  -- Uma chamada por vez por conta, com a mesma trava da junção de contas (juntar_torcedores).
  perform pg_advisory_xact_lock(hashtext('juntar_torcedores'), hashtext(v_uid::text));
  -- Já apagada (sessão antiga de antes do apagar): nada a fazer, como antes.
  if not exists (select 1 from auth.users u where u.id = v_uid) then
    return;
  end if;
  if not public.conta_de_torcedor(v_uid) then
    raise exception 'conta_nao_anonima' using errcode = '42501';
  end if;
  if not public.sessao_ativa() then
    raise exception 'sessao_encerrada' using errcode = '42501';
  end if;

  insert into public.pontos_apagados (semana, time_id, total, ultima)
  select s.semana, t.time_id, t.total, t.ultima
  from (
    select p.semana from public.partidas p where p.torcedor_id = v_uid and p.semana is not null
    union
    select public.semana_de(d.dia) from public.dia_partidas d where d.torcedor_id = v_uid
    union
    select c.semana from public.crava_pontos c where c.torcedor_id = v_uid
  ) s
  cross join lateral public.totais_semana(s.semana) t
  join public.times tm on tm.id = t.time_id and tm.oficial
  where t.torcedor_id = v_uid and t.total > 0;

  -- O texto livre pode identificar a pessoa: some junto, em vez de ficar sem o vínculo.
  delete from public.feedbacks where usuario_id = v_uid;

  delete from auth.users where id = v_uid;
end;
$$;

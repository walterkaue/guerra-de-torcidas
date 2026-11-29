-- Registro de erros do navegador (backlog F01; docs/jogos/contas.md, "Registro de erros").
-- Só acrescenta: duas tabelas, quatro funções novas e duas funções do funil refeitas com uma linha a mais cada
-- (funil_limpar e funil_limpar_limite, iguais às de 20261108000000_funil_x1.sql mais a limpeza dos erros). Nenhuma
-- tabela ou coluna é apagada ou renomeada.
--
-- Nenhuma tabela guarda torcedor, apelido, IP, endereço completo ou pilha:
--   erros_contagem  por dia: mensagem (já limpa e cortada em 300 pela função `erro`, src/jogo/erros.ts), tela (o
--                   nome da rota do jogo, sem parâmetros), versão do bundle, qualidade gráfica, código do motivo e tipo;
--                   quantas vezes, primeira e última vez. Mensagens iguais no mesmo dia viram contagem. Some com
--                   mais de 30 dias (cron funil-diario).
--   erros_limite    o limite por minuto: a impressão da sessão (ou do IP, sem sessão), com prefixo próprio, e o
--                   minuto corrente. Os minutos que passaram saem a cada minuto (cron funil-limite).
-- Só a função `erro` (secret key) grava; só o #admin lê, pela erros_recentes.

-- ---------------------------------------------------------------------------
-- 1. Tabelas
-- ---------------------------------------------------------------------------
create table public.erros_contagem (
  dia date not null,
  mensagem text not null check (char_length(mensagem) between 1 and 300),
  tela text not null check (tela ~ '^[a-z][A-Za-z0-9_-]{0,29}$'),
  versao text not null check (versao ~ '^[A-Za-z0-9_-]{1,16}$'),
  qualidade text not null default '' check (qualidade in ('', 'alta', 'media', 'leve')),
  motivo text not null default '' check (motivo ~ '^[a-z0-9_]{0,40}$'),
  tipo text not null check (tipo in ('erro', 'promessa')),
  n integer not null check (n > 0),
  primeira timestamptz not null default now(),
  ultima timestamptz not null default now(),
  -- A linha nasceu de um pedido sem sessão (só o IP limita): essas têm teto próprio no dia.
  criada_sem_sessao boolean not null default false,
  primary key (dia, mensagem, tela, versao, qualidade, motivo, tipo)
);

create table public.erros_limite (
  -- Impressão da sessão ou do IP (32 hexadecimais); '*' é o teto geral e '*s', o de quem chega sem sessão.
  chave text primary key check (chave ~ '^[0-9a-f]{32}$' or chave in ('*', '*s')),
  minuto timestamptz not null,
  n integer not null check (n >= 0)
);
create index erros_limite_minuto on public.erros_limite (minuto);

alter table public.erros_contagem enable row level security;
alter table public.erros_limite enable row level security;
-- O celular não lê nem grava: só a função `erro` (service_role) grava, e o #admin lê pela erros_recentes.
create policy "ninguém pelo cliente" on public.erros_contagem
  as restrictive for all to anon, authenticated using (false) with check (false);
create policy "ninguém pelo cliente" on public.erros_limite
  as restrictive for all to anon, authenticated using (false) with check (false);

revoke all on public.erros_contagem, public.erros_limite from public, anon, authenticated;
grant all on public.erros_contagem, public.erros_limite to service_role;

-- ---------------------------------------------------------------------------
-- 2. Gravação (chamada só pela função `erro`, com a secret key)
-- ---------------------------------------------------------------------------
-- Como funil_reservar: soma 1 ao contador da chave no minuto e diz se ainda cabia no teto. Minuto novo zera.
create or replace function public.erro_reservar(p_chave text, p_minuto timestamptz, p_teto integer)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_total integer;
begin
  insert into public.erros_limite as l (chave, minuto, n) values (p_chave, p_minuto, 1)
  on conflict (chave) do update
    set n = case when excluded.minuto > l.minuto then 1 else l.n + 1 end,
        minuto = greatest(l.minuto, excluded.minuto)
  returning n into v_total;
  return v_total <= p_teto;
end;
$$;

-- Limites: 10 erros por minuto por aparelho (sessão ou, sem sessão, IP), 200 por minuto somando quem chega sem
-- sessão e 600 no geral; no dia, no máximo 2000 linhas novas, das quais 500 vindas sem sessão (passou disso, só as
-- que já existem somam: quem inventa mensagens sem sessão não toma o lugar dos erros de verdade). O que
-- passa é descartado sem erro, como o que está fora do formato (a função já confere; aqui confere de novo).
-- p_erro: { mensagem, tela, versao, qualidade, motivo, tipo }. Devolve se contou.
create or replace function public.erro_registrar(p_chave text, p_erro jsonb, p_sem_sessao boolean default false)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_minuto timestamptz := date_trunc('minute', now());
  v_dia date := public.hoje_brasilia();
  v_mensagem text;
  v_tela text;
  v_versao text;
  v_qualidade text;
  v_motivo text;
  v_tipo text;
begin
  if p_chave is null or p_chave !~ '^[0-9a-f]{32}$' then
    raise exception 'chave_invalida' using errcode = '22023';
  end if;
  if p_erro is null or jsonb_typeof(p_erro) <> 'object' then
    return false;
  end if;

  v_mensagem := left(btrim(coalesce(p_erro ->> 'mensagem', '')), 300);
  v_tela := coalesce(p_erro ->> 'tela', '');
  v_versao := coalesce(p_erro ->> 'versao', '');
  v_qualidade := coalesce(p_erro ->> 'qualidade', '');
  v_motivo := lower(coalesce(p_erro ->> 'motivo', ''));
  v_tipo := coalesce(p_erro ->> 'tipo', '');
  if v_mensagem = '' or v_tela !~ '^[a-z][A-Za-z0-9_-]{0,29}$' or v_versao !~ '^[A-Za-z0-9_-]{1,16}$'
    or v_qualidade not in ('', 'alta', 'media', 'leve') or v_motivo !~ '^[a-z0-9_]{0,40}$'
    or v_tipo not in ('erro', 'promessa') then
    return false;
  end if;

  -- Tetos gerais estourados: nem conta no aparelho.
  if exists (
    select 1 from public.erros_limite l
    where l.minuto = v_minuto and ((l.chave = '*' and l.n >= 600) or (p_sem_sessao and l.chave = '*s' and l.n >= 200))
  ) then
    return false;
  end if;
  -- Por aparelho: conta o pedido mesmo quando passa (quem insiste não ganha nada com isso).
  if not public.erro_reservar(p_chave, v_minuto, 10) then
    return false;
  end if;
  if p_sem_sessao and not public.erro_reservar('*s', v_minuto, 200) then
    return false;
  end if;
  if not public.erro_reservar('*', v_minuto, 600) then
    return false;
  end if;

  update public.erros_contagem c set n = c.n + 1, ultima = now()
  where c.dia = v_dia and c.mensagem = v_mensagem and c.tela = v_tela and c.versao = v_versao
    and c.qualidade = v_qualidade and c.motivo = v_motivo and c.tipo = v_tipo;
  if found then
    return true;
  end if;
  -- Linha nova: só até 2000 no dia (500 sem sessão), para mensagens inventadas não encherem a tabela. A conta não
  -- trava a tabela: sob 600 por minuto, o teto pode passar por poucas linhas, sem consequência.
  if (select count(*) from public.erros_contagem c where c.dia = v_dia) >= 2000
    or (p_sem_sessao and (select count(*) from public.erros_contagem c where c.dia = v_dia and c.criada_sem_sessao) >= 500) then
    return false;
  end if;
  insert into public.erros_contagem as c (dia, mensagem, tela, versao, qualidade, motivo, tipo, n, criada_sem_sessao)
  values (v_dia, v_mensagem, v_tela, v_versao, v_qualidade, v_motivo, v_tipo, 1, p_sem_sessao)
  on conflict (dia, mensagem, tela, versao, qualidade, motivo, tipo) do update set n = c.n + 1, ultima = now();
  return true;
end;
$$;

revoke execute on function public.erro_registrar(text, jsonb, boolean), public.erro_reservar(text, timestamptz, integer)
  from public, anon, authenticated;
grant execute on function public.erro_registrar(text, jsonb, boolean), public.erro_reservar(text, timestamptz, integer)
  to service_role;

-- ---------------------------------------------------------------------------
-- 3. Leitura do #admin: últimos 7 dias (hoje e os 6 anteriores), agrupados
-- ---------------------------------------------------------------------------
create or replace function public.erros_recentes()
returns table (mensagem text, tela text, versao text, motivo text, qualidades text[], vezes integer, primeira timestamptz, ultima timestamptz)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.sou_admin() then
    raise exception 'sem_permissao' using errcode = '42501';
  end if;
  return query
    select c.mensagem, c.tela, c.versao, c.motivo,
      coalesce(array_agg(distinct c.qualidade order by c.qualidade) filter (where c.qualidade <> ''), '{}'::text[]),
      sum(c.n)::integer, min(c.primeira), max(c.ultima)
    from public.erros_contagem c
    where c.dia >= public.hoje_brasilia() - 6
    group by c.mensagem, c.tela, c.versao, c.motivo
    order by max(c.ultima) desc, 1
    limit 200;
end;
$$;

revoke execute on function public.erros_recentes() from public, anon;
grant execute on function public.erros_recentes() to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Limpeza, nas rotinas do funil que já existem
-- ---------------------------------------------------------------------------
-- Igual à de 20261108000000_funil_x1.sql, mais o limite dos erros (cron funil-limite, a cada minuto).
create or replace function public.funil_limpar_limite()
returns void
language sql
security definer
set search_path = ''
as $$
  delete from public.funil_limite
  where chave in (
    select l.chave from public.funil_limite l where l.minuto < date_trunc('minute', now()) for update skip locked
  );
  delete from public.erros_limite
  where chave in (
    select l.chave from public.erros_limite l where l.minuto < date_trunc('minute', now()) for update skip locked
  );
$$;

-- Igual à de 20261108000000_funil_x1.sql, mais os erros com mais de 30 dias (cron funil-diario, 03h15).
create or replace function public.funil_limpar()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.funil_eventos where criado_em < now() - interval '30 days';
  delete from public.erros_contagem where dia < public.hoje_brasilia() - 30;
  perform public.funil_limpar_limite();
end;
$$;

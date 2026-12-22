-- Funil: por onde o link foi e duas redes novas (docs/jogos/contas.md, "Contagem de uso").
-- O `?de=` passa a aceitar, depois das duas letras da rede, uma letra de por onde o link foi (`?de=igb`): o 'chegou'
-- e o 'entrou' levam a rede no tipo e o por onde no meio ('bio', 'comentario', 'descricao', 'pagina', 'grupo',
-- 'stories', 'mensagem'; vazio = o link só disse a rede). Redes novas no tipo: 'portal' (portal de jogos) e
-- 'imprensa' (imprensa e outros sites). Continuam sem jogo e sem desafio, então só existem em funil_contagem
-- (por dia), nunca em funil_eventos (por desafio).
-- Igual ao de 20261129000000_funil_origem.sql, mudando só os dois eventos. As tabelas do funil usam esta função
-- nos checks; quem já está gravado continua válido (a lista só cresce). Nenhuma tabela, coluna ou permissão muda.
-- Para voltar atrás basta voltar o site e a função `funil`: a lista maior no banco não atrapalha quem manda a
-- menor. Só rode de novo o `create or replace function` de 20261129000000_funil_origem.sql se ainda não houver
-- linha de 'chegou' ou 'entrou' com por onde ou com rede nova: com a lista antiga, essas linhas não passariam no
-- check ao restaurar a cópia de segurança.
create or replace function public.funil_evento_valido(p_evento text, p_tipo text, p_meio text, p_jogo text, p_x1 boolean)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(case p_evento
    when 'gerou' then
      p_tipo in ('x1_penaltis', 'x1_lances', 'x1_prova') and p_meio = '' and p_jogo = '' and p_x1
    when 'compartilhou' then
      p_tipo in ('x1_penaltis', 'x1_lances', 'x1_prova', 'medalha', 'lance', 'card', 'resultado')
      and p_meio in ('grupo', 'card', 'stories', 'emoji', 'link')
      and (case when p_tipo = 'resultado' then p_jogo in ('penaltis', 'lances', 'prova', 'time_do_dia') else p_jogo = '' end)
      and p_x1 = (p_tipo in ('x1_penaltis', 'x1_lances', 'x1_prova'))
    when 'abriu' then
      p_tipo in ('x1_penaltis', 'x1_lances', 'x1_prova', 'lance', 'disputa') and p_meio = '' and p_jogo = ''
      and p_x1 = (p_tipo in ('x1_penaltis', 'x1_lances', 'x1_prova'))
    -- Os gols de quem chamou passaram no convite (só os Lances têm o telão).
    when 'viu_gols' then p_tipo = 'x1_lances' and p_meio = '' and p_jogo = '' and p_x1
    when 'aceitou' then p_tipo in ('x1_penaltis', 'x1_lances', 'x1_prova') and p_meio = '' and p_jogo = '' and p_x1
    when 'primeiro_chute' then p_tipo in ('x1_penaltis', 'x1_lances', 'x1_prova') and p_meio = '' and p_jogo = '' and p_x1
    when 'terminou' then p_tipo in ('x1_penaltis', 'x1_lances', 'x1_prova') and p_meio = '' and p_jogo = '' and p_x1
    when 'revanche' then p_tipo in ('x1_penaltis', 'x1_lances', 'x1_prova') and p_meio = '' and p_jogo = '' and p_x1
    -- Desistência: em qualquer etapa, com X1 ou sem; na partida, o jogo diz qual.
    when 'desistiu' then
      p_tipo in ('escolha_time', 'triagem', 'aquecimento', 'partida') and p_meio = ''
      and (case when p_tipo = 'partida' then p_jogo in ('penaltis', 'lances', 'prova', 'time_do_dia') else p_jogo = '' end)
    when 'voltou' then
      p_tipo in ('escolha_time', 'triagem', 'aquecimento', 'partida') and p_meio = ''
      and (case when p_tipo = 'partida' then p_jogo in ('penaltis', 'lances', 'prova', 'time_do_dia') else p_jogo = '' end)
    -- De qual rede chegou (?de=) e, vindo dela, quem escolheu o time: a rede no tipo e, se o link disse, por onde
    -- ele foi no meio (vazio = não informado). Fora do fluxo de desafio.
    when 'chegou' then
      p_tipo in ('tiktok', 'instagram', 'youtube', 'whatsapp', 'facebook', 'portal', 'imprensa')
      and p_meio in ('', 'bio', 'comentario', 'descricao', 'pagina', 'grupo', 'stories', 'mensagem')
      and p_jogo = '' and not p_x1
    when 'entrou' then
      p_tipo in ('tiktok', 'instagram', 'youtube', 'whatsapp', 'facebook', 'portal', 'imprensa')
      and p_meio in ('', 'bio', 'comentario', 'descricao', 'pagina', 'grupo', 'stories', 'mensagem')
      and p_jogo = '' and not p_x1
  end, false) and p_x1 is not null;
$$;

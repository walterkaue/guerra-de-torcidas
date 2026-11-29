-- Texto livre dos jogos especiais do Palpite (revisão de segurança do D07, 29/11/2026; docs/jogos/crava.md,
-- "No #admin"). O filtro de 20261111000000_jogos_especiais.sql deixava passar a palavra proibida escrita de um jeito
-- que a tela mostra igual: acento separado da letra (texto copiado de um Mac), letra latina com outro acento
-- ("cotaçāo"), letra de largura cheia e marcas invisíveis que a lista não tinha. Agora:
--   1. texto_sem_aposta compara como o teste src/palavrasProibidas.test.ts: desmonta a letra, tira os acentos e só
--      então procura a palavra (não depende mais de uma lista de letras acentuadas);
--   2. o texto livre aceita só letras latinas (com acento), números, espaço e pontuação simples. O resto é recusado
--      (texto_invalido): invisível, controle, emoji, outro alfabeto e os sinais de HTML;
--   3. a trava de jogos confere isso também, para quem grava direto na tabela (Table Editor), quando o texto entra
--      ou muda (confirmar e anular o placar de um jogo já cadastrado não esbarram nela);
--   4. o texto é guardado com a letra acentuada inteira (NFC): "São Paulo" com o til solto cai em fora_e_dos_20;
--   5. "bet" dentro de qualquer palavra é recusado (nome de casa de aposta no título ou no time de fora).
-- Só troca funções e cria uma de apoio: nenhuma tabela ou coluna muda, nenhuma permissão nova de escrita.

-- A mesma lista e a mesma conta de src/palavrasProibidas.test.ts. Palavra inteira: "Bragantino" passa, "Red Star" não.
-- Uma exceção, decidida pelo Kauê em 29/11/2026: "bet" é recusado dentro de qualquer palavra, porque é assim que as
-- casas de aposta se chamam e elas patrocinam o nome oficial das competições ("Betano", "Superbet", "bet365").
-- Custo aceito: "Real Betis" tem de ser escrito de outro jeito.
-- Antes de desmontar, as letras latinas que não têm acento para tirar e que o olho lê como outra ("Łucro", "Ođđs",
-- "Cotaçãø", "prêmıo", "ßet") viram a letra que parecem. Vale só para a comparação: o nome é guardado como veio.
create or replace function public.texto_sem_aposta(p text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select not (
    lower(regexp_replace(normalize(translate(coalesce(p, ''), 'øØđĐðÐłŁŀĿŧŦıßħĦ', 'oOdDdDlLlLtTibhH'), NFKD), '[\u0300-\u036F]', '', 'g'))
      ~ '(bet|(^|[^a-z0-9])(aposta|apostas|apostar|odd|odds|cotacao|cotacoes|banca|bolao\s+valendo|green|red|valendo|premio|premios|lucro)($|[^a-z0-9]))'
  );
$$;

-- Só o que um título de competição ou um nome de time precisa: letras latinas (A a Z, com acento: U+00C0 a U+017F,
-- menos os sinais de vezes e de dividir), números, espaço e . , ' ’ ( ) / : º ª ° · – -
-- Nulo vale (campo opcional). Letra com acento solto não passa aqui: quem limpa o texto junta antes (especial_limpar).
create or replace function public.texto_livre_valido(p text)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select coalesce(p, '') !~ '[^ A-Za-z0-9\u00C0-\u00D6\u00D8-\u00F6\u00F8-\u017F.,''\u2019()/:\u00BA\u00AA\u00B0\u00B7\u2013-]';
$$;

-- Junta a letra com o acento (NFC), troca o espaço duro (texto colado da web) por espaço comum, recusa o que não é
-- texto simples, tira os espaços das pontas e os repetidos; vazio vira nulo.
create or replace function public.especial_limpar(p text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  v text := replace(normalize(coalesce(p, ''), NFC), chr(160), ' ');
begin
  if not public.texto_livre_valido(v) then
    raise exception 'texto_invalido';
  end if;
  return nullif(btrim(regexp_replace(v, ' +', ' ', 'g')), '');
end;
$$;

-- Igual à de 20261111000000_jogos_especiais.sql, com duas mudanças no texto: confere também o texto simples
-- (texto_invalido), e confere o texto só quando ele entra ou muda. Confirmar, corrigir e anular o placar não mexem
-- no texto: um jogo cadastrado antes desta migração, com um sinal que a lista nova recusa, segue podendo ser fechado.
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
    raise exception 'brasileirao_so_com_os_20';
  end if;
  return new;
end;
$$;

-- Permissões explícitas: função nova nasce aberta. As outras três ficam como estavam (create or replace mantém).
revoke execute on function public.texto_livre_valido(text) from public, anon, authenticated;

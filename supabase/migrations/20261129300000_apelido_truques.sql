-- Revisão de segurança do sobrenome no apelido (20261110100000_apelido_sobrenome.sql; docs/jogo.md, seção 4,
-- "Apelido"). A regra é a mesma: o apelido não pode ser só o nome de um jogador famoso nem trazer o nome completo de
-- um; sobrenome ou apelido de jogador junto com outro nome passa. Esta migração fecha os truques que ainda passavam:
--   1. "1", "!" e "|" no lugar do "l" ("Pe1é", "Ca11eri", "Gabigo1", "Gabrie1 Barbosa"). O "1" já valia "i". Como "l",
--      só vale seguido de letra ou fechando o nome: sem isso, palavra comum com número de camisa viraria jogador
--      ("Zaga 10" seria "Zagalo", "Pê 13" seria "Pelé"). Essas continuam passando.
--   2. "!" e "|" no lugar do "i" ("Cen!", "Z!co"). Viram o mesmo sinal do "1".
--   3. "Jr" ou "Júnior" colado no nome ("CeniJr", "neymarjunior"). Com espaço já não contava como outro nome.
--   4. Letra solta no meio do nome completo ("Rogério M. Ceni", "Lionel A Messi"). Número e sinal no meio já não
--      passavam. Só a letra solta sai, e "e", "x" e "y" ficam: com "de/da/do", ligam nomes de gente comum ("Thiago da
--      Silva", "Bruno e Henrique", "Roberto y Carlos").
--   5. Nomes completos de quem estava na lista só por uma palavra e ficaram de fora em 10/11.
--
-- O que não muda: as ofensas (famoso null) seguem exatamente a conta de 20261019000000_base.sql; salvar_torcedor, a
-- regra dos 16+, apelidos_filtrados e normalizar_apelido não são tocados; apelido_bloqueado segue com a mesma
-- assinatura, security definer, search_path '' e sem execute para anon e authenticated. Nenhuma coluna ou tabela é
-- apagada ou renomeada, e nenhum apelido gravado é tocado. Tudo o que o filtro barrava continua barrado.
--
-- O que segue passando de propósito está no PR: letra de outro alfabeto, letra trocada por outra letra ("Seni"),
-- número que não é 0 1 3 4 5 7 no lugar de letra ("Ga8igol"), letra ou artigo colado ("oCeni", "Cenix") e palavra que
-- descreve em vez de nomear ("Ceni FC").

-- 5. Nomes completos que faltavam, e o sobrenome com a partícula colada. 'palavra' barra só o apelido inteiro; 'nome'
-- barra em qualquer lugar. São de memória, como os de 10/11: um nome errado só barra aquele par exato.
insert into public.palavras_bloqueadas (palavra) values
  ('dearrascaeta'), ('giorgianarrascaeta'), ('serginhochulapa'), ('gonzalomastriani'), ('victoraristizabal'),
  ('ricardokaka'), ('paulocarpegiani'), ('carlitostevez')
on conflict (palavra) do nothing;

update public.palavras_bloqueadas set famoso = 'palavra' where palavra in (
  'dearrascaeta'
);

update public.palavras_bloqueadas set famoso = 'nome' where palavra in (
  'giorgianarrascaeta', 'serginhochulapa', 'gonzalomastriani', 'victoraristizabal', 'ricardokaka', 'paulocarpegiani',
  'carlitostevez'
);

-- 1. O "l" entra no grupo das letras que um número ou sinal imita (o, i, e, a, s, t). No padrão, o "l" passa a aceitar
-- o sinal I, com um freio que as outras letras não têm:
--   - "l" que fecha a palavra: o sinal vale sempre ("geromel" -> ...[eE]+[OIEAST]*[lI]+[OIEAST]*, pega "Gerome1");
--   - "l" no meio: o sinal só vale seguido de letra de verdade
--     ("pele" -> p+[OIEAST]*[eE]+[OIEAST]*(?:l|I(?=[lI]*[a-z]))+[OIEAST]*[eE]+[OIEAST]*, pega "Pe1é" e não "Pe 13").
-- No esqueleto, o "l" sai, como as outras. As duas colunas seguem calculadas pelo banco: só a conta muda (nada é
-- apagado; o banco refaz as ~330 linhas).
alter table public.palavras_bloqueadas
  alter column padrao set expression as (
    replace(
      regexp_replace(
        replace(replace(replace(replace(replace(replace(
          regexp_replace(regexp_replace(regexp_replace(palavra, '[^a-z]', '', 'g'), '([a-z])\1+', '\1', 'g'),
            '([a-z])', '\1+[OIEAST]*', 'g'),
          'o+', '[oO]+'), 'i+', '[iI]+'), 'e+', '[eE]+'), 'a+', '[aA]+'), 's+', '[sS]+'), 't+', '[tT]+'),
        'l\+\[OIEAST\]\*$', '[lI]+[OIEAST]*'),
      'l+', '(?:l|I(?=[lI]*[a-z]))+')
  ),
  alter column esqueleto set expression as (
    regexp_replace(regexp_replace(regexp_replace(palavra, '[^a-z]', '', 'g'), '[oieastl]', '', 'g'), '([a-z])\1+', '\1', 'g')
  );

comment on column public.palavras_bloqueadas.esqueleto is
  'Letras da palavra sem o, i, e, a, s, t, l e sem repetição (calculado pelo banco); filtro barato antes do padrão.';

-- Ofensa (famoso null): igual a 20261019000000_base.sql, sem mudar uma linha.
--
-- Jogador: como em 20261110100000_apelido_sobrenome.sql, com três acréscimos.
--   - Os sinais: 0 1 3 4 5 7 @ $ e agora ! | viram O I E A S T maiúsculos. Cada um vale pela letra ("C3ni", "Cen!",
--     "Pe1é", em que o I vale "i" ou, com o freio da coluna padrao, "l") ou é enfeite ("Ceni 01", "Ceni!!"); o resto some.
--     O "!" e o "|" também são lidos sumindo, como antes desta migração (CTE sinais).
--   - jogador_sem_enfeite (só para 'palavra'): além de letra solta, artigo, "do/da/dos/das/de" e "Jr/Júnior" separados,
--     sai o "jr" ou "junior" colado no fim ("cenijr", "neymarjunior").
--   - jogador_sem_solta (só para 'nome'): o apelido sem as letras soltas, menos "e", "x" e "y", que ligam dois nomes. O
--     nome completo é procurado nele também ("rogerio m ceni" -> "rogerioceni"; "bruno x henrique" fica como está).
-- O teste barato do esqueleto continua valendo para as três formas (conferido em src/dados/apelidosFamosos.test.ts).
create or replace function public.apelido_bloqueado(p text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with base as (
    select
      public.normalizar_apelido(p) as texto,
      lower(extensions.unaccent(coalesce(p, ''))) as minusculo
  ),
  -- Duas leituras do "!" e do "|": viram I (valem pela letra) ou somem (enfeite, como antes desta migração; "Ce!eni"
  -- é "ceeni"). A segunda só é feita quando o apelido tem um deles, para o resto não pagar a conta duas vezes.
  sinais as (
    select t.troca from base, (values ('OIEASTASII'), ('OIEASTAS')) t(troca)
    where t.troca = 'OIEASTASII' or base.minusculo ~ '[!|]'
  ),
  formas as (
    select
      base.texto,
      regexp_replace(translate(base.minusculo, '013457@$!|', s.troca), '[^a-zOIEAST]', '', 'g') as jogador,
      regexp_replace(
        regexp_replace(translate(
          regexp_replace(base.minusculo,
            '(^|[^a-z0-9@$])(os|as|dos|das|do|da|de|jr|junior|[a-z])(?=[^a-z0-9@$]|$)', '\1', 'g'),
          '013457@$!|', s.troca), '[^a-zOIEAST]', '', 'g'),
        '(jr|junior)[OIEAST]*$', '') as jogador_sem_enfeite,
      regexp_replace(translate(
        regexp_replace(base.minusculo, '(^|[^a-z0-9@$])[a-df-wz](?=[^a-z0-9@$]|$)', '\1', 'g'),
        '013457@$!|', s.troca), '[^a-zOIEAST]', '', 'g') as jogador_sem_solta
    from base, sinais s
  ),
  -- materialized: calcula o apelido uma vez (uma linha por leitura do sinal), e não uma vez por linha da lista.
  n as materialized (
    select formas.*,
      regexp_replace(regexp_replace(formas.jogador, '[oieastlOIEAST]', '', 'g'), '([a-z])\1+', '\1', 'g') as esqueleto,
      regexp_replace(regexp_replace(formas.jogador_sem_enfeite, '[oieastlOIEAST]', '', 'g'), '([a-z])\1+', '\1', 'g')
        as esqueleto_sem_enfeite,
      regexp_replace(regexp_replace(formas.jogador_sem_solta, '[oieastlOIEAST]', '', 'g'), '([a-z])\1+', '\1', 'g')
        as esqueleto_sem_solta
    from formas
  )
  select exists (
    select 1
    from public.palavras_bloqueadas b, n
    where case
      when b.famoso is not null and b.padrao = '' then false
      when b.famoso = 'palavra' then
        case when b.esqueleto = '' or (n.esqueleto <> '' and translate(n.esqueleto, b.esqueleto, '') = '')
          then n.jogador ~ ('^[OIEAST]*(' || b.padrao || ')+$') else false end
        or case when b.esqueleto = ''
            or (n.esqueleto_sem_enfeite <> '' and translate(n.esqueleto_sem_enfeite, b.esqueleto, '') = '')
          then n.jogador_sem_enfeite ~ ('^[OIEAST]*(' || b.padrao || ')+$') else false end
      when b.famoso = 'nome' then
        case when position(b.esqueleto in n.esqueleto) > 0 then n.jogador ~ b.padrao else false end
        or case when position(b.esqueleto in n.esqueleto_sem_solta) > 0 then n.jogador_sem_solta ~ b.padrao else false end
      when char_length(b.palavra) <= 4
        then (' ' || regexp_replace(n.texto, ' +', ' ', 'g') || ' ') like ('% ' || b.palavra || ' %')
      else replace(n.texto, ' ', '') like ('%' || b.palavra || '%')
    end
  );
$$;

revoke execute on function public.apelido_bloqueado(text) from public, anon, authenticated;

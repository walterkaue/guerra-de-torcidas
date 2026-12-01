-- Ídolos dos 4 times que entram no jogo em 2027 (Grêmio Novorizontino, Juventude, Vila Nova e Fortaleza) na lista de
-- jogadores famosos que o apelido não pode ser (docs/jogo.md, seção 4, "Apelido"). Mesma regra e mesmo formato de
-- 20261106100000_apelidos_famosos.sql, 20261110100000_apelido_sobrenome.sql e 20261129300000_apelido_truques.sql:
--   'palavra' = uma palavra só, barra só o apelido inteiro; 'nome' = nome completo, barra em qualquer lugar.
-- Só acrescenta linhas: nenhuma coluna, tabela ou função muda, e pode rodar de novo (on conflict do nothing; os
-- updates só marcam as palavras acrescentadas aqui).
--
-- Critério como nas migrações anteriores: entra o que sozinho identifica um jogador famoso do clube. Nome que também é
-- de gente comum ("Clodoaldo", "Rinaldo", "Dude", "Robson") fica de fora sozinho. Não entra técnico nem dirigente.
-- Quem já estava na lista (Breno Lopes, Chico Kim) não é repetido.
--
-- Fontes, consultadas em 01/12/2026 (só entra nome que está na página):
--   - https://pt.wikipedia.org/wiki/Fortaleza_Esporte_Clube (maiores artilheiros e títulos)
--   - https://pt.wikipedia.org/wiki/Esporte_Clube_Juventude (ídolos e jogadores citados)
--   - https://pt.wikipedia.org/wiki/Vila_Nova_Futebol_Clube (maior artilheiro)
--   - https://pt.wikipedia.org/wiki/Gr%C3%AAmio_Novorizontino (artilheiros e destaques citados)
-- Os clubes são novos e as páginas têm poucos ídolos: a lista é curta de propósito.
insert into public.palavras_bloqueadas (palavra) values
  -- Fortaleza
  ('geraldinosarava'), ('juracymachado'), ('maxwalef'), ('lucero'), ('juanmartinlucero'),
  -- Juventude
  ('laurinhoguerreiro'), ('marcelocarne'), ('gustavobochecha'),
  -- Vila Nova
  ('tuliomaravilha'),
  -- Novorizontino
  ('matheusbianqui'), ('luisoyama')
on conflict (palavra) do nothing;

update public.palavras_bloqueadas set famoso = 'palavra' where palavra in (
  'lucero'
);

update public.palavras_bloqueadas set famoso = 'nome' where palavra in (
  'geraldinosarava', 'juracymachado', 'maxwalef', 'juanmartinlucero', 'laurinhoguerreiro', 'marcelocarne',
  'gustavobochecha', 'tuliomaravilha', 'matheusbianqui', 'luisoyama'
);

# Próximos passos

> **Só a fila viva.** Regras: `docs/jogo.md` e `docs/jogos/`. Ideias sem decisão: `docs/backlog.md`. Histórico: `docs/decisoes.md` e os PRs.
> **Como manter:** ao fechar um item, **tire daqui** no mesmo PR. Se ele mudou uma regra, a regra vai para o doc do módulo e a data para `docs/decisoes.md`; se foi só trabalho, o PR já guarda a história. Este arquivo não passa de ~15 KB (um teste confere).
> Para começar uma tarefa, siga a divisão de trabalho do `CLAUDE.md`.

## Onde estamos (17/11/2026)

**A divulgação começou em 17/11/2026.**

| Área | Estado |
|---|---|
| Código | `main` com o PR #195: DESTRAVAR #188, goleiro com alcance (#189 e #190), variações do ajeitar (#191), espera no embalo (#192), leituras em paralelo (#193) e o telão do convite enquadrando o lance inteiro (#195). Antes: resultado em duas camadas (B02, C02, B05), prazo de 7 dias dos desafios (C10) e funil do desafio (C01). |
| Publicação | Site da `main` `6828130` (PR #172) no ar desde 09/11, 15h (GitHub Pages). 52 migrações, a última `20261109100000_boneco_barra.sql`, e as 15 funções iguais à `main` (`npm run publicar:conferir`, 09/11). |
| Regra em vigor | Lances unificados desde domingo 08/11, 0h: tela única, 10 partidas de Lances por dia, 3 melhores de Lances e 3 da Prova. A semana de 02/11 fecha com as duas regras somadas (aceito: pré-temporada). |
| Tamanho | `index-*.js` de ~47 kB gzip (09/11), limite ~300 KB. No Zé (`npm run simular:entradas`), o link do desafio chega ao convite em 3,2 a 3,4 s com 68 a 83 kB de JS (eram 7,6 s e 285 kB); Home e escolha do time em 2,4 a 2,9 s. |
| Conteúdo | Casa com os 20 clubes e os 808 títulos revisados; 64 disputas históricas de pênaltis; 328 perguntas no ar (meta do lançamento: 800). |
| Uso | Retrato de 04/11: 18 pessoas jogaram. Desde 08/11, 0h: 16 partidas, 0 X1 aceitos. Amostra pequena. O Kauê testa com amigos a partir de 08/11. |

**Cuidado:** não volte as funções `lances`, `nova-partida`, `lance-penalti` e `fechar-partida` para versões de antes de 08/11: já há partidas com a faixa gravada e a regra nova.

## Conferir (com data)

Nada disso tem lembrete automático.

1. **Segunda 09/11 (conferido à tarde, só leitura; nada a corrigir):** a semana de 02/11 travou às 12h e entrou na temporada (torcida sem ninguém jogando com 0 pontos); os Lances unificados batem com a regra (ninguém acima de 10 partidas por dia, teto de 3 + 3, faixa gravada, pênaltis sempre com disputa, sem `penaltis:livre`); `ranking_52_semanas()` bate com as 4 semanas travadas. Falta só o celular: o bloco das divisões na Home (1 de 5 semanas, série única).
   - **Sem prova de uso real:** nenhum X1 foi aceito desde 08/11 (pênaltis, Lances ou Prova), então "X1 criado antes do corte aceito depois" (tem de ser 0) e o X1 entre duas contas seguem por testar no celular.
   - **Cidades:** nenhuma cidade nem estado chegou a 5 pessoas na semana de 02/11; os rankings ficam vazios de propósito.
2. **Segunda 07/12, depois das 12h01:** novembro fechado e dezembro aberto com 10 times em cada série; no celular, a placa de fim de novembro e o card de fim de temporada. Só leitura:
   ```sql
   select mes, serie, count(*) from public.temporada_serie group by 1, 2 order by 1, 2;
   select * from public.classificacao_temporada where mes = '2026-11-01' order by posicao;
   ```
3. **Entressafra do Palpite (D07):**
   - **28/11, depois da final da Libertadores:** cadastrar no `#admin` o jogo do campeão na Copa Intercontinental (09/12), se for um dos 20.
   - **Até 04/12:** o Kauê cadastra no `#admin` a final da Copa do Brasil (domingo 06/12, Grêmio x Palmeiras). Depois da 38ª, no celular: o encerramento na Home e na aba Palpites e o card "Resultado do Brasileirão".
4. **Prova com três erros e fora:** jogar uma partida real errando de propósito (3º erro encerra e leva 75%).
5. **Times e Palpite 2027 no ar desde 07/12** (migrações, funções e os merges do #217 e do #218). No `#admin`, tocar em "Sincronizar agora" e ver: nenhum "Time sem par"; a linha "Somam no ranking da semana os jogos especiais e as rodadas do Brasileirão a partir da 32ª de 2026"; e, quando a API trouxer a tabela, a "1ª rodada de 2027" com os 10 jogos. Enquanto a API não tiver 2027, a sincronização mostra "API 2027 respondeu…": é esperado.
   - **Quarta 20/01/2027:** se a seção da sincronização mostrar "A API ainda não trouxe a 1ª rodada de 2027", avisar o Chat (a 1ª rodada é em 27/01).
   - **No celular, a partir de 20/01:** a 1ª rodada em foco na Home e na aba Palpites; o ‹ › volta até a 32ª de 2026, com o ranking do Brasileirão de 2026.
   - **Na virada para 2028:** trocar `ano_brasileirao` para 2028 em `config_crava` (Table Editor do Supabase).

## No celular (o Kauê, junto com os testes dos amigos)
- **TIMES-2027, depois de publicar:** a escolha do time com 24 times em 360 e 390 de largura (sem rolagem para o lado); escolher um dos 4 novos: a Home sem o bloco das divisões, rival pelo ranking, Casa sem o clube, Prova jogando normal; no `#admin`, um especial com um dos 4. Na 1ª sincronização de 2027, o "Time sem par" do `#admin` vazio (os nomes da football-data.org dos 4 não foram confirmados: a API pede chave). **Segunda 01/02/2027, depois das 12h01:** `select mes, serie, count(*) from public.temporada_serie where mes = '2027-02-01' group by 1, 2;` dá A 10 e B 14.

- **Lances (tela única):** abrir uma ficha e apertar o voltar do Android (fecha a ficha, não sai da tela); jogar uma falta (3 tentativas) e uma disputa de pênaltis ("rumo ao bronze" no resultado); mandar o desafio de pênaltis para outra conta e aceitar (joga a mesma disputa); "Seus 3 melhores de hoje" e o Lance do Dia na Home; "Mandar esse lance" na ficha.
- **Resultado:** "3 gols · +21" nos pênaltis e a barra de baixo opaca; com a fonte do sistema grande, "Termos e privacidade" tocável no fim da Home.
- **Partida:** deitar o celular no meio da defesa dos pênaltis (a partida espera); no computador ou iPad, o campo maior com a mira certa.
- **Goleiro com alcance (a partir de 23/11):** o mergulho para pontos diferentes do gol (não só 6), o "tocou e entrou", o "espalmou" com a bola saindo, a legenda com a colocação ("No canto · +8") e duas cavadinhas seguidas (a 2ª com "O goleiro aprende…").
- **Bola amassando (K05), depois de publicar:** nos Pênaltis, um gol e uma defesa na cobrança e na defesa; nos Lances, um gol e uma defesa: a bola achata na rede e na luva e volta redonda; na trave, redonda. Com "remover animações" ligado no aparelho, não amassa.
- **Boneco em campo:** 60 fps, replay de golaço, o interruptor "Meu boneco em campo", desafio entre duas contas.
- **Acessibilidade (G3):** fonte do sistema no máximo na Tabela, Lances, Palpite da Rodada e Time do Dia (nada sai da tela); TalkBack numa linha da Tabela (posição, time e pontos antes do "abrir a Casa").
- **Tabela ao vivo (K05):** com a Tabela aberta num aparelho, jogar uma partida em outro: em até um minuto, quem trocou de lugar desliza e o número conta; trocar de semana ou de modo troca seco; com "Remover animações" ligado no sistema, a troca também é seca.
- **Cards:** Salvar imagem no Android e no iPhone; o Pôster no Stories e no Quadrado; o card do troféu pela ficha e pela placa da Galeria.
- **Link do desafio no 4G fraco (E01):** num aparelho limpo, abrir um link de cada tipo (pênaltis, Lances e Prova) pelo WhatsApp: o convite aparece antes do placar e dos palpites, e o "abriu" conta no `npm run metricas`.
- **Home nova (HOME2):** em 360×740 com a fonte grande, o "Jogar agora" e o 1º card sem rolar; a barra do time no pé da arquibancada (a posição certa e o toque abrindo a aba certa da Tabela), sem encostar na tarja do time nem no "trocar"; em modo avião, o aviso na barra sem nada pular; um aviso só logo abaixo do "Jogar agora".
- **Primeiro acesso:** num aparelho limpo, a escolha do time como 1ª tela, o "Pular" do aquecimento indo à Home e um link de desafio entrando direto.
- **1ª disputa com um toque (G8), depois de publicar:** num aparelho limpo, terminar o aquecimento: o "Jogar agora" entra direto numa disputa do time, passando pela triagem; voltar à Home sem fechar a partida: o botão diz "Lances do Jogo: o 1º lance do [time]" e abre a mesma. Fechada a partida, volta a ordem de sempre. Com "Outro time": "seu 1º lance, nos pênaltis". Em uma semana, medir de novo os novos que param no aquecimento (eram 3 de 8).
- **Aquecimento:** de ponta a ponta num aparelho limpo; o palpite da estação 5 em Palpites e os +20 XP; não testadas à mão: as dicas de morte súbita, cavadinha pega no meio, altura errada e 3 cobranças sem efeito.
- **Cidade:** escolher pelo convite do resultado e pelo Perfil; tocar duas vezes no lembrete da central de avisos; a aba Cidades.
- **Troféus:** papel picado e vibração ao subir de medalha; a ⭐ continua depois de fechar o site.
- **Conquistas no Perfil (07/12), depois de publicar, no Android e no iPhone:** a Carreira inteira sem rolar e a faixa "Conquistas" na primeira tela; as medalhas batem com Tabela > Conquistas e o "N troféus" com o topo da Galeria; tocar em "Ver medalhas" e "Ver galeria" abre a sub-aba certa; em modo avião, o "Tentar de novo" sem nada pular; com "Remover animações", o ouro sem brilho.

## Só o Kauê faz

- **Redes do jogo (29/11):** a estratégia e o kit de perfil estão com o Chat; a divulgação segue no Free; o Pro só entra pela cota do A01 (75%).
- **Busca e prévia (C13), depois de publicar:**
  - **Google Search Console:** na propriedade `https://torcida.kauewalter.com.br/` (prefixo do URL), tocar em Verificar (a meta já está no site); em Sitemaps, enviar `sitemap.xml`; em Inspeção de URL, pedir a indexação de `/` e de `/sobre/`.
  - **Bing Webmaster Tools:** entrar com a conta Google e escolher "Importar do Google Search Console" (traz o site verificado e o sitemap); senão, adicionar o site e enviar `https://torcida.kauewalter.com.br/sitemap.xml`.
  - **WhatsApp:** mandar para si mesmo `torcida.kauewalter.com.br/?m=2` (o WhatsApp guarda a prévia por endereço; este ele ainda não viu) e ver a prévia Meio-Campo (campo de cima, placa com a marca) e o título novo.
- **Marca Meio-Campo (MARCA-R2), depois de publicar:** no celular, o ícone novo na aba do navegador e, com o jogo instalado, na tela inicial (Android: abrir o jogo instalado, o Chrome troca o ícone em até um dia, às vezes pedindo para aceitar; iPhone: tirar da tela inicial e pôr de novo). Para a foto das contas do jogo nas redes, usar `public/icones/icone-maskable-512.png` (quadrado cheio, a marca cabe no recorte redondo).
- **Registro de erros (F01):** publicar a migração `20261129100000_erros.sql` e a função `erro` antes do merge do PR #208 (o site ligado manda para ela) e conferir com `npm run publicar:conferir -- --local`. Depois, no celular, abrir o `#admin` em 390×844 e ver a placa "Erros" (vazia ou com os primeiros erros dos amigos).
- **Supabase Pro** quando qualquer cota do Free passar de 75% (A01): banco 375 de 500 MB, saída 3,75 de 5 GB por mês, arquivos 750 MB, 37.500 usuários ativos por mês, 375 mil chamadas de função por mês. Quem confere: o Chat olha o tamanho do banco pelo conector na leitura semanal; o resto aparece no painel de uso do Supabase. No Free não há cópia de segurança automática. O Free pausa depois de 1 semana sem uso; hoje um agendamento evita.
- **Apoio ligado só com o Pix (30/11), depois de publicar:** no celular em 390×844, marcar 18+ na triagem, abrir "Apoie o jogo" no rodapé da Home, confirmar "Sou maior de 18 ou responsável" e ver a chave com a linha do nome do Kauê logo abaixo; tocar em Copiar e colar no app do banco para conferir a chave. O apoio mensal entra quando a conta do APOIA.se existir (`linkApoioMensal`); CPF ou CNPJ na chave segue com o contador e o advogado (A02).
- **Robôs do Gemini:** ficam os 5 crons, sem cobrança (decidido em 07/11). Ajuste de cron só se os 429 crescerem: de 06 a 09/11 a auditoria teve 33 erros 429 e 5 erros 503 (a geração, 3 erros 503); as falhas por dia caíram de 28 (06/11) para 1 (09/11).
- **Advogado:** pontos 4 (triagem autodeclarada × art. 9º do ECA Digital) e 5 (DPO × alto risco) dos Termos, a frase do código do torcedor, a da cidade, a do boneco em campo, a da contagem de uso, com a da origem por rede, já no texto desde 29/11, e a do registro de erros, no texto desde 29/11 (2ª) (`docs/termos-x-jogo.md`) e o sobrenome de jogador no apelido (regra de 10/11). O parecer de 02/11 veio sem OAB.
- **Zerar da pré-temporada:** quarta 02/12/2026, antes das 20h (o balanço roda antes). **Depois do zerar, no `#admin` só a 38ª:** confirmar, corrigir ou anular jogo das rodadas 32 a 37 devolve os pontos da rodada inteira para a semana que já vale (backlog D15). Depois, no celular: a Home, o resultado e as telas sem o selo "Pré-temporada", e o card (Telão, Só o placar e Pôster) sem o aviso no rodapé.
- **Perguntas:** importar as 2 de `dados/perguntas/lote-02.csv` e dizer se tema de guerra entra na lista de proibidos (`dados/perguntas/piloto-lote-02.md`).
- **`#admin`:** apagar o apelido já gravado que bate com a lista de jogadores famosos (1 em 06/11). Depois da migração do sobrenome (10/11), a lista do `#admin` só mostra o que ainda é barrado (só o nome do jogador ou o nome completo).
- **Funil do desafio:** decidir as propostas que sobraram de `docs/propostas/funil-do-desafio.md` (o C01 conta o funil e o C06 já encurtou o caminho).
- **Link do desafio com menos toques (C06):** num aparelho limpo, abrir um link de cada tipo pelo WhatsApp: o convite com as duas faixas aparece, um toque no time leva à triagem e ao jogo; conferir também o link vencido, o de quem chamou com "Outro time" e quem já joga.
- **Os gols de quem chamou (C03 + C08), depois de publicar:** no celular, jogar uma partida de Lances com gol e abrir o link `?l=` em outro aparelho: o telão passa os gols, a fita mostra as 3 tentativas e as faixas continuam na tela; aceitar e, no resultado, "Ver os gols". Nos pênaltis, aceitar um desafio e ver "Onde … bateu" no resultado. No `npm run metricas`, "viu os gols" começa a contar.


## Em andamento

- **Estaduais (D08):** a lista semanal dos especiais, nas segundas de 04/01 a 01/03/2027 (Chat), e o Kauê cadastra no `#admin`; os Estaduais vão de 10/01 a 07/03.
- **Conteúdo dos 4 de 2027:** rascunho e auditoria prontos (15/12); o ok do Kauê, a conferência e a importação, na ordem de `dados/auditoria-times-2027.md`.
- **Perguntas até 800:** perguntas nascidas de páginas reais, pelo pipeline do Gemini com revisão (`docs/orquestracao.md`, seção 6).

## Próximo ciclo

A ordem está no `docs/backlog.md`, seção 2: o que falta para divulgar, o link do desafio com menos toques, o replay do gol compartilhável, o card animado e o som novo. Ela será refeita com o que os testes com amigos mostrarem.

## Antes de divulgar

- [x] CAPTCHA ligado
- [x] Limpeza de anônimos no ar
- [x] Ranking de minuto em minuto
- [ ] Plano do Supabase decidido
- [ ] Termos e jogo batendo, com revisão do advogado
- [ ] Prova calibrada (com as partidas de 20 s)
- [x] Funil do desafio medido (backlog C01; conta desde a publicação da função `funil`)
- [ ] Balanço rodado e pré-temporada zerada

# Conteúdo dos 4 times de 2027: escrita e auditoria (15/12/2026)

Tarefa CONTEUDO-4-TIMES. **Conferência em 19/12/2026** (depois do ok do Kauê): 105 das 107 linhas da Casa e as 40 perguntas viraram `revisada`; os 4 saíram de `SEM_CASA_AINDA`. Ficam em `rascunho` o manto do Vila Nova ("lisa" sem fonte) e o sócio do Vila Nova (sem o bloco por enquanto), e os 7 lances (falta a conferência deles). **A Casa dos 4 foi ao ar em 22/12/2026**, com o ok do Kauê e sem o desenho da camisa: os mantos de Novorizontino, Juventude e Fortaleza voltaram a `rascunho` (listras e faixas pedem licença do clube, segundo o advogado). Importar as perguntas pede o link do Supabase.

## Como foi feito

1. **Escrita:** uma sessão por clube, com busca na web e o trecho de cada fonte na `observacao`. Só entrou fato confirmado numa página aberta.
2. **Auditoria:** uma sessão nova por clube, sem o contexto da escrita, abriu cada fonte de novo. Ela conferiu a lista de títulos contra uma lista oficial, procurou resposta dupla nas perguntas, conferiu se o lance cabe na mecânica e passou as linhas vermelhas. As correções já estão nos CSVs, marcadas com "AUDITORIA 15/12/2026" na `observacao`.
3. **Validadores:** `npm test` passa com as linhas novas. O validador da Casa aceita clube de `SEM_CASA_AINDA` só em `rascunho` ou `aposentada`.

| Clube | Casa (linhas) | Perguntas | Lances | Auditoria |
|---|---|---|---|---|
| Novorizontino | clube, estádio, 1 título (Série B 2026), 3 goleadas, 1 manto, sócio; sem recordes | 10 | 1 | 15 OK, 3 corrigidas, 2 tiradas (manto de 2024, lance com desvio), 3 dúvidas |
| Juventude | clube, estádio, 3 títulos, 3 recordes, 3 goleadas, 1 manto, sócio | 10 | 2 | 19 OK, 1 corrigida, 4 dúvidas; recorde de público tirado |
| Vila Nova | clube, estádio, 19 títulos (16 Goianos, 3 Séries C), 1 goleada, 1 manto, sócio; sem recordes | 10 | 2 | 32 OK, 2 corrigidas, 2 tiradas (lance de letra, goleada sobre time desfalcado por COVID-19), 2 dúvidas |
| Fortaleza | clube, estádio, 51 títulos (47 Cearenses, Série B 2018, 3 Copas do Nordeste), 4 recordes, 3 goleadas, 1 manto, sócio | 10 | 2 | 71 OK, 2 corrigidas; recorde de público tirado |

As 40 perguntas seguem a cota do lote 1: 3 fáceis, 3 médias, 2 difíceis e 2 de craque por clube.

## Ok do Kauê (19/12/2026) e como ficou

**Seja sócio** (curadoria do `docs/casa.md`, seção 8: abrir no celular até o rodapé):
- [x] **Novorizontino:** liberado (o Kauê abriu no celular até o rodapé em 19/12: sem aposta). `novorizontino.eusoutorcedor.com.br` (`não_sei`; a página respondeu 403). O nome do programa ficou "Sócio Torcedor", o rótulo do site. Em 2027 o clube passa a se chamar FURIA Novorizontino, e a parceria cuida dos patrocínios: reconferir depois da troca.
- [x] **Juventude:** liberado (aberto pelo Kauê no celular em 19/12: sem aposta). `sociojaconero.com.br` (`não_sei`; desafio do Cloudflare).
- [x] **Vila Nova:** fica sem o bloco por enquanto (rascunho, `não_sei`); reolhar em fevereiro de 2027. `vilanova.acessofacil.digital/home/` (`não_sei`; não abriu daqui). **Risco alto:** um patrocinador máster de aposta até 02/10/2026 e, em 2026, um patrocínio de site de conteúdo adulto. Confirmar também se essa é a URL oficial do programa.
- [x] **Fortaleza:** liberado (logos vistas pelo Kauê no celular em 19/12). `sociofortaleza.com.br` (marcado `não`; texto, links e cerca de 110 parceiros lidos, sem aposta). Falta ver as logos no celular.

**Fontes:**
- [x] **Domínios novos:** os quatro aceitos, só para a Casa. em `DOMINIOS_ACEITOS` (`scripts/clubes/validar.mjs`, só para a Casa), que abriram com 200: `rsssf.org` (goleada de 10 x 0 do Vila Nova), `rsssfbrasil.com` (os 217 gols de Mário Martini, 1º artilheiro do Juventude; é a única fonte com o número), `ohoje.com` (manto do Vila Nova) e `fgf.esp.br` (Federação Goiana: laudo do OBA). Se algum não valer, a linha dele sai. Sem a linha do Martini, a lista de gols do Juventude fica sem a posição 1, e o validador barra.
- [x] **Goal:** segue aceita, pela mesma régua das outras Casas. **Goal com selo "+18 conteúdo comercial"** como fonte que aparece em "ver fontes": a data completa da fundação do Novorizontino (`fonte2`) e os artilheiros do Fortaleza. As outras Casas já usam o domínio.

**Escolhas de conteúdo:**
- [x] **Recorde de público:** devolvido nos dois, com a partida sem o placar. **Tirado na escrita:** do Fortaleza (Castelão, 63.903 no 1 x 1 com o Juventude, quartas da Série C de 2016, jogo da eliminação) e do Juventude (Jaconi, 27.740 no 0 x 1 com o Grêmio, 2002). Os dois foram tirados porque não celebram o clube; os números ficaram na `observacao`. Se o Kauê quiser o recorde mesmo assim, é só devolver os campos.
- [x] **Capacidades:** Jaconi e Castelão ficam; o Jorjão segue vazio (o cadastro da CBF não abriu em 19/12). a do Jorjão está vazia (só Wikipédia e agregadores); no Jaconi ficaram os 18.413 do site do clube (uma lista da Itatiaia diz 23.726); no Castelão, 63.903 pelo Diário do Nordeste. O cadastro da CBF não abriu daqui.
- [x] **Juventude, cores do manto:** aprovado como aproximação, com o verde do `times.ts` (#007a3d). tons e número de listras estimados.
- [x] **Vila Nova:** 1961 conta, 1974 fica fora. **Goiano de 1961** (Supercampeonato) ficou oficial. A FGF conta 16 títulos com ele; a Wikipédia diz que a FGF não o reconhece. E o Goiano de 1974, que uma tabela do Terra dá ao Vila Nova, ficou fora: FGF, CBF e Goal dão 16 até 2025.
- [x] **Fortaleza:** 1992 conta, com a nota; jogos só com o 1º. O Cearense de 1992 foi dividido com Ceará, Icasa e Tiradentes. Ficou oficial, com nota. Na lista de jogos, só Dude (402): o 2º não aparece em fonte nenhuma.
- [x] **Goleadas:** nos 4, o bloco se chama "Goleadas marcantes". nenhum dos 4 clubes tem lista oficial. As que entraram são as maiores achadas com fonte, não "as maiores da história".

## Para o Chat (lances)

**Decidido pelo Chat em 19/12/2026:** "no Jaconi" vira "em casa" no título; "Jorjão", "Almeidão" e "Castelão" ficam; o chute de 24 m vem para 20 m (faixa de craque para difícil). Os 7 seguem em `rascunho` até a conferência deles.

Os 7 propostos estão em `dados/lances/lote-04.csv`. Em todos, a cena (lado, distância, barreira) e o canto são **estimados**, como está na observação. A faixa é a que o robô calculou.
- `juventude-2021-bomba-do-acesso`: chute de 24 m num lance de cara a cara (os revisados vão até 20 m). Aceitar assim, trazer para 20 m ou tirar?
- **Estádio com nome de pessoa no título:** "Jaconi", "Jorjão", "Almeidão" e "Castelão" são nomes populares de estádio, mas vêm de pessoas (Alfredo Jaconi, Jorge Ismael de Biasi, José Américo de Almeida, Plácido Castelo). Manter? A alternativa é "em casa" ou "no estádio", como em "O chute rasteiro do acesso em casa".
- Saíram na auditoria: o gol do título do Novorizontino (desvio na zaga) e o gol de letra do Vila Nova no Goiano de 2025 (bate-rebate depois de cabeceio).

## Fora da lista de competições (não entram, anotado)

Paulista A3 2014 e Campeão do Interior 2021 (Novorizontino); Copa FGF 2012, Copa Governador 1975/76 e Copa Laci Ughini 2011 (Juventude); Copa Goiás, Copa Leonino Caiado e 2ª divisão goiana (Vila Nova); Taça Cidade de Natal 1946, Torneio Norte-Nordeste 1970 e Torneios Início (Fortaleza). Do antigo GE Novorizontino (1973 a 1999), juridicamente outro clube, nada entrou.

## Depois do ok

1. Uma sessão de conferência marca `revisada` (com `verificada_em`) as linhas OK e as resolvidas aqui. Na Casa, tira o clube de `SEM_CASA_AINDA` (`src/dados/casa/semCasa.ts`) no mesmo commit e roda `npm run importar-casa`.
2. Perguntas: `npm run importar-perguntas -- dados/perguntas/lote-03.csv` (o Kauê roda: pede o link do Supabase).
3. Pipeline do Gemini: cadastrar as páginas-semente dos 4 em `staging_gt.fontes_semente` e tirá-los de `SEM_SEMENTE_AINDA` (`scripts/perguntas/reposicao.mjs`). Depois, `npm run compartilhar` e publicar `gerar-conteudo`.
4. Lances: os que o Chat aprovar vão para a conferência (`dados/lances/README.md`) e, revisados, para `npm run catalogo-lances`.

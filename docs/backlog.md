# Backlog — novembro de 2026

> Montado em 08/11/2026, com o jogo no ar depois do corte dos Lances unificados, para os dias de teste com amigos.
> Junta três origens: **K** (pontos do Kauê), **P** (já previsto no `docs/proximos-passos.md`, nos relatórios das jornadas e do simulador e nas propostas) e **C** (análise e propostas do Claude).
> Regras e decisões continuam no `docs/jogo.md`. Este arquivo é a fila de ideias. Um item sai daqui quando vira decisão no `jogo.md` ou trabalho no `proximos-passos.md`.
> Os códigos de antes de 08/11 (M, R, S, D, I, V, T, X, G, do backlog de pesquisa do projeto do Chat) são outra lista; aqui valem só os IDs desta página.

**Como ler:**
- **Prioridade:** **P0** antes de divulgar · **P1** próximo ciclo · **P2** quando der · **P3** ideia guardada.
- **Tamanho:** **P** cabe numa sessão · **M** 2 ou 3 sessões ou passa pelo servidor · **G** vários dias, desenho no Chat e servidor.
- **Quem:** **Chat** (desenho e decisão) · **Claude** (construção) · **Kauê** (painéis, advogado, celular).

---

## 1. Análise crítica (o que vejo hoje)

1. **O jogo cresceu mais rápido que a hierarquia das telas.** O resultado dos pênaltis empilha até 14 blocos: placar, pontos, parcelas, desafio, rumo às medalhas, frase, 3 melhores, selos, peça nova, Carreira, Mandar no grupo, Card/Stories/Emoji/Link e o convite da cidade. A Home soma faixa da pré-temporada, aquecimento, placa do troféu, lembrete da cidade, Termos mudaram, sininho e card das divisões. Cada peça faz sentido sozinha, mas juntas viram texto demais. É o ponto 1 do Kauê e, para mim, **o maior risco de produto hoje**: quem chega por link não entende o que importa.
2. **O desafio é o motor de crescimento e está escondido.** Ele mora dentro do "Mandar no grupo" e do "Link", sem botão próprio. Quem recebe não vê o que o outro fez. E o funil continua sem medida: "enviado" ainda quer dizer "gerado" (proposta de 31/10, item 1, nunca feita). Sem isso, os testes com amigos não respondem se o desafio funciona.
3. **Compartilhar é forte no papel e fraco no movimento.** Card estático, medalha e lance já existem. O que mais emociona no jogo, o gol com replay e o boneco comemorando, não sai do celular. Os pontos 2 e 3 do Kauê atacam exatamente isso.
4. **Muita regra mudou em pouco tempo.** Corte antecipado duas vezes, tabelas novas, faixas recalibradas, 3 melhores. O jogo ensina pela dica na hora do erro, mas não existe um "o que mudou" para quem já jogava. Para a turma dos testes, vale uma nota curta na Home, uma vez.
5. **Não há olho na produção.** Erro de tela só aparece se alguém mandar print com o código do motivo. Não há registro de exceção do navegador nem contagem de eventos (abriu link, compartilhou, desistiu na triagem). Com amigos testando, metade dos problemas vai passar sem ninguém ver.
6. **O iPhone está pouco coberto.** O WebKit do simulador trava no Windows (Lances, Galeria, Casa, Termos), então todo teste de iOS depende do celular de alguém.
7. **A documentação virou gargalo.** O `jogo.md` tem ~1.200 linhas, e a linha "Última atualização" passa de 5 mil caracteres. O `proximos-passos.md` mistura histórico com fila. Cada conversa nova gasta muito para se situar.
8. **Pontos fortes que valem proteger:** anti-trapaça sério (semente por lance, servidor recalcula), regras de ECA e de "zero aposta" levadas a sério, simulador de personas, revisão de segurança antes de publicar. Nenhuma proposta abaixo pode afrouxar isso.

---

## 2. Ordem sugerida para depois dos testes

0. **Agora, durante os testes:** A10; ~~H01a~~ (feito em 10/11). O C01 (com o I03) está no ar desde 09/11.
1. **Semana de 09/11:** A06 (conferências de 09/11, 12h); a central de avisos (B01) e o HOME2 (nova ordem da Home, que levou o B03) já estão feitos.
2. **Semana de 16/11:** ~~C03 + C08~~ (feito em 10/11); E04 (roteiro de iPhone); ~~D07~~ (feito em 10/11); ~~C06~~ (feito em 09/11).
2b. **Semana de 23/11 (gamificação, seção K):** ~~K05~~ (feito em 17/11), K01 e K02 (frases no Chat).
3. **Depois:** K03, K06, K07 e o K04 (desenhado junto do J06); C04 (com a prova de conceito antes), C05, H01b e H02, ~~F01~~ (feito em 29/11) e A08 (e a personalização do Perfil, com o que os amigos disserem); J05 e o desenho do J06 no Chat; J09 etapa 1.
4. **Antes da divulgação pública:** A02 a A05 (o A01 tem gatilho próprio, por cota).

---

## 3. Itens por tema

### A. Antes de divulgar

| ID | Item | Origem | Por quê / o que fazer | Prioridade | Tamanho | Quem |
|---|---|---|---|---|---|---|
| A01 | Plano do Supabase decidido (Pro) | P | Pro quando qualquer cota do plano grátis passar de 75%: banco 375 de 500 MB; tráfego de saída 3,75 de 5 GB por mês; arquivos 750 MB de 1 GB; 37.500 de 50.000 usuários ativos por mês; 375 mil de 500 mil chamadas de função por mês. Até lá fica no Free, também com a divulgação nas redes. No Free não há cópia de segurança automática. Em 29/11 o banco tinha 32 MB. | P0 | P | Kauê |
| A02 | Termos com o advogado (pontos 4 e 5, código do torcedor, cidade, boneco em campo, contagem de uso, sobrenome de jogador no apelido (regra de 10/11)) | P | O parecer veio sem OAB, e a página tem valor legal (ECA Digital). | P0 | M | Kauê |
| A03 | Balanço rodado e pré-temporada zerada (quarta 02/12/2026, antes das 20h; decidido em 01/12) | P | O balanço tem de rodar antes de zerar. A semana de 02/11 já soma as duas regras. | P0 | P | Kauê + Claude |
| A04 | Prova calibrada com as partidas de 20 s | P | A mediana e os 4 erros usam só partidas desde 06/11, 16h47. | P0 | P | Claude + Kauê decide |
| A05 | Funil do desafio medido (ver C01) | P | Feito no C01 e no ar desde 09/11: falta esperar dias de teste com o link indo para gente de fora. | P0 | P | Kauê |
| A06 | Conferências marcadas: bloco 8 (09/11, 12h), fechamento do mês (07/12) | P | Só leitura, sem lembrete automático. | P0 | P | Kauê + Claude |
| A07 | Testes no celular que ficaram para trás (aquecimento, troféus, G3 com TalkBack, boneco em campo, limpeza dos Lances, Prova com três erros) | P | A lista antiga saiu do `proximos-passos.md` em 19/12/2026 (arquivada no painel do projeto pelo Kauê em 16/12; volta se algo dela pesar). Dá para fazer junto com os amigos. | P0 | P | Kauê |
| A08 | Perguntas até 800 (hoje 328) | P | Perguntas nascidas de páginas reais; os 5 crons do Gemini ficam como estão (decidido em 07/11). | P1 | G | Claude + Gemini |
| A09 | Auditor do Gemini com falhas 429 | P/C | Decidido em 07/11: ficam os 5 crons. Espaçar a auditoria se os 429 crescerem (a coluna `codigos` separa 429 de 503). | P3 | P | Claude |
| A10 | **Acompanhamento diário dos testes** | C | O Chat lê, só leitura: partidas, desafios gerados e aceitos, partidas sem valer por motivo, mensagens do "Achei um erro" e erros das funções, e a placa "Erros" do `#admin` (F01). Os amigos usam o "Achei um erro" para relatar. | P0 | P | Chat |

### B. Clareza das telas (ponto 1 do Kauê)

| ID | Item | Origem | Por quê / o que fazer | Prioridade | Tamanho | Quem |
|---|---|---|---|---|---|---|
| B01 | ~~Central de avisos (o sininho vira caixa de entrada)~~ **feito em 09/11/2026** | K | O sininho é a caixa de avisos para todo mundo: Termos, cidade, aquecimento, peça nova, troféu e placa do mês, desafio aberto; o push (18+) vira um bloco no fim. `docs/visual.md`, "Central de avisos". | — | — | — |
| B02 | ~~Resultado em duas camadas~~ **feito em 09/11/2026** | C | Primeira dobra: placar, pontos, um destaque, a prévia da mensagem e "Desafiar a galera". O resto em "Ver detalhes da partida", na mesma tela. `docs/visual.md`, 4.6. | — | — | — |
| B03 | ~~Regra de "um aviso por vez" na Home~~ **feito em 09/11/2026, dentro do HOME2** | C | A vaga do momento, logo abaixo do "Jogar agora": fim do mês, depois Troféu novo, depois Termos (`jogo/vagaDoMomento.ts`); o resto espera a próxima abertura até a central (B01). | — | — | — |
| B04 | "O que mudou" para quem já jogava | C | Uma placa, uma vez, depois de mudança de regra (ex.: 3 tentativas do mesmo lance, 3 melhores). Também vai para a central. | P2 | P | Claude |
| B05 | ~~Nome longo no placar grande do resultado~~ **feito em 09/11/2026** | P | Quebra em duas linhas, sem reticências ("JUNIOR BARRANQUILLA" a 360 px com fonte 130%). | — | — | — |
| B06 | ~~Barra de navegação opaca, como a do resultado~~ **feito em 22/12/2026** | C | Nada do que rola aparece atrás da barra. | — | — | — |
| B07 | Dois amarelos na tela "Seu card" e no vestiário (Salvar duplo) | P | O simulador acusou na rodada de 07/11. | P2 | P | Claude |

### C. Compartilhar, desafio e crescimento (pontos 2 e 3 do Kauê)

| ID | Item | Origem | Por quê / o que fazer | Prioridade | Tamanho | Quem |
|---|---|---|---|---|---|---|
| C01 | ~~Contar o funil do desafio~~ **feito em 08/11/2026** | P | Compartilhou (por tipo e meio), abriu, aceitou, 1º chute, terminou e jogo de volta, sem identificar ninguém; "Funil do desafio" no `npm run metricas`. Regra em `jogos/contas.md`, "Contagem de uso". Conta desde a publicação da função `funil`. | — | — | — |
| C02 | ~~Botão "Desafiar" no resultado (Lances e pênaltis)~~ **feito em 09/11/2026** | K/C | "Desafiar a galera" é ação própria, verde, no lugar do "Mandar no grupo" quando há código de desafio. `docs/visual.md`, 4.6. | — | — | — |
| C03 | ~~Ver as tentativas de quem chamou~~ **feito em 10/11/2026, junto do C08** | K | **Lances:** o convite mostra a fita das 3 tentativas e o telão com os gols redesenhados no aparelho; o resultado do desafio recebido traz as duas fitas e "Ver os gols" (`jogos/lances.md`, "Desafio dos Lances"). **Pênaltis:** "onde quem chamou bateu" só no resultado, nunca antes (`jogos/penaltis.md`, "Desafio por link"). | — | — | — |
| C04 | **Replay do gol compartilhável** | K | Detalhe na seção 4.3. No resultado: "Compartilhar o replay do gol N". Vídeo curto: a cobrança de trás do batedor e o replay. **Antes do G, uma prova de conceito P:** gravar 3 s do replay e mandar pelo WhatsApp no Android e no iPhone, conferindo se o formato é aceito. | P1 | G | Chat → Claude |
| C05 | **Card animado** (vídeo curto para Stories e WhatsApp) | K | Detalhe na seção 4.2. O card de hoje com confete, o número contando, o boneco comemorando e o fundo do vestiário mexendo. | P2 | G | Chat → Claude |
| C06 | ~~Link do desafio com menos toques (J41)~~ **feito em 09/11/2026** | P | O link abre a tela do convite com as torcidas (a de quem chamou e o rival): 2 toques até o 1º chute para quem é novo, 1 para quem já joga. O apelido ficou só no Perfil. Regra em `jogos/contas.md` ("Primeiro acesso"). | P1 | M | Claude |
| C12 | ~~Saber de qual rede a pessoa veio~~ **feito em 29/11/2026** | P | `?de=` no link (tt, ig, yt, wa, fb) e "chegou" e "entrou" por dia e rede no funil; relatório "De onde veio". "Entrou" ligado com a frase dos Termos (`jogos/contas.md`). Em 19/12/2026, o link ganhou a 3ª letra (por onde foi) e as redes `pt` e `im`. | P1 | P | Claude |
| C11 | Prévia do link do desafio no WhatsApp | C | O link do desafio chega com a prévia fixa do site (C13: a marca Meio-Campo, sem placar da partida). Falta a prévia por desafio, com o placar a bater. O GitHub Pages só entrega arquivo pronto e ignora o `?l=`, e o WhatsApp não roda JavaScript: pede outro caminho (um servidor na frente do site ou um endereço próprio por desafio), sem quebrar o link nem o funil. Estudar antes. O link dos gols (C08) é o mesmo `?l=`, então vale para os dois. | P2 | M | Claude |
| C07 | Placar acumulado do desafio entre duas pessoas (J42) | P | "Zé 2 x 1 Camisa10" na série de jogos de volta, sem apelido público. Primeiro passo do ranking entre amigos. | P2 | M | Chat → Claude |
| C08 | ~~Link de replay que roda no celular de quem abre~~ **feito em 10/11/2026, nos Lances** | C | O próprio link do desafio (`?l=`) redesenha os gols de quem chamou: o servidor devolve só desfecho, ponto final, goleiro e gesto, e o telão do convite usa a cena e o replay de hoje. **Pênaltis ficam de fora:** sem link de replay de pênalti enquanto o desafio dele vale, porque as cobranças gravadas são o alvo das defesas. O vídeo (C04) segue para o Stories. | — | — | — |
| C09 | Prévia bonita do link (Open Graph) por tipo | C | Desde o C13 todo link mostra a mesma imagem fixa (`public/previa.png`, refeita por `scripts/previa/`). Falta uma imagem por tipo (desafio, lance, medalha), feita com o mesmo script, uma por tipo e não por partida. O tipo está no parâmetro do link (`?d=`, `?l=`, `?p=`), que o GitHub Pages ignora: pede o mesmo caminho do C11 ou um endereço próprio por tipo. | P2 | P | Claude |
| C10 | ~~Prazo de validade dos desafios~~ **feito em 09/11/2026** | C | Link vale 7 dias, desafio apagado com 30, chamando `funil_contar_gerados()` antes (`jogos/penaltis.md`, "Desafio por link"; `jogos/contas.md`). No ar desde 09/11. | — | — | — |
| C13 | ~~Busca e prévia do site~~ **feito em 29/11/2026** | C | Título e descrição com as palavras da busca ("quiz" só neles), imagem de prévia 1200×630 (`public/previa.png`, refeita por `npm run previa`), `canonical`, `twitter:card`, `<noscript>`, JSON-LD `WebSite` e `VideoGame`, verificação do Google, `robots.txt`, `sitemap.xml` e a página estática `/sobre/`. `docs/visual.md`, 4.8. Search Console e Bing ligados pelo Kauê em 29 e 30/11. | — | — | — |
| C14 | ~~Páginas estáticas da Casa~~ **feito em 22/12/2026** | C | `/casa/` e uma página por clube, geradas no build dos fatos da Casa (`docs/casa.md`, 9.1). Ler no Search Console 30 dias depois. | P3 | M | Chat |
| C15 | ~~Toque no time sem esperar o servidor~~ **feito em 21/12/2026** | C | A tela troca na hora e a entrada anônima corre por trás (`jogos/contas.md`, "Primeiro acesso"). | P2 | P | Code |
| C16 | ~~Chute de abertura antes do time e da idade~~ **feito em 22/12/2026** | C | Um pênalti com o motor do jogo, que não vale ponto e não deixa rastro (`jogos/contas.md`, "Primeiro acesso"). | P1 | M | Chat |
| C17 | ~~O link de um lance mostra o lance na 1ª tela~~ **feito em 22/12/2026** | C | Placa com título, clube e ano antes da idade (`jogos/lances.md`). | P1 | P | Chat |
| C18 | ~~Página do Time do Dia para a busca~~ **feito em 26/12/2026** | C | `/time-do-dia/`, com título e prévia próprios (`jogos/conhecimento.md`). Ler no Search Console 30 dias depois. | P2 | P | Chat |
| C19 | ~~O link do Time do Dia diz o que é na 1ª tela~~ **feito em 26/12/2026** | C | Placa curta antes da idade (`jogos/conhecimento.md`). Ler com o `pt` do funil em 04 e 11/01. | P1 | P | Chat |

### D. Jogo e conteúdo

| ID | Item | Origem | Por quê / o que fazer | Prioridade | Tamanho | Quem |
|---|---|---|---|---|---|---|
| D01 | Pênalti com teclado no PC (J46) | P | Setas miram e Espaço segura e solta a força. A Prova já aceita 1 a 4. | P3 | M | Claude |
| D02 | "Outro time" com clube do interior (J44) | P | Antes dos times criados (fase 2): deixar escrever o clube e mostrar a Seleção como casa. | P2 | M | Chat |
| D03 | Tabela de todos os tempos na Casa (J48) | P | A Casa é a tela que mais prende os mais velhos. | P3 | G | Chat → dados |
| D04 | Ligas do Palpite da Rodada com amigos e cidade (J47) | P | Fase 2 (comunidade). | P3 | G | Chat |
| D05 | Embaixadinha e os jogos da fase 4 | P | Roadmap; só depois do balanço. | P3 | G | Chat |
| D06 | Lance do Dia com algo a mais que o destaque | C | Hoje ele não dá bônus (decidido). Sem mexer em pontos, pode ganhar card próprio ("Fiz o Lance do Dia") ou um selo na Galeria. | P3 | P | Chat |
| D07 | ~~Palpite da Rodada na entressafra~~ | C | **Feito em 10/11:** encerramento do Brasileirão e jogos especiais com time brasileiro, cadastrados no `#admin` (`jogos/crava.md`). | P1 | P | Chat |
| D09 | Robô nos pênaltis | C | Nas 727 cobranças reais até 29/11, a regra do gesto parado dos Lances (15 tentativas com direção e força variando até 2) não marcou ninguém em 601 sequências de gente; a força de uma pessoa varia pelo menos 10, e a direção fica no limite (±100) em 39% das cobranças, então nos pênaltis a regra olha de fato só a força. Um robô que repete o melhor gesto de ângulo (direção 100, força 86, efeito −55) faz 85,7% de gols e 10,3 pontos por cobrança (a melhor pessoa, 6,1); com ±3 de tremido escapa dessa regra e faz 9,5. O que separa é ângulo demais: gente bota no máximo 14 de 30 cobranças seguidas no ângulo, e o robô com tremido, 28 de 30. Proposta: as duas regras juntas na detecção dos pênaltis (gesto parado em 15; 24 ou mais de 30 no ângulo), com o falso alarme medido de novo nas cobranças de gente de fora antes de ligar. Decidido em 29/11 não construir agora. Revisão de segurança antes de publicar (o servidor recalcula). | P3 | P | Claude |
| D08 | ~~Palpite nos Estaduais~~ | C | **Decidido em 01/12:** rota 1, especiais cadastrados à mão no `#admin` (`jogos/crava.md`). Fica de ideia: D10 e D11. | P1 | P | Chat |
| D10 | Juntar os especiais do mesmo fim de semana | C | Numa tela só; avaliar depois do 1º fim de semana dos Estaduais. | P2 | P | Chat |
| D11 | Estaduais automáticos em 2028 | C | API paga com todos os jogos dos times do jogo, no lugar do cadastro à mão. | P3 | G | Chat |
| D12 | Times de 2027 (24) e Palpite 2027 | C | **Dezembro:** TIMES-2027 (24 times; os 4 novos na Série B em 01/02/2027) e PALPITE-2027 (o ano dentro do número da rodada, `jogos/crava.md`) feitos e revisados (REVISAO-2027, 01/12). Publicados em 07/12; falta conferir em 20/01/2027 se a API trouxe a 1ª rodada (painel do projeto). Antes de 2029: `jogosDoCrava` lê todos os jogos de uma vez (limite de 1.000 linhas, ~380 por ano). | P0 | G | Claude |
| D13 | Conteúdo dos 4 times de 2027: Casa, Prova, Seja sócio e lances | C | Rascunho e auditoria em 15/12, ok do Kauê e conferência em 19/12 (`dados/auditoria-times-2027.md`); a Casa está no ar desde 22/12, sem o desenho da camisa; falta importar as 40 perguntas, em janeiro, no painel do projeto. Depois, as perguntas seguem pelo robô do Gemini quando as páginas-semente dos 4 entrarem. | P1 | M | Chat → Claude |
| D14 | Regra da lista de times para 2028 | C | Decidir no fim de 2027. | P2 | P | Chat |
| D15 | Trava no `confirmar-placar` para rodada de antes do zerar | C | O zerar apaga os pontos do Palpite e mantém os palpites: confirmar, corrigir ou anular um jogo das rodadas 32 a 37 de 2026 depois dele grava de novo os pontos da rodada inteira, na semana atual (achado da REVISAO-2027, comprovado em teste). Guardar a data do zerar e recusar a distribuição de jogo anterior a ela. Até lá, regra de operação no `proximos-passos.md`. | P1 | P | Claude |

### E. Acessibilidade e desempenho

| ID | Item | Origem | Por quê / o que fazer | Prioridade | Tamanho | Quem |
|---|---|---|---|---|---|---|
| E01 | ~~1ª visita em 4G ruim (S20)~~ **feito em 09/11/2026** | P | No Zé (360×740, CPU 6×, 4G ruim), o link do desafio chega ao convite em 3,2 a 3,4 s com 68 a 83 kB de JS (eram 7,6 s e 285 kB): o resumo sai do `index.html` sem o supabase-js, e o resto da Home e o preaquecer esperam o convite. Home e escolha do time em 2,4 a 2,9 s. Medido por `npm run simular:entradas`. O próximo corte é o `index` (~47 kB gzip; o maior pedaço são as frases do narrador) e o supabase-js por partes (auth, Realtime e storage). | — | — | — |
| E02 | Movimento reduzido no aquecimento (S19) | P | A cena continua mudando sozinha. | P2 | P | Claude |
| E03 | Fontes pré-carregadas sem uso no Safari (S21) | P | Conferir no iPhone de verdade antes de mexer. | P3 | P | Kauê + Claude |
| E04 | Plano de teste no iPhone de verdade | C | O WebKit do simulador trava no Windows. Uma lista curta por tela para o Kauê ou um amigo com iPhone, ou um serviço de aparelhos reais por um mês. | P1 | P | Kauê |

### F. Engenharia e operação

| ID | Item | Origem | Por quê / o que fazer | Prioridade | Tamanho | Quem |
|---|---|---|---|---|---|---|
| F01 | ~~Registro de erros na produção~~ **feito em 29/11/2026** | C | Função `erro`, placa "Erros" no `#admin`, limpeza dos 30 dias e frase nos Termos (`jogos/contas.md`, "Registro de erros"). O advogado confere a frase no A02. | — | — | — |
| F02 | ~~Documentação mais leve~~ **feito em 08/11/2026** | C | `jogo.md` curto (23 KB, era 230), um doc por módulo em `docs/jogos/`, `docs/decisoes.md` com as datas e o `proximos-passos.md` só com a fila; teto de tamanho e links conferidos por `scripts/docs/tamanho.test.ts`. | — | — | — |
| F03 | ~~Testes mais rápidos e um teste instável~~ **feito em 08/11/2026** | C | `test:rapido` (lógica pura, ~20 s) e `test:banco` (PGlite, ~2 min); `npm test` roda os dois. O estouro do `temporada.test.ts` vinha de reaplicar as 49 migrações a cada banco novo (10 vezes no arquivo, com CPU disputada); agora o banco é montado uma vez por arquivo e copiado (arquivo de 50 s para 9 s). | — | — | — |
| F04 | ~~Ordem de publicação dentro do PR~~ **feito em 08/11/2026** | C | `npm run publicar:conferir` (só leitura): baixa cada função publicada e compara com a `main`; lista igual, diferente (com a data do último commit) ou não publicada; faz o mesmo com as migrações. | — | — | — |
| F05 | Limpezas pequenas | P | `.admin-tabela` e `.conq-falta` sem uso, limite por IP no Código do torcedor, cidade na junção de contas. | P3 | P | Claude |

### G. Comunidade (fase 2, só depois do balanço)

| ID | Item | Origem | Por quê | Prioridade | Tamanho | Quem |
|---|---|---|---|---|---|---|
| G01 | Times criados pelos jogadores, com moderação | P | `docs/jogo.md` seção 3. A moderação vem antes de liberar. | P3 | G | Chat |
| G02 | Ligas e campeonatos combinados (ranking entre amigos com apelido) | P | Seção 4. Começa pelo C07. | P3 | G | Chat |

### H. Som e bonecos (pontos do Kauê, 08/11/2026)

| ID | Item | Origem | Por quê / o que fazer | Prioridade | Tamanho | Quem |
|---|---|---|---|---|---|---|
| H01a | ~~**Apito mais curto e mais grave e chute com estalo médio**~~ | K | **Feito em 10/11.** Detalhe na seção 4.4. | P1 | P | Claude |
| H01b | **Assinatura sonora e sons que faltam** | K | **Torcida, eco, chute e trave feitos em 10/11.** Faltam os sons do H02 e a assinatura sonora. Detalhe na seção 4.4. Uma assinatura sonora curta e própria, com variação (I04). Desenho no Chat com página de teste. | P1 | M | Chat (desenho) → Claude |
| H02 | Sons que faltam (MVP de áudio) | C | Hoje só existem 4 sons: chute, trave, torcida e apito. Faltam toque de botão, recorde, medalha e vitória (rede, defesa e barreira foram feitas em 10/11). Lista na seção 4.4. | P2 | M | Claude |
| H03 | ~~Revitalização dos bonecos~~ | K | **Entregue em 09/11/2026:** estilo "Silhueta premium Plus" (`docs/bonecos.md`). A cintura e o calção foram refeitos; a personalização no Perfil segue com o feedback dos amigos. | — | — | — |
| H03b | ~~Camisa por fora ou por dentro no vestiário~~ | K | **Entregue em 09/11/2026:** par "Camisa por fora" / "Camisa por dentro" na aba Camisa, campo `barra` na `Vestimenta` (não é peça), em todo lugar onde o boneco aparece (`jogos/boneco-montavel.md`). | — | — | — |

### I. Lições dos jogos Flash (material do Kauê, 08/11/2026)

| ID | Item | Origem | Por quê / o que fazer | Prioridade | Tamanho | Quem |
|---|---|---|---|---|---|---|
| I01 | **Momento do jogo escolhido sozinho** | K | O jogo escolhe o melhor lance da partida para o replay compartilhável (C04), sem a pessoa pedir: golaço no ângulo, cavadinha, defesa da última cobrança, vitória no par ou ímpar. Uma pontuação simples, sem IA: o jogo já guarda gesto e semente de cada lance. A mesma nota escolhe os finalistas do Golaço da Semana (J05). | P1 | P | Claude (junto do C04) |
| I02 | Vídeo vertical 9:16 com câmera lenta e a frase do narrador | K | Entra na especificação do C04 e do C05: corte vertical, câmera lenta no gol e a frase que o narrador falou como legenda. | P1 | — | (dentro do C04) |
| I03 | ~~Onde a pessoa desiste~~ **feito em 08/11/2026, com o C01** | K | Escolha do time, triagem, aquecimento e partida (por jogo, com e sem desafio), saiu − voltou; "Onde desiste" no `npm run metricas`. Os erros ficam com o F01. | — | — | — |
| I04 | Som com variação e "combo" | K | Cada som toca com o tom ±10% e o volume variando um pouco (menos o apito de começo e de fim, que não varia; a largada varia ±3%). Gols seguidos sobem o tom. A torcida abaixa meio segundo quando o narrador ou o apito entram. Entra no H01. | P2 | — | (dentro do H01) |
| I05 | **Passada de "sensação de jogo"** | C | O que fazia os jogos Flash grudarem: do fim da partida ao próximo chute em 1 toque e menos de 2 s; tremida no gol (com movimento reduzido, sem tremida); recorde sempre à vista. Medir o tempo do "Mais uma" até o 1º chute, nos pênaltis e nos Lances. | P2 | M | Claude |
| I06 | Estudar jogos curtos de navegador (sem copiar) | K | Olhar o que dava certo nos jogos de navegador de futebol e de habilidade: reinício instantâneo, uma mecânica só, desafio a um amigo, placar de recordes. Anotar as lições, nunca reproduzir um jogo específico (nome, arte, fases). | P3 | P | Chat |

### J. Eventos e destaques (Kauê e Chat, 11/11/2026)

| ID | Item | Origem | Por quê / o que fazer | Prioridade | Tamanho | Quem |
|---|---|---|---|---|---|---|
| J01 | Motor de eventos | C | Um arquivo de configuração com datas, pele (campo, bola, arquibancada, confete, frases, um som), peça do boneco e troféu. Regras: evento nunca multiplica pontos (`jogos/rankings.md`, "Eventos"); pele automática para todos, respeitando movimento reduzido e o modo Leve; peça do boneco grátis para quem jogar 1 partida no período, fica para sempre e o evento volta todo ano; sem contador, sem "só até", sem aviso de urgência (ECA Digital); troféu próprio na Galeria. Natal secular, Carnaval sem bebida, Dia das Bruxas sem susto; som original, nunca música de verdade. Nasce com o Carnaval (J03), desenho em janeiro. | P2 | M | Chat → Claude |
| J02 | Natal da Torcida (~19 a 27/12) | K | Versão pequena: luzinhas na arquibancada, bola com laço, gorro no vestiário, frases novas e o convite do desafio com a pele de Natal ("Te mandei um desafio de presente"). **Adiado em 01/12:** o Natal de 2026 fica só nas redes; volta em novembro de 2027. | P2 | M (com o J01) | Chat → Claude |
| J03 | Carnaval das Torcidas: a Apuração (05 a 10/02/2027) | C | Na Quarta de Cinzas, cada jogo é um quesito, a torcida tira nota pela média e o narrador lê "Nota dez!"; a campeã ganha troféu. Peça: confete e serpentina na camisa ou máscara de baile. Desenho em janeiro. | P2 | P (com o J01) | Chat → Claude |
| J04 | Dia das Bruxas: o Fantasma da Série B (31/10/2027) | C | Zoeira com a Série B das torcidas do jogo, bola-abóbora. Só visual (goleiro "fantasma" mudaria a dificuldade). | P3 | P | Chat |
| J05 | Golaço da Semana | K/C | A nota de beleza do gol (gaveta, efeito, força, distância, cavadinha, gol que decide), calculada no servidor pelo gesto já guardado, escolhe 3 finalistas da semana e a galera vota (decidido pelo Kauê: finalistas pela nota, voto da galera). Só gols dos Lances: pênaltis fora pela regra do C08. Gol redesenhado no aparelho como no telão do convite, boneco da pessoa e "Torcedor do [time]", sem apelido. Prêmio: medalha na aba Conquistas, card "Meu gol foi o Golaço da Semana", troféu da torcida; depois Golaço do Mês e do Ano na Galeria. A desenhar no Chat: quem vota, um voto por aparelho, não votar no próprio gol, como a torcida maior não ganhar sempre, janela da votação. "Puskás" não pode ser o nome (pessoa real e prêmio de entidade). A nota é a mesma conta do I01. | P1 | M | Chat → Claude |
| J06 | Meta da semana da torcida (nome a decidir) | K | Ideia original do Kauê ("Desafio da Rodada"), próxima das metas coletivas já decididas (`jogos/rankings.md`, "Eventos"). Refletir antes de produzir: meta pela média dos torcedores ativos, não pelo total; cada torcida contra a própria meta e, na semana do clássico, corrida contra o rival; um jogo diferente por semana (faltas, cavadinhas, Prova, Time do Dia, palpites); prêmio só visual (selo na Galeria, bandeirão na arquibancada da Home na semana seguinte); barra e "fecha domingo" só informativos (ECA Digital); vale o ano todo, então o nome não depende de "rodada" nem usa "desafio" (já é o desafio por link). | P1 (desenho) · P2 (construção) | M | Chat → Claude |
| J07 | Copa do Mundo Feminina no Brasil (24/06 a 25/07/2027) | C | Palpite dos jogos da Seleção pelos jogos especiais, pele do evento (festa junina junto), perguntas da Copa na Prova e os gols do Prêmio Marta (J09) em destaque. Desenho em abril ou maio de 2027. | P2 | M | Chat → Claude |
| J08 | Retrospectiva da Torcida | C | Card de fim de ano com os gols, o melhor lance e a posição da torcida. Só a partir do fim da Série A 2027 (o zerar apaga 2026). | P3 | M | Chat → Claude |
| J09 | Gols Premiados (coleção nos Lances) | K | Coleção aberta a todos, como a da Seleção: os gols eleitos pela Fifa como mais bonitos do ano (Prêmio Puskás, masculino, desde 2009; Prêmio Marta, feminino, desde 2024). Um novo por ano, entrando na semana da premiação. Título sem nome ("O gol mais bonito de 2025"); jogador, jogo, data e prêmio só na ficha, com fonte (levar ao advogado no A02 o nome dos prêmios na ficha). Camiseta lisa dos dois times; nos do Prêmio Marta, batedora e goleira mulheres. Gol de clube da Série A aparece no clube e na coleção; ordem: favoritos → seu time → Seleção → Gols Premiados → outros. Etapa 1 (P): os gols que cabem nas mecânicas de hoje (arrancada com finalização, chute de longe, falta). Etapa 2 (M/G): mecânica nova "bola no alto" (voleio e bicicleta, a maioria dos premiados), que serve também a golaços dos clubes. | P2 | P (etapa 1) · M/G (etapa 2) | Chat (pesquisa) → Claude |

### K. Gamificação e sensação de jogo (Kauê e Chat, 17/11/2026)

| ID | Item | Origem | Por quê / o que fazer | Prioridade | Tamanho | Quem |
|---|---|---|---|---|---|---|
| K01 | "Titular da semana" | K/C | Selo no resultado e no Perfil quando a pessoa está entre os 30 que contam para a torcida na semana; quem está fora vê quantos pontos faltam para entrar. Torna visível a regra dos 30 melhores. Sem apelido em ranking público, sem urgência; só informa. Precisa do servidor (a posição da pessoa na torcida já existe em `minha_posicao_semana`). | P1 | M | Chat → Claude |
| K02 | Entrevista pós-jogo | K/C | Depois da partida, 1 toque entre 3 respostas prontas (humilde, provocando o time rival, zoeira); a escolhida vai no card. Sem texto livre. Frases pelo checklist do narrador. | P1 | P | Chat (frases) → Claude |
| K03 | Degraus dentro do nível da Carreira | K/C | Ex.: Titular I, II e III. De Titular a Craque são 4.000 XP sem nada acontecer. Só visual: não muda XP nem regra. | P2 | P | Chat → Claude |
| K04 | Marcos da torcida | K/C | Marcos coletivos que nunca vencem (gol nº 1.000, 100ª cavadinha, 50 torcedores). Quem fez o lance do marco ganha card; a torcida ganha bandeirão na arquibancada da Home. Sem prazo e sem contador (ECA Digital). Desenhar junto do J06. | P2 | M | Chat → Claude |
| ~~K05~~ | ~~Animação, lote de custo zero~~ | K/C | **Fechado em 17/11/2026:** feitas as linhas da Tabela deslizando e o número contando (aba Semana) e a bola amassando na rede e na luva (`visual.md` 4); curva própria por pose e parada no contato descartadas pelo Kauê depois do vídeo de antes e depois; goleiro olhando a bola descartado (o goleiro sem rosto não deixa a cabeça aparecer). | — | — | — |
| K06 | Animação, lote de custo baixo | K/C | Tufos de grama no chute e pó de cal na marca (pool fixo, como o papel picado); torcida pulando no gol deslocando a camada pré-desenhada. Só em Alta e Média; medir com `?medir`. | P2 | P | Claude |
| K07 | Câmera fechando na corrida | K/C | 2 a 3% durante a corrida, soltando no chute. Só em Alta e só se a medição deixar. | P3 | P | Claude |

---

## 4. As três propostas do Kauê, em detalhe

### 4.1 Central de avisos (B01)

**Feito em 09/11/2026.** A regra está em `docs/visual.md` ("Central de avisos") e `docs/jogo.md` (seção 7). O "O que mudou" (B04) entra depois como mais um tipo da caixa (`src/jogo/avisosCaixa.ts`).

### 4.2 Card animado (C05)

**Ideia:** os mesmos estilos do card de hoje (Telão, Só o placar, Pôster), em vídeo de 3 a 5 s:
- o número contando até os pontos;
- confete nas cores do time;
- o boneco fazendo a pose de comemoração;
- a arquibancada ou o fundo do vestiário mexendo um pouco;
- o selo ("NOVO RECORDE!", medalha) entrando com mola.

**Como fazer sem dependência pesada:**
- O card já é desenhado em canvas. O navegador grava o canvas em vídeo (`MediaRecorder` com `captureStream`), quadro a quadro, sem biblioteca.
- O Android grava WebM, e alguns grupos e o Stories pedem MP4. O iPhone grava MP4. Testar o que o WhatsApp e o Instagram aceitam em cada um antes de decidir.
- Compartilhar com `navigator.share({ files: [vídeo] })`. Sem suporte, cai no card estático de hoje.

**Custos e riscos:**
- Gerar o vídeo leva alguns segundos e esquenta celular fraco. Mostrar "Montando o vídeo…" com cancelar e respeitar a qualidade gráfica automática (Leve = só estático).
- Tamanho: manter abaixo de ~2 MB (720 × 1280, 30 quadros por segundo, 4 s).
- Movimento reduzido: oferecer o estático primeiro.
- Bundle: o código do vídeo entra por `import()`, só quando a pessoa pede.

**Ordem:** depois do C04, que monta o mesmo motor de gravação com um caso mais simples.

### 4.3 Replay do gol compartilhável (C04)

**Ideia:** no resultado, quando houve gol com replay (todo gol dos Lances; golaço nos pênaltis), aparece "Compartilhar o replay do gol 2". O vídeo tem duas partes:
1. a cobrança na câmera da partida, de trás do batedor;
2. o replay de TV, de trás do gol, em câmera lenta.

No fim, uma tela com o título do lance, o placar, "Guerra de Torcidas" e o link.

**Por que é viável:**
- O gol já foi resolvido (gesto + semente). O desenho do replay (`criarReplay`) é só visual e roda a partir do caminho da bola.
- Dá para redesenhar a jogada fora da tela, num canvas escondido, e gravar com o mesmo motor do C05.
- Para guardar a jogada até o resultado, a partida guarda os gestos e os resultados de cada tentativa, como já faz.

**Regras:**
- **Boneco:** o batedor é o boneco da pessoa (se "Meu boneco em campo" estiver ligado), nas cores do lance.
- **Nomes reais:** só o título do lance, nunca nome de jogador (`docs/jogo.md` seção 6).
- **Anti-trapaça:** nada muda. O replay é desenho de algo que o servidor já fechou.
- **Partida sem valer:** o replay pode sair também do treino que vira partida sem valer? Proposta: sim, com a marca "Treino" no vídeo. Decisão do Kauê.

**Variante leve (C08, feita em 10/11/2026 nos Lances):** o link do desafio redesenha os gols de quem chamou no aparelho de quem abre (só gesto e cena; `jogos/lances.md`, "Desafio dos Lances"). Para o WhatsApp é melhor, porque abre o jogo. Para o Stories, só vídeo serve.

### 4.4 Som e marca sonora (H01, H02, I04)

**Como está hoje** (`src/jogo/som.ts`, sintetizado com Web Audio; só a rede é arquivo):
- **Apito:** desde 10/11 (H01a), senoide de 2,58 kHz com trinado de 25 Hz; um sopro no começo (no "VALENDO!" do 1º chute), três no fim e uma largada curta no "VALENDO!" de cada chute a partir do 2º e no começo de cada defesa. Desde 15/11, a sala e os ruídos montam no preparo da partida (`prepararSom`); proposta de "sala leve" para o nível Leve em `/dev/sons.html`, sem decisão.
- **Chute:** desde 10/11 (H01b), bola de couro: clique da chuteira, "pof" do couro e pancada (com o dobro, que o alto-falante do celular toca), pela sala, por volta de -24 LUFS.
- **Torcida:** desde 10/11 (H01b). Festa: o ruído filtrado de antes, passando pela sala do apito e um pouco mais alto. Uuuh: um "ôôô" em estéreo que desce de 500 para 340 Hz, respira e passa pela sala. Volume combinado: festa -20 e uuuh -25 LUFS, abaixo do apito.
- **Trave:** desde 10/11 (H01b), a bola estalando no metal e um anel curto de poste de alumínio em 430, 1.050 e 1.850 Hz, pela sala, por volta de -23 LUFS.
- **Rede:** desde 10/11 (H02), gravação recortada do Pixabay (o único som gravado; licença em `src/jogo/sons/LICENCAS.md`), pela sala, -22 LUFS, tocada com a festa ou o uuuh no gol (cobrança e gol sofrido nos Pênaltis, gol nos Lances; só ao vivo).
- **Defesa:** desde 10/11 (H02), por código, pela sala. Encaixou: um "tump" abafado na luva e no peito, quando o goleiro fica no meio (ou não pula), por volta de -24 LUFS. Espalmou: o "PÁ" da luva, quando ele pula para um lado, por volta de -25 LUFS. Nos Lances, pelo ponto da bola na linha do gol (no terço do meio, Encaixou). Toca junto com a torcida, só ao vivo.
- **Barreira:** desde 10/11 (H02), por código, pela sala: a bola no peito com o pano da camisa, por volta de -26 LUFS. Toca nos Lances, junto com o uuuh, só ao vivo.
- **Sala (Arquibancada leve):** desde 10/11 (H01b), dois ecos de 170 e 235 ms, um de cada lado, abafados, 18 dB abaixo do som, e o estádio de 2,4 s; vale para apito, largada, festa, uuuh, chute, trave, defesa e barreira.

**Proposta:**
1. **Assinatura sonora** de 1 a 2 s, tocada na abertura e na vitória. Algo que fique na cabeça e seja nosso, como um bumbo de arquibancada, duas palmas e um "ôô" curto de torcida. Nunca hino, cântico de clube real ou som de narrador famoso.
2. **Apito novo (feito em 10/11, H01a):** o antigo 2 semitons mais grave (2,58 kHz, com trinado), com eco e estádio leves, 4 dB mais baixo que o de antes para não ficar acima da torcida. Começo com um sopro, fim com três (curto, curto, longo), sempre iguais. Largada curta e mais baixa antes de cada chute a partir do 2º (Pênaltis e Lances). Vibração só no apito final.
3. **Faixa certa para o celular:** os sons ficam entre 500 Hz e 4 kHz. Para o chute ter "peso", um estalo médio no lugar do grave que some.
4. **Variação:** o tom ±10% a cada toque (o apito de começo e de fim não varia; a largada varia ±3%), gols seguidos subindo o tom e a torcida abaixando quando o narrador fala (I04).
5. **Sons que faltam (H02; defesa e barreira feitas em 10/11):** toque de botão, recorde, medalha e vitória (vão junto com a assinatura sonora). Curtos (0,05 a 0,4 s), sem silêncio no começo e sem eco longo.

**De onde tirar:**
- Seguir sintetizando o que dá (é leve e já funciona).
- Para o que pede som real (torcida, bumbo, rede), usar bancos com licença **CC0**, sem atribuição obrigatória: Kenney, Sonniss GDC e Freesound filtrado por CC0. O Pixabay também serve (licença própria: uso livre dentro do jogo, sem distribuir o arquivo sozinho). A licença de cada arquivo fica anotada num `LICENCAS.md` junto dos sons.
- Ajustar (tom, corte, mistura) antes de usar. Arquivos em Opus ou OGG, mono, carregados só depois da 1ª tela, para não pesar a entrada.

**Regras que valem:**
- O botão Som (mudo) e a escolha de cada pessoa continuam.
- Nada de som de cobrança ou urgência (`docs/jogo.md` seção 7).
- O peso de áudio entra no orçamento do bundle, fora do pacote inicial.

**Desenho no Chat:** ouvir 3 opções de assinatura e 2 de apito antes de construir (dá para gerar uma página de teste com os sons tocando).

### 4.5 O que aproveitar do material sobre jogos Flash

O material traz boas ideias, mas boa parte é para jogo nativo de loja: Godot/Unity, ECS, encoder do sistema, IA rodando no chip do celular. O Guerra de Torcidas é um site leve, aberto pelo WhatsApp, com orçamento de ~300 KB. O filtro ficou assim:

| Ideia do material | Fica? | Como entra aqui |
|---|---|---|
| Replay determinístico (guardar entradas, não pixels) | Já temos | Gesto + semente refazem qualquer lance. É a base do C04 e do C08. |
| Detector de "momento viral" | Sim | I01, com regra simples (golaço, ângulo, defesa decisiva), sem modelo de IA. |
| Vídeo vertical, câmera lenta, legenda automática | Sim | I02, com a frase do narrador já escrita. |
| Encoder de vídeo do sistema e compartilhar nativo | Sim, na versão web | `MediaRecorder` do navegador e `navigator.share` com arquivo (C04, C05). |
| Telemetria de onde a pessoa desiste | Sim | I03, dentro do C01 e do F01, sem dado pessoal. |
| Pitch aleatório, combos ascendentes, ducking | Sim | I04 e H01. |
| Faixa de frequência do celular, sons curtos, Opus/OGG mono | Sim | H01 e H02. |
| Bancos CC0 (Kenney, Sonniss, Freesound CC0) | Sim | H01, com a licença anotada. |
| IA rodando no celular (modelos de 300 MB) | **Não** | Pesa mais que o jogo inteiro e não roda bem no navegador de celular simples. O conteúdo novo já vem do pipeline do Gemini, com revisão. |
| Dificuldade que se ajusta a cada jogador (aprendizado por reforço) | **Não** | Quebra a regra de justiça: a dificuldade é igual para todos no mesmo dia (seção 6), senão o ranking não compara ninguém. |
| Godot/Unity, ECS, física em thread separada | **Não** | O jogo desenha poucos elementos por quadro num canvas, e a qualidade gráfica automática já cuida do celular fraco. Trocar de motor jogaria fora o motor puro que o servidor usa para recalcular a partida (anti-trapaça). |
| Gestão térmica | Em parte | Vale para o vídeo (C04/C05): gerar só no resultado, com cancelar, e só estático no modo Leve. |

---

## 5. Para os dias de teste com amigos

**O que observar (sem explicar nada antes):**
1. Quem recebeu um desafio chegou ao 1º chute? Onde parou (time, idade, Jogar)?
2. Depois da 1ª partida, a pessoa achou sozinha como chamar alguém?
3. No resultado, o que ela leu e o que ela pulou? (Pedir para contar em voz alta o que entendeu.)
4. Ela entendeu que só as 3 melhores do dia contam?
5. Algo travou, demorou ou mostrou "código: …"? Pedir o print.
6. Quem é de iPhone: o jogo abriu pelo WhatsApp? O card e os Stories saíram?
7. Alguém pediu para "ver o gol de novo" ou mandar o gol? (Isso confirma o C04.)
8. O som: alguém abaixou o volume ou desligou? O que acharam do apito? (H01)
9. O boneco: o que querem mudar, o que acharam do corpo e da cintura, que peça pediram? (H03)

**Como registrar:** uma linha por observação, com o ID deste backlog quando bater (ex.: "C02: a Ana não achou o desafio") ou "novo" quando não bater. Na volta, a gente reordena a seção 2 com o que os testes mostrarem.

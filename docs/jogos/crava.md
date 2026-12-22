# Palpite da Rodada (palpites)

> Regra em vigor em 01/12/2026. Quando discordar do `docs/jogo.md`, vale o `jogo.md`. Datas e histórico: `docs/decisoes.md`.

Inspirado na rotina de rodada do Cartola e no prode argentino, **sem jogador real e sem nenhuma relação com aposta**. Nome provisório.

## Regra

### Como joga
- A cada rodada do Brasileirão Série A, a pessoa crava o placar dos jogos que quiser (pode pular jogos). De 0 a 9 gols para cada lado; edita até o início do jogo.
- Grátis, sem dinheiro e sem prêmio em dinheiro: o que se ganha é ponto para a torcida, posição no ranking e zoeira. Só clubes e placares, nada de escalar jogador real.
- Todo mundo palpita, em qualquer jogo da rodada, inclusive de time que não é o seu. Quem é de "Outro time" soma no ranking pessoal (e na cidade). Palpitar contra o próprio time vale, e o narrador zoa.
- Cada palpite fecha no início do jogo (hora do servidor) e fica escondido até lá. Depois, todo mundo vê como a torcida palpitou.
- **Jogo da certeza:** 1 por rodada, marcado e trocado até o início do primeiro jogo da rodada; depois trava.
- **Jogo adiado:** o palpite fica guardado e reabre até o novo horário. Jogo não disputado até o fim da 38ª rodada do ano dele é anulado, sem pontos (se era o da certeza, o dobro se perde).
- **Porcentagem da torcida** ("71% cravou vitória do mandante"): só depois do início do jogo e com pelo menos 20 palpites nele; abaixo disso, "pouca gente cravou esse". Nunca aparece como "cotação".
- **Convite no resultado dos outros jogos** (`src/jogo/palpiteAberto.ts`): quando o time da pessoa tem jogo aberto na rodada em foco e ela ainda não palpitou, a linha do que tem depois mostra "Cruzeiro x Atlético-MG", "Dom 17/01, 17h. Qual é o seu palpite?" e "Palpitar", que abre a aba. Usa só o que a Home leu na visita, sem chamada nova; sem prazo, contagem nem "fecha em". Some depois de palpitar.

### Temporada (o ano do Brasileirão)
- Cada ano do Brasileirão é uma temporada separada: rodadas 1 a 38 (em 2026, o Palpite entrou na 32ª). A 32ª de 2027 não se mistura com a de 2026: palpites, jogo da certeza, teto de 300 e ranking da rodada são de cada uma.
- O **Palpiteiro do Brasileirão é por ano** e começa do zero em cada temporada. As rodadas do ano anterior seguem navegáveis no ‹ › da aba, com o ranking do ano delas.
- No Palpiteiro do Brasileirão, quem tem 0 ponto não tem posição nem card (nada de "1º" empatado com 0). Na rodada, a posição aparece mesmo com 0.
- Pontuação, jogo da certeza, peso, teto e semana do jogo são os mesmos em todo ano.

### Pontuação
| Acerto | Pontos |
|---|---|
| Placar exato | 10 |
| Vencedor e saldo de gols certos (ou empate com outro placar) | 7 |
| Só o vencedor (ou só o empate) | 5 |
| Errou | 0 |
| **Jogo da certeza** | ×2 |

- **Peso na torcida:** os pontos entram ×2, com teto de **300 por rodada**, aplicado na ordem em que os jogos são confirmados. Rodada que atravessa duas semanas reparte os pontos pela data de cada jogo.
- Soma no ranking da semana **por fora do teto diário** de minigames. Não passa pelo amistoso de 2 semanas (o peso já é limitado pela regra própria). Sem bônus "Contra a maré" (ideia no backlog).
- **Em que semana entram:** a do início do jogo (Brasília). Jogo de domingo à noite é confirmado depois da virada, por isso o campeão da semana só é confirmado segunda às 12h (até lá, "provisória"). Placar confirmado depois disso (raro) entra na semana atual: semana fechada não reabre.
- Rankings próprios: da rodada, do mês e do Brasileirão do ano (Palpiteiro do Brasileirão). Sem apelido (MVP): a tela mostra o ranking das torcidas no palpite (média dos 30 melhores palpiteiros de cada time na rodada, vagas vazias a 80% como na semana) e, de cada pessoa, só a própria posição ("você é o 37º de 412 na rodada"). Ligas entre amigos e ranking individual público ficam para a fase 2, com moderação.
- Carreira: cada rodada palpitada conta como 1 partida (XP no dia do 1º palpite); ver `jogos/rankings.md`.

### Cards
- "Meus palpites" (antes): só os placares e o jogo da certeza, sem porcentagem.
- "Resultado da rodada" (depois): pontos {pro_time} e uma linha de emoji por jogo palpitado: 🎯 exato, ✅ saldo, 👍 vencedor, ❌ errou, com ⭐ logo depois do jogo da certeza.
- Os dois levam o aviso fixo "Aqui é só resenha". Frases do narrador: `docs/narrador.md`, seção 9.

## Entressafra e jogos especiais

Vale para o fim de toda temporada. O Brasileirão 2026 acaba na 38ª (quarta 02/12) e a Série A 2027 começa em 27/01/2027. Entre uma temporada e outra, o Palpite fecha o Brasileirão com um encerramento e abre só os **jogos especiais com time brasileiro**, cadastrados à mão no `#admin`, um por vez.

### Encerramento do Brasileirão
- Vale quando a 38ª do ano está toda confirmada ou anulada e a rodada em foco (abaixo) não tem jogo aberto nem rolando. Segue até a 1ª rodada do ano seguinte entrar em foco.
- Card da Home e topo da aba Palpites: "Brasileirão encerrado", a posição da pessoa no Palpiteiro do Brasileirão ("Você foi o 37º de 412") e a torcida que mais pontuou (a 1ª do ranking das torcidas no Brasileirão). Se ninguém pontuou, aparece sem a torcida. Embaixo, o próximo jogo aberto: o especial ("Próximo: Final da Copa do Brasil · dom 06/12 · 16h") ou a 1ª rodada do ano novo ("Próximo: 1ª rodada do Brasileirão · qua 27/01 · 19h"), o que começar antes; sem nenhum, "Sem jogo para palpitar agora. Volta em janeiro." O histórico das rodadas segue navegável.
- **Card "Resultado do Brasileirão"** (mesma família do "Resultado da rodada", pela tela SEU CARD): pontos {pro_time} no Brasileirão, rodadas palpitadas, a contagem de 🎯 ✅ 👍 e a posição; aviso fixo; texto de WhatsApp em 1ª pessoa, até 2 linhas antes do link. Apelido como nos outros cards.
- Quem nunca palpitou no Brasileirão do ano, ou ficou com 0 ponto, vê só o encerramento e o próximo jogo, sem posição nem card.

### Rodada em foco
- "Bola rolando" só quando há jogo da rodada entre o início e a confirmação do placar. Rodada toda confirmada ou anulada mostra o fim dela ("34ª rodada · encerrada").
- A rodada em foco é a primeira (pela data típica dos jogos) que não ficou mais de 36 h para trás. Um jogo especial só entra na conta quando faltam até 7 dias para ele: assim o encerramento aparece logo depois da 38ª, e o especial distante (a Supercopa, vista de dezembro) fica como "Próximo".
- As rodadas de um ano novo também só entram na conta quando faltam até 7 dias para o 1º jogo do ano: a tabela de 2027 pode chegar em dezembro sem tirar do topo o encerramento e os especiais. Antes disso, a 1ª rodada já aceita palpite pelo ‹ › da aba.

### Jogos especiais
- **Quais:** três tipos, sempre com pelo menos um time do jogo; o Kauê cadastra cada um à mão no `#admin` quando os times e o horário estão definidos (sem API paga e sem código novo):
  - jogo que o país inteiro acompanha: nesta entressafra, a final da Copa do Brasil (06/12), os jogos do campeão da Libertadores na Copa Intercontinental (09/12 e, se avançar, 12/12 e 16/12) e a Supercopa Rei (24/01/2027);
  - o clássico estadual entre dois times do jogo;
  - a semifinal e a final do estadual com pelo menos um time do jogo; a final em dois jogos vira dois especiais (um por jogo).
- **Estaduais de 2027:** de 10/01 a 07/03, junto com o começo da temporada 2027 (não é entressafra). Têm time do jogo o Paulistão, o Carioca, o Mineiro, o Gauchão, o Paranaense, o Baiano, o Catarinense e o Paraense; com os 4 times de 2027, também o Goiano e o Cearense, só semifinal e final (Goiás e Ceará não estão no jogo). A lista da semana (segundas de 04/01 a 01/03/2027) sai do Chat; o Kauê cadastra. Título: o nome curto do estadual, sem patrocinador ("Paulistão", "Carioca", "Gauchão"), e a fase quando houver ("Semifinal", "Final · ida").
- **Como uma rodada de um jogo só:** abre ao ser cadastrado, fecha no início (hora do servidor), fica escondido até lá; porcentagem da torcida depois do início, com o mesmo mínimo; mesma tabela (10, 7, 5, 0); pontos ×2 na torcida, na semana do início do jogo e por fora do teto diário; 1 partida na Carreira; respeita o modo ensaio. Soma no ranking da semana e do mês e tem ranking da própria rodada; **não** entra no Palpiteiro do Brasileirão. **Sem jogo da certeza.**
- **Placar:** vale o do tempo normal, com os acréscimos. Aviso curto na tela do jogo: "Vale o placar dos 90 minutos. Prorrogação e pênaltis não contam."
- **Time de fora** (Toluca, PSG): só o nome, numa faixa neutra, sem as cores do clube e sem escudo. Os 20 seguem com a faixa de placar de sempre. Qualquer torcida palpita; os pontos vão para a torcida de quem palpitou.
- **Título** na tela e no card: competição e, se houver, a fase, sem patrocinador ("Final da Copa do Brasil", "Copa Intercontinental · Quartas"). O minigame continua "Palpite da Rodada".
- **Home:** o especial em foco aparece como uma rodada ("Final da Copa do Brasil · fecha em 2 dias", "Palpite salvo ✓"); o "Jogar agora" segue a regra de sempre. Nenhum aviso novo na central de avisos nem no push.
- **Adiado:** o Kauê troca o horário e o palpite reabre até o novo início. **Não disputado:** o Kauê anula, sem pontos.
- **Narrador:** as frases da seção 9 do `narrador.md`; com time de fora, a frase não usa o artigo dele.

### No `#admin` (seção "Jogos especiais")
- Criar: competição (até 40 caracteres), fase (opcional, até 40), mandante e visitante (um time do jogo ou "time de fora" com o nome, até 30), dia e hora de Brasília. Pelo menos um lado é um time do jogo; o time de fora não pode ser um time do jogo escrito à mão.
- Editar até o início (os times, só sem palpite); depois do início, só o horário (jogo adiado). Anulado e depois remarcado: salvar o horário novo desfaz a anulação. Apagar só sem palpite; com palpite, anular. O mesmo jogo (mesmos times, início a menos de 12 h) não entra duas vezes; horário até 400 dias à frente. Confirmar e corrigir o placar como nas rodadas, com o mesmo cálculo e as mesmas garantias contra pontos em dobro.
- **Ordem da tela (20/12/2026):** Sincronização, **Esperando o placar** (todo jogo que já começou e não foi confirmado nem anulado, especial ou de rodada, do mais antigo ao mais novo, com os mesmos botões; ficam de fora as rodadas 32 a 37 de 2026; sem nenhum, "Nenhum placar esperando."), Placares da rodada e Jogos especiais. Rodada toda confirmada (ou anulada) vira uma linha, "38ª rodada de 2026: 10 de 10 confirmados", com "Ver os jogos" para abrir os cartões; rodada com jogo por confirmar abre como antes. O selo do especial sem placar diz "Aberto" antes do início, "Rolando" até 3 horas depois e, daí em diante, "Esperando o placar". Regras puras em `src/telas/adminEspeciais.ts`.
- O texto livre aceita só letras, números, espaço e pontuação simples (`. , ' ( ) / : º ª · -`); recusa as palavras proibidas (seção 3 do `jogo.md`, mais "valendo", "prêmio" e "lucro"), também com acento ou letra disfarçada; recusa "bet" dentro de qualquer palavra, para o nome de casa de aposta não entrar como patrocinador ("Betano", "Superbet", "bet365"; por isso "Real Betis" tem de ser escrito de outro jeito); e sai sempre escapado na tela e no card.

### Linha vermelha: nada que pareça aposta
- **Aviso fixo** no topo da tela e no card: **"Aqui é só resenha: sem aposta, sem dinheiro, sem prêmio em dinheiro. Nunca."**
- Palavras proibidas em todo o jogo: aposta, apostar, bet, odd, cotação, banca, bolão valendo, "green", "red". Só duas exceções nomeiam a aposta para negá-la: o aviso fixo e os Termos (`src/dados/termos.md`).
- Nenhum anúncio, link ou patrocínio de casa de aposta; se um dia houver anúncio, a categoria apostas fica bloqueada.

## Como está no código
- Lógica pura: `src/jogo/crava.ts` (`PESO_TORCIDA` 2, `TETO_RODADA` 300, `GOLS_MAX` 9, o número da rodada com o ano), `cravaTela.ts`, `cardCrava.ts`, `footballData.ts`.
- **O ano** (`20261201200000_palpite_2027.sql`): a chave `rodadas.numero` leva o ano de 2027 em diante. 2026 fica de 32 a 38; 2027 é 2701 a 2738; 2028, 2801 a 2838 (`numeroDaRodada`, `anoDaRodada` e `rodadaDoAno` no `crava.ts`; colunas calculadas `ano` e `rodada_do_ano` em `rodadas`). `jogos`, `certezas` e `crava_pontos` apontam para essa chave, então cada linha já é do seu ano e a trava contra pontos em dobro separa os anos sozinha. `resultados_temporada` tem a coluna `ano`. `crava_totais`, `ranking_crava` e `minha_posicao_crava` recebem `p_ano` para o Palpiteiro do Brasileirão.
- **Sincronização:** busca o ano de `config_crava.ano_brasileirao` (na virada, troca-se o valor, sem código novo) e os anos anteriores que ainda têm jogo adiado sem placar; cria as rodadas do ano que faltarem e descarta partida que a API devolver de outra temporada. Em 2026 só as rodadas 32 a 38; de 2027 em diante, 1 a 38. No máximo uma sincronização a cada 2 minutos, e nunca mexe em placar confirmado. No `#admin`, a seção da sincronização avisa se em 20/01 a API ainda não trouxe a 1ª rodada do ano. Fora de temporada, quando a única falha é a API responder 404 para o ano da configuração, a 1ª rodada desse ano não começou e ainda não é 20/01, a seção fica calma, sem alerta: "A API ainda não tem a temporada 2027. É o esperado até janeiro; os jogos especiais não dependem dela." Qualquer outra falha segue com o alerta.
- Calendário e placares vêm do football-data.org (plano grátis cobre a Série A, com placar atrasado, o que serve). A chave da API é segredo da função no servidor, nunca no front-end nem no repositório; o plano permite 10 chamadas por minuto, então só o servidor consulta (poucas vezes por rodada) e guarda os jogos no banco.
- **Painel do administrador:** `#admin`, login por e-mail, só para quem está na tabela de administradores (o Kauê). Ele confirma ou corrige o placar; os pontos só são distribuídos na confirmação.
- **Ranking da semana:** somam os jogos especiais e as rodadas do Brasileirão com número a partir de `config_crava.valendo_desde_rodada` (32: a 32ª de 2026 em diante, com todos os anos seguintes). Modo ensaio (nada soma, nem o especial): 9999.
- **Jogos especiais** (`20261111000000_jogos_especiais.sql`): cada um é uma linha de `rodadas` com `especial` e número de 1001 a 2700 (sequência `rodadas_especiais`), com um jogo só. `jogos` ganhou `competicao`, `fase`, `mandante_fora` e `visitante_fora` (o `mandante_id`/`visitante_id` fica vazio só do lado de fora); a trava `jogo_conferir_formato` garante título, um jogo, nenhum `api_id` (a sincronização nunca toca), pelo menos um time do jogo e texto simples sem palavra proibida (`texto_livre_valido` e `texto_sem_aposta`, de `20261129200000_texto_livre_especial.sql`). `certeza_aberta` recusa o especial; o Palpiteiro do Brasileirão (`crava_totais` sem rodada) deixa ele de fora; em `pontos_semana`, o especial soma sempre que não for modo ensaio. Criar, editar e apagar: `especial_criar`, `especial_editar` e `especial_apagar`, só da chave secreta, pela função `jogos-especiais` (confere `administradores`); confirmar, corrigir e anular: `confirmar-placar`. Na tela: `src/jogo/cravaTela.ts` (rodada em foco, título) e `statusJogos.ts`; no `#admin`, `src/telas/adminEspeciais.ts`.

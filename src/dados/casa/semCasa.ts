// Clubes que ainda não têm página na Casa do [time]: não aparecem na grade nem abrem #casa/<id>.
// Hoje todos os clubes do jogo têm página. Clube novo entra aqui até a página chegar; no dia, basta tirar o id desta lista
// (e pôr as linhas do clube nos CSVs de dados/casa/). O validador de scripts/casa lê este arquivo.

export const SEM_CASA_AINDA: readonly string[] = [];

/** O clube tem página na Casa? (Quem não é clube, como "outro", também não.) */
export const temCasa = (id: string | null | undefined): boolean => !!id && id !== 'outro' && !SEM_CASA_AINDA.includes(id);

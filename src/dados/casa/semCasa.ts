// Clubes que ainda não têm página na Casa do [time]: não aparecem na grade nem abrem #casa/<id>.
// As páginas vêm em janeiro de 2027. No dia em que a página chegar, basta tirar o id desta lista
// (e pôr as linhas do clube nos CSVs de dados/casa/). O validador de scripts/casa lê este arquivo.

export const SEM_CASA_AINDA: readonly string[] = ['novorizontino', 'juventude', 'vila-nova', 'fortaleza'];

/** O clube tem página na Casa? (Quem não é clube, como "outro", também não.) */
export const temCasa = (id: string | null | undefined): boolean => !!id && id !== 'outro' && !SEM_CASA_AINDA.includes(id);

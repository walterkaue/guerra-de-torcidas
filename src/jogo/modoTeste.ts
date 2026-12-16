// Aparelho de teste: abrir o jogo uma vez com `?teste` marca este aparelho (gdt:prefs) e a contagem de uso deixa de
// contar o que ele faz (servidor/funilEnvio.ts). `?teste=nao` desmarca. Só vale para a contagem: o torcedor e as
// partidas continuam iguais aos de qualquer pessoa. Puro: sem DOM.

/** O que o link pede: true marca, false desmarca, null não muda nada. */
export function testeDoLink(busca: string): boolean | null {
  const v = new URLSearchParams(busca).get('teste');
  if (v === '' || v === 'sim') return true;
  return v === 'nao' ? false : null;
}

/** O endereço sem o `?teste`, com o resto escrito como veio (parâmetros sem valor incluídos). */
export function semTeste(busca: string): string {
  const resto = busca
    .replace(/^\?/, '')
    .split('&')
    .filter((p) => p && !/^teste(=|$)/.test(p));
  return resto.length ? `?${resto.join('&')}` : '';
}

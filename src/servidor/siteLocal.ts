/** A página roda no computador de quem desenvolve (localhost, 127.0.0.1, [::1] ou *.localhost)? Funil e registro de erros só mandam no site publicado. */
export function emSiteLocal(): boolean {
  const h = (typeof location === 'undefined' ? '' : location.hostname).toLowerCase();
  return h === 'localhost' || h === '127.0.0.1' || h === '[::1]' || h === '::1' || h.endsWith('.localhost');
}

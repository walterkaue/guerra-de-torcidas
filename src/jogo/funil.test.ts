import { describe, expect, it } from 'vitest';
import { chaveDoLimite, conferirEvento, conferirLote, impressaoDoX1, MAX_POR_ENVIO, ONDES, ORIGENS, origemDoLink, semOrigem } from './funil';

describe('lista fechada do funil', () => {
  it.each([
    { ev: 'compartilhou', tipo: 'x1_penaltis', meio: 'grupo', x1: 'abcd2345' },
    { ev: 'compartilhou', tipo: 'medalha', meio: 'stories' },
    { ev: 'compartilhou', tipo: 'resultado', meio: 'emoji', jogo: 'time_do_dia' },
    { ev: 'abriu', tipo: 'x1_lances', x1: 'abcd2345' },
    { ev: 'abriu', tipo: 'disputa' },
    { ev: 'aceitou', tipo: 'x1_prova', x1: 'abcd2345' },
    { ev: 'primeiro_chute', tipo: 'x1_penaltis', x1: 'abcd2345' },
    { ev: 'terminou', tipo: 'x1_lances', x1: 'abcd2345' },
    { ev: 'revanche', tipo: 'x1_prova', x1: 'abcd2345' },
    { ev: 'desistiu', tipo: 'triagem' },
    { ev: 'desistiu', tipo: 'escolha_time', x1: 'abcd2345' },
    { ev: 'voltou', tipo: 'partida', jogo: 'lances' },
    { ev: 'chegou', tipo: 'tiktok' },
    { ev: 'chegou', tipo: 'whatsapp' },
    { ev: 'entrou', tipo: 'instagram' },
    { ev: 'chegou', tipo: 'portal' },
    { ev: 'entrou', tipo: 'imprensa' },
    { ev: 'chegou', tipo: 'instagram', meio: 'bio' },
    { ev: 'chegou', tipo: 'youtube', meio: 'comentario' },
    { ev: 'chegou', tipo: 'youtube', meio: 'descricao' },
    { ev: 'entrou', tipo: 'instagram', meio: 'pagina' },
    { ev: 'chegou', tipo: 'whatsapp', meio: 'grupo' },
    { ev: 'chegou', tipo: 'instagram', meio: 'stories' },
    { ev: 'entrou', tipo: 'instagram', meio: 'mensagem' },
  ])('aceita %o', (e) => {
    expect(conferirEvento(e)).not.toBeNull();
  });

  it.each([
    ['evento fora da lista', { ev: 'gerou', tipo: 'x1_penaltis', x1: 'abcd2345' }],
    ['X1 sem código', { ev: 'compartilhou', tipo: 'x1_penaltis', meio: 'link' }],
    ['código em tipo sem X1', { ev: 'compartilhou', tipo: 'medalha', meio: 'link', x1: 'abcd2345' }],
    ['meio fora da lista', { ev: 'compartilhou', tipo: 'medalha', meio: 'sms' }],
    ['resultado sem jogo', { ev: 'compartilhou', tipo: 'resultado', meio: 'card' }],
    ['jogo onde não cabe', { ev: 'compartilhou', tipo: 'card', meio: 'card', jogo: 'prova' }],
    ['código mal formado', { ev: 'aceitou', tipo: 'x1_prova', x1: 'ABCD-234' }],
    ['aceite sem X1', { ev: 'aceitou', tipo: 'lance' }],
    ['partida sem jogo', { ev: 'desistiu', tipo: 'partida' }],
    ['campo a mais', { ev: 'desistiu', tipo: 'triagem', torcedor: 'x' }],
    ['meio na desistência', { ev: 'desistiu', tipo: 'triagem', meio: 'grupo' }],
    ['origem fora da lista', { ev: 'chegou', tipo: 'orkut' }],
    ['origem com código de desafio', { ev: 'chegou', tipo: 'tiktok', x1: 'abcd2345' }],
    ['origem com meio de compartilhar', { ev: 'entrou', tipo: 'youtube', meio: 'link' }],
    ['origem com a letra do link em vez do nome do por onde', { ev: 'chegou', tipo: 'instagram', meio: 'b' }],
    ['origem com por onde vazio', { ev: 'chegou', tipo: 'instagram', meio: '' }],
    ['origem com por onde fora da lista', { ev: 'chegou', tipo: 'instagram', meio: 'reels' }],
    ['origem com nome de post ou de campanha', { ev: 'chegou', tipo: 'instagram', meio: 'bio', post: 'natal' }],
    ['por onde em evento que não é de origem', { ev: 'abriu', tipo: 'lance', meio: 'bio' }],
    ['origem com jogo', { ev: 'entrou', tipo: 'youtube', jogo: 'prova' }],
    ['chegou com o código do link em vez do nome', { ev: 'chegou', tipo: 'tt' }],
    ['não é objeto', 'desistiu'],
  ])('recusa: %s', (_, e) => {
    expect(conferirEvento(e)).toBeNull();
  });

  it('passa ao formato do banco, com vazio no lugar do que falta', () => {
    expect(conferirEvento({ ev: 'desistiu', tipo: 'partida', jogo: 'prova' })).toEqual({
      evento: 'desistiu',
      tipo: 'partida',
      meio: '',
      jogo: 'prova',
      x1: null,
    });
  });

  it('a origem com por onde vai ao banco com a rede no tipo e o por onde no meio', () => {
    expect(conferirEvento({ ev: 'chegou', tipo: 'instagram', meio: 'bio' })).toEqual({ evento: 'chegou', tipo: 'instagram', meio: 'bio', jogo: '', x1: null });
    expect(conferirEvento({ ev: 'entrou', tipo: 'instagram' })).toEqual({ evento: 'entrou', tipo: 'instagram', meio: '', jogo: '', x1: null });
  });

  it('lote: descarta o que está errado e corta no máximo por envio', () => {
    const certo = { ev: 'abriu', tipo: 'lance' };
    expect(conferirLote([certo, { ev: 'x' }, certo])).toHaveLength(2);
    expect(conferirLote(Array(MAX_POR_ENVIO + 5).fill(certo))).toHaveLength(MAX_POR_ENVIO);
    expect(conferirLote({ e: [certo] })).toEqual([]);
  });
});

describe('impressões', () => {
  it('a do X1 é fixa para o mesmo código e segredo, e muda com qualquer um dos dois', async () => {
    const a = await impressaoDoX1('abcd2345', 's1');
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(await impressaoDoX1('abcd2345', 's1')).toBe(a);
    expect(await impressaoDoX1('abcd2346', 's1')).not.toBe(a);
    expect(await impressaoDoX1('abcd2345', 's2')).not.toBe(a);
  });

  it('a do limite separa sessão de IP e não se confunde com a do X1', async () => {
    const sessao = await chaveDoLimite({ sessao: 'abcd2345' }, 's1');
    const ip = await chaveDoLimite({ ip: 'abcd2345' }, 's1');
    expect(sessao).toMatch(/^[0-9a-f]{32}$/);
    expect(sessao).not.toBe(ip);
    expect(sessao).not.toBe(await impressaoDoX1('abcd2345', 's1'));
  });
});

describe('origem do link (?de=)', () => {
  it.each([
    ['?de=tt', 'tiktok'],
    ['?de=ig', 'instagram'],
    ['?de=yt', 'youtube'],
    ['?de=wa', 'whatsapp'],
    ['?de=fb', 'facebook'],
    ['?de=pt', 'portal'],
    ['?de=im', 'imprensa'],
    ['?d=abcd2345&de=ig', 'instagram'],
    ['?de=tt&time=flamengo', 'tiktok'],
  ])('%s vem de %s, sem por onde', (busca, tipo) => {
    expect(origemDoLink(busca)).toStrictEqual({ tipo });
  });

  it.each([
    ['?de=igb', 'instagram', 'bio'],
    ['?de=ytc', 'youtube', 'comentario'],
    ['?de=ytd', 'youtube', 'descricao'],
    ['?de=igp', 'instagram', 'pagina'],
    ['?de=wag', 'whatsapp', 'grupo'],
    ['?de=igs', 'instagram', 'stories'],
    ['?de=igm', 'instagram', 'mensagem'],
    ['?de=ttb', 'tiktok', 'bio'],
    ['?de=fbg', 'facebook', 'grupo'],
    ['?time=bahia&de=igp', 'instagram', 'pagina'],
    ['?time=bahia&de=ytc', 'youtube', 'comentario'],
  ])('%s vem de %s, por %s', (busca, tipo, meio) => {
    expect(origemDoLink(busca)).toStrictEqual({ tipo, meio });
  });

  it.each([
    '',
    '?de=',
    '?de=TT',
    '?de=tiktok',
    '?de=xx',
    '?de=tt%20',
    '?origem=tt',
    '?de=zz&de=ig',
    '?de=i',
    '?de=b',
    '?de=igx',
    '?de=igB',
    '?de=IGB',
    '?de=igbb',
    '?de=xxb',
    '?de=ig%62',
    '?de=ig-b',
    '?de=igb-natal',
    '?de=constructor',
    '?de=ig__proto__',
  ])('ignora %j em silêncio', (busca) => {
    expect(origemDoLink(busca)).toBeNull();
  });

  it('o link nunca passa de três letras e só leva palavra da lista fechada: nada identifica pessoa, post ou campanha', () => {
    const letras = 'abcdefghijklmnopqrstuvwxyz'.split('');
    const validos: string[] = [];
    for (const a of letras) for (const b of letras) for (const c of ['', ...letras]) {
      const o = origemDoLink(`?de=${a}${b}${c}`);
      if (!o) continue;
      validos.push(`${a}${b}${c}`);
      expect(ORIGENS).toContain(o.tipo);
      if (o.meio !== undefined) expect(ONDES).toContain(o.meio);
      expect(Object.keys(o).every((k) => k === 'tipo' || k === 'meio')).toBe(true);
    }
    // 7 redes, cada uma sozinha ou com uma das 7 letras de por onde.
    expect(validos).toHaveLength(7 * 8);
    expect(origemDoLink('?de=igb&time=flamengo&d=abcd2345')).toStrictEqual({ tipo: 'instagram', meio: 'bio' });
  });

  it('tira o ?de= do endereço e deixa o resto como está', () => {
    expect(semOrigem('?de=tt')).toBe('');
    expect(semOrigem('?de=igb')).toBe('');
    expect(semOrigem('?d=abcd2345&de=ig')).toBe('?d=abcd2345');
    expect(semOrigem('?time=bahia&de=igp')).toBe('?time=bahia');
    expect(semOrigem('?de=xx&time=flamengo')).toBe('?time=flamengo');
    expect(semOrigem('?time=flamengo')).toBe('?time=flamengo');
    expect(semOrigem('')).toBe('');
  });
});

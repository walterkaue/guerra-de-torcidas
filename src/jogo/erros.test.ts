import { describe, expect, it } from 'vitest';
import {
  MAX_MENSAGEM,
  chaveDoLimiteErro,
  conferirErro,
  deveIgnorar,
  limparMensagem,
  motivoDoErro,
  nomeDaTela,
  versaoDoScript,
} from './erros';

describe('limparMensagem', () => {
  it('corta em 300 caracteres e deixa uma linha só', () => {
    expect(limparMensagem('a'.repeat(1000))).toHaveLength(MAX_MENSAGEM);
    expect(limparMensagem('linha 1\n  linha 2\t\r\nfim')).toBe('linha 1 linha 2 fim');
    // Sem partir emoji no meio.
    expect(Array.from(limparMensagem('😀'.repeat(400)))).toHaveLength(MAX_MENSAGEM);
  });

  it('URL vira só o nome do arquivo do jogo, sem consulta, linha e coluna', () => {
    expect(limparMensagem('Failed to fetch dynamically imported module: https://torcida.kauewalter.com.br/assets/partida-Bx9kQ2aZ.js')).toBe(
      'Failed to fetch dynamically imported module: partida-Bx9kQ2aZ.js',
    );
    expect(limparMensagem('em https://torcida.kauewalter.com.br/assets/lancesPartida-Bx9kQ2aZ.js?v=1:12:345')).toBe('em lancesPartida-Bx9kQ2aZ.js');
    expect(limparMensagem('falhou https://exemplo.com/perfil?apelido=Ze#x')).toBe('falhou <url>');
    expect(limparMensagem('chrome-extension://abcdef/content.js quebrou')).toBe('content.js quebrou');
    expect(limparMensagem('blob:https://torcida/123-abc e data:image/png;base64,AAA')).toBe('<url> e <url>');
  });

  it('tira caminho local, e-mail, id, token, código e número longo', () => {
    expect(limparMensagem('em C:\\Users\\kaue\\app.js')).toBe('em <caminho>');
    expect(limparMensagem('em /Users/kaue/app.js e /home/ze/x')).toBe('em <caminho> e <caminho>');
    expect(limparMensagem('conta ze.silva+1@gmail.com')).toBe('conta <email>');
    expect(limparMensagem('torcedor 0f8b2c1e-1234-4abc-8def-0123456789ab sumiu')).toBe('torcedor <id> sumiu');
    expect(limparMensagem('jwt eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0.abc')).toBe('jwt <token>.<token>.abc');
    expect(limparMensagem('desafio ab12cd34 não achado')).toBe('desafio <codigo> não achado');
    expect(limparMensagem('código K7M2P9QX')).toBe('código <codigo>');
    expect(limparMensagem('liga (11) 98765-4321 ou 123.456.789-00')).toBe('liga (<n> ou <n>');
  });

  it('pega também código só de letras, chave, Bearer, JWT curto, consulta sem esquema e IP', () => {
    expect(limparMensagem('codigo K7MQPZXW')).toBe('codigo <codigo>');
    expect(limparMensagem('entrou com ABCDEFGH')).toBe('entrou com <codigo>');
    expect(limparMensagem('desafio abcdefgh vencido')).toBe('desafio <codigo> vencido');
    expect(limparMensagem('?d=abcdefgh e d:qwertyui')).toBe('?d=<codigo> e d:<codigo>');
    expect(limparMensagem('desafio_ab12cd34')).toBe('desafio_<codigo>');
    expect(limparMensagem('GET /functions/v1/x?codigo=abcdefgh 404')).toBe('GET /functions/v1/x 404');
    expect(limparMensagem('chave sb_publishable_AbCdEfGhIj vazou')).toBe('chave <chave> vazou');
    expect(limparMensagem('Bearer abcdefghijklmnopqrstuvwxyz')).toBe('Bearer <token>');
    expect(limparMensagem('payload eyJzdWIiOiIxIn0')).toBe('payload <token>');
    expect(limparMensagem('token AbCdEfGhIjKlMnOpQrStUvWxYz')).toBe('token <token>');
    expect(limparMensagem('ze@localhost, ze%40x.com e ç@ex.com')).toBe('<email>, <email> e <email>');
    expect(limparMensagem('de 203.0.113.9 e 2001:db8::1 e fe80:0:0:0:1:2:3:4')).toBe('de <ip> e <ip> e <ip>');
  });

  it('não engole palavra comum de 8 letras nem a linha e coluna', () => {
    expect(limparMensagem('Failed to fetch dynamically imported module')).toBe('Failed to fetch dynamically imported module');
    expect(limparMensagem('TypeError: property undefined at 12:34')).toBe('TypeError: property undefined at 12:34');
  });

  it('deixa a mensagem comum como está', () => {
    const m = "Cannot read properties of undefined (reading 'gols')";
    expect(limparMensagem(m)).toBe(m);
    expect(limparMensagem('undefined is not an object (evaluating "a.b")')).toBe('undefined is not an object (evaluating "a.b")');
    expect(limparMensagem('erro na linha 12:345, versão 1.2.3')).toBe('erro na linha 12:345, versão 1.2.3');
    expect(limparMensagem('index-AbC12345.js falhou')).toBe('index-AbC12345.js falhou');
  });

  it('rodar duas vezes dá o mesmo (a função limpa de novo o que o celular já limpou)', () => {
    const sujo = 'x https://a.com/assets/p-AbC12345.js:1:2 ze@x.com ab12cd34 (11) 98765-4321 eyJhbGciOiJIUzI1NiJ9 /a?b=c 1.2.3.4 ABCDEFGH';
    const uma = limparMensagem(sujo);
    expect(limparMensagem(uma)).toBe(uma);
  });

  it('aceita o que não é texto', () => {
    expect(limparMensagem(undefined)).toBe('');
    expect(limparMensagem(null)).toBe('');
    expect(limparMensagem(42)).toBe('42');
  });
});

describe('nomeDaTela', () => {
  it('fica com o nome da rota do jogo; antes da 1ª tela, "carregando"; fora do formato, "outra"', () => {
    expect(nomeDaTela('lances')).toBe('lances');
    expect(nomeDaTela('provaResultado')).toBe('provaResultado');
    expect(nomeDaTela(null)).toBe('carregando');
    expect(nomeDaTela('')).toBe('carregando');
    expect(nomeDaTela('lance/abc')).toBe('outra');
    expect(nomeDaTela('ze@x.com')).toBe('outra');
    expect(nomeDaTela('a'.repeat(40))).toBe('outra');
  });
});

describe('versaoDoScript', () => {
  it('lê o hash do index-*.js', () => {
    expect(versaoDoScript('https://torcida.kauewalter.com.br/assets/index-Bx9kQ2aZ.js')).toBe('Bx9kQ2aZ');
    expect(versaoDoScript('/assets/index-a_b-c.js?v=2')).toBe('a_b-c');
    expect(versaoDoScript('/src/main.ts')).toBe('desconhecida');
    expect(versaoDoScript(undefined)).toBe('desconhecida');
  });
});

describe('motivoDoErro', () => {
  it('só o código que o erro traz, no formato dos do servidor', () => {
    expect(motivoDoErro({ codigo: 'sem_sessao' })).toBe('sem_sessao');
    expect(motivoDoErro({ codigo: 'Ze Silva' })).toBe('');
    expect(motivoDoErro(new TypeError('Failed to fetch'))).toBe('');
    expect(motivoDoErro(null)).toBe('');
  });
});

describe('deveIgnorar', () => {
  const site = 'https://torcida.kauewalter.com.br';
  it('ignora Script error., mensagem vazia e arquivo de fora do jogo', () => {
    expect(deveIgnorar('Script error.', '', site)).toBe(true);
    expect(deveIgnorar('  ', undefined, site)).toBe(true);
    expect(deveIgnorar('x', 'chrome-extension://abc/c.js', site)).toBe(true);
    expect(deveIgnorar('x', 'https://torcida.kauewalter.com.br.mal.com/a.js', site)).toBe(true);
    expect(deveIgnorar('x', `${site}/assets/index-A.js`, site)).toBe(false);
    expect(deveIgnorar('x', '', site)).toBe(false);
  });
});

describe('conferirErro', () => {
  const bom = { mensagem: 'quebrou em ze@x.com', tela: 'provaResultado', versao: 'Bx9kQ2aZ', qualidade: 'leve', motivo: 'rede', tipo: 'erro' };
  it('aceita o formato e limpa a mensagem de novo', () => {
    expect(conferirErro(bom)).toEqual({ ...bom, mensagem: 'quebrou em <email>' });
    expect(conferirErro({ ...bom, qualidade: undefined, motivo: undefined })).toMatchObject({ qualidade: '', motivo: '' });
  });
  it('recusa o que está fora', () => {
    expect(conferirErro(null)).toBeNull();
    expect(conferirErro([bom])).toBeNull();
    expect(conferirErro({ ...bom, mensagem: '' })).toBeNull();
    expect(conferirErro({ ...bom, tela: 'lance/abc' })).toBeNull();
    expect(conferirErro({ ...bom, versao: 'x'.repeat(17) })).toBeNull();
    expect(conferirErro({ ...bom, qualidade: 'ultra' })).toBeNull();
    expect(conferirErro({ ...bom, motivo: 'tem espaço' })).toBeNull();
    expect(conferirErro({ ...bom, tipo: 'outro' })).toBeNull();
  });
  it('corta a mensagem longa em vez de recusar', () => {
    expect(conferirErro({ ...bom, mensagem: 'a'.repeat(5000) })?.mensagem).toHaveLength(MAX_MENSAGEM);
  });
});

describe('chaveDoLimiteErro', () => {
  it('32 hexadecimais, diferente para sessão e IP e da chave do funil', async () => {
    const a = await chaveDoLimiteErro({ sessao: 's1' }, 'seg');
    const b = await chaveDoLimiteErro({ ip: 's1' }, 'seg');
    expect(a).toMatch(/^[0-9a-f]{32}$/);
    expect(a).not.toBe(b);
    const { chaveDoLimite } = await import('./funil');
    expect(a).not.toBe(await chaveDoLimite({ sessao: 's1' }, 'seg'));
  });
});

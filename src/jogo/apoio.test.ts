import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { APOIO } from '../config/apoio';
import {
  INTERVALO_APOIO_MS,
  VALIDADE_CONFIRMACAO_MS,
  apoioDisponivel,
  bomMomentoDoDia,
  bomMomentoDosLances,
  confirmacaoValida,
  linkSeguro,
  passouUmaSemana,
} from './apoio';
import { podeVerApoio } from './faixaEtaria';

const ligado = { apoio_ligado: true, linkApoioMensal: 'https://apoia.se/jogo', chavePix: 'jogo@exemplo.com' };

describe('"Sou maior de 18 ou responsável"', () => {
  const agora = 1_800_000_000_000;
  it('vale por 30 dias', () => {
    expect(VALIDADE_CONFIRMACAO_MS).toBe(30 * 24 * 3600 * 1000);
    expect(confirmacaoValida(agora - VALIDADE_CONFIRMACAO_MS + 1, agora)).toBe(true);
    expect(confirmacaoValida(agora - VALIDADE_CONFIRMACAO_MS, agora)).toBe(false);
  });
  it('sem confirmação, com valor estranho ou data no futuro, pergunta de novo', () => {
    expect(confirmacaoValida(null, agora)).toBe(false);
    expect(confirmacaoValida(Number.NaN, agora)).toBe(false);
    expect(confirmacaoValida(agora + 1, agora)).toBe(false);
  });
});

describe('apoioDisponivel', () => {
  it('a configuração do repositório: ligada, só com o Pix (chave aleatória) e sem link mensal', () => {
    expect(APOIO.apoio_ligado).toBe(true);
    expect(APOIO.chavePix).toBe('190d4de3-2637-4115-a965-21e1c1cc361c');
    expect(APOIO.chavePix).not.toMatch(/@/); // chave aleatória: nada de e-mail, CPF ou telefone
    expect(APOIO.linkApoioMensal).toBe('');
    expect(apoioDisponivel(APOIO)).toBe(true);
  });
  it('desligado, nada aparece mesmo com link e Pix preenchidos', () => {
    expect(apoioDisponivel({ ...ligado, apoio_ligado: false })).toBe(false);
  });
  it('ligado com link ou com Pix aparece', () => {
    expect(apoioDisponivel(ligado)).toBe(true);
    expect(apoioDisponivel({ ...ligado, chavePix: '' })).toBe(true);
    expect(apoioDisponivel({ ...ligado, linkApoioMensal: '' })).toBe(true);
  });
  it('ligado mas vazio (ou com link que não é https) não aparece', () => {
    expect(apoioDisponivel({ ...ligado, linkApoioMensal: '', chavePix: '  ' })).toBe(false);
    expect(apoioDisponivel({ ...ligado, linkApoioMensal: 'javascript:alert(1)', chavePix: '' })).toBe(false);
    expect(apoioDisponivel({ ...ligado, linkApoioMensal: 'http://apoia.se/x', chavePix: '' })).toBe(false);
  });
});

describe('linkSeguro', () => {
  it('aceita https e apara espaços', () => {
    expect(linkSeguro('  https://apoia.se/jogo ')).toBe('https://apoia.se/jogo');
  });
  it('recusa o resto', () => {
    expect(linkSeguro('')).toBe('');
    expect(linkSeguro('apoia.se/jogo')).toBe('');
    expect(linkSeguro('https://a b')).toBe('');
  });
});

describe('passouUmaSemana', () => {
  const agora = Date.UTC(2026, 10, 1, 12);
  it('primeira vez pode', () => expect(passouUmaSemana(null, agora)).toBe(true));
  it('antes de 7 dias não', () => expect(passouUmaSemana(agora - INTERVALO_APOIO_MS + 1, agora)).toBe(false));
  it('com 7 dias pode', () => expect(passouUmaSemana(agora - INTERVALO_APOIO_MS, agora)).toBe(true));
  it('lixo ou relógio no futuro não trava', () => {
    expect(passouUmaSemana(NaN, agora)).toBe(true);
    expect(passouUmaSemana(agora + 1000, agora)).toBe(true);
  });
});

describe('bom momento', () => {
  it('lances: vitória que valeu ou recorde', () => {
    expect(bomMomentoDosLances({ venceu: true, valendo: true, novoRecorde: false })).toBe(true);
    expect(bomMomentoDosLances({ venceu: false, valendo: true, novoRecorde: true })).toBe(true);
    expect(bomMomentoDosLances({ venceu: true, valendo: false, novoRecorde: false })).toBe(false);
    expect(bomMomentoDosLances({ venceu: false, valendo: true, novoRecorde: false })).toBe(false);
  });
  it('dia: só acertando', () => {
    expect(bomMomentoDoDia({ acertou: true })).toBe(true);
    expect(bomMomentoDoDia({ acertou: false })).toBe(false);
  });
});

describe('tela do apoio (src/telas/apoio.ts)', () => {
  const tela = readFileSync(fileURLToPath(new URL('../telas/apoio.ts', import.meta.url)), 'utf8');

  it('botão e página só aparecem para quem respondeu 18 ou mais na triagem', () => {
    expect(podeVerApoio('18_mais')).toBe(true);
    for (const f of ['menos_16', '16_17', undefined, null, '']) expect(podeVerApoio(f)).toBe(false);
    // `apoioLiberado` é a única porta: o botão da Home/Conquistas/resultado e a #apoie passam por ela.
    expect(tela).toMatch(/return apoioDisponivel\(CONFIG\) && podeVerApoio\(faixaDoAparelho\(\)\);/);
    expect(tela).toMatch(/return apoioLiberado\(\) \? BOTAO : ''/);
    expect(tela).toMatch(/!apoioLiberado\(\) \|\| !passouUmaSemana/);
    expect(tela).toMatch(/if \(!apoioLiberado\(\)\) \{[\s\S]*?irPara\(\{ tela: 'inicio' \}\);/);
  });

  it('"Sou maior de 18 ou responsável" vem antes da chave', () => {
    const confirma = tela.indexOf('Sou maior de 18 ou responsável');
    const desenha = tela.indexOf('function desenharApoio');
    const chave = tela.indexOf('apoio-chave', desenha);
    expect(confirma).toBeGreaterThan(-1);
    expect(chave).toBeGreaterThan(desenha);
    // a tela de confirmação não mostra chave nem link; só o clique em Confirmar chama desenharApoio
    const telaConfirma = tela.slice(tela.indexOf('export function telaApoio'), desenha);
    expect(telaConfirma).not.toMatch(/apoio-chave|CONFIG\.chavePix|\$\{pix\}/);
    expect(telaConfirma.indexOf('Sou maior de 18 ou responsável')).toBeLessThan(telaConfirma.indexOf('data-acao="confirmar"'));
  });

  it('o Copiar copia a chave configurada e a linha do nome fica logo abaixo dela', () => {
    expect(tela).toMatch(/const pix = chaveLimpa\(CONFIG\.chavePix\);/);
    expect(tela).toMatch(/navigator\.clipboard\.writeText\(pix\)/);
    expect(tela).toMatch(/<code class="apoio-chave">\$\{esc\(pix\)\}<\/code>/);
    expect(tela).toMatch(/O Pix cai na conta do Kauê Sevilhano Walter, que faz o jogo\./);
    expect(tela.indexOf('data-acao="copiar"')).toBeLessThan(tela.indexOf('O Pix cai na conta'));
  });

  it('sem o link do apoio mensal o Pix é "Manda um Pix"; com o link, "Ou manda um Pix"', () => {
    expect(tela).toContain("<p class=\"rotulo\">${link ? 'Ou manda um Pix' : 'Manda um Pix'}</p>");
  });
});

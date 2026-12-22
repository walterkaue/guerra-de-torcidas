import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { avisoDosTermos, DATA_DA_VERSAO, MARCAS_DE_RASCUNHO, termosEmHtml } from './termos';

describe('texto dos termos', () => {
  it('títulos, parágrafos e listas', () => {
    expect(termosEmHtml('# Termos\n\nLinha um\nlinha dois.\n\n## Dados\n- um\n- dois\n\nFim.')).toBe(
      '<h3>Termos</h3><p>Linha um linha dois.</p><h4>Dados</h4><ul><li>um</li><li>dois</li></ul><p>Fim.</p>',
    );
  });

  it('lista numerada mantém a ordem, e mudar de lista fecha a anterior', () => {
    expect(termosEmHtml('1. um\n2. dois\n- três')).toBe('<ol><li>um</li><li>dois</li></ol><ul><li>três</li></ul>');
  });

  it('tabela vira fichas, com o título de cada coluna', () => {
    expect(termosEmHtml('| O quê | Para quê | Precisa? |\n| --- | --- | --- |\n| Time | **Pontos** | Sim |\n\nFim.')).toBe(
      '<dl class="termos-fichas"><div><dt>Time</dt><dd><small>Para quê</small><strong>Pontos</strong></dd><dd><small>Precisa?</small>Sim</dd></div></dl><p>Fim.</p>',
    );
  });

  it('negrito, itálico e links só https ou e-mail', () => {
    expect(termosEmHtml('**forte** e *leve*')).toBe('<p><strong>forte</strong> e <em>leve</em></p>');
    expect(termosEmHtml('[site](https://exemplo.org/a)')).toContain('href="https://exemplo.org/a"');
    expect(termosEmHtml('[mail](mailto:oi@exemplo.org)')).toContain('href="mailto:oi@exemplo.org"');
    expect(termosEmHtml('[x](javascript:alert(1))')).not.toContain('href');
  });

  it('escapa o que não é texto', () => {
    expect(termosEmHtml('<script>alert(1)</script>')).not.toContain('<script');
  });

  const texto = readFileSync(fileURLToPath(new URL('../dados/termos.md', import.meta.url)), 'utf8');

  it('o texto publicado não tem trecho de rascunho', () => {
    expect(texto).not.toMatch(MARCAS_DE_RASCUNHO);
    expect(texto).not.toMatch(/rascunho|advogado/i);
  });

  it('a cópia de segurança está no texto com o mesmo prazo nos dois lugares', () => {
    expect(texto).toMatch(/\*\*Cópia de segurança:\*\*.*apagada sozinha depois de 35 dias\./);
    expect(texto).toMatch(/ainda pode estar na cópia de segurança, e sai dela em até 35 dias\./);
  });

  it('a contagem de uso diz que conta a rede e por onde o link foi, sem guardar quem foi', () => {
    expect(texto).toMatch(
      /Quando o link vem de uma rede social ou de outro site, o jogo conta também, por dia, a rede e por onde o link foi \(perfil, comentário, descrição, página, grupo, Stories ou mensagem\) e quantas pessoas escolheram um time depois de abrir, sem guardar quem foi\./,
    );
    expect(DATA_DA_VERSAO).toBe('22/12/2026');
  });

  it('o texto publicado renderiza por inteiro, com os 12 pontos numerados e as 9 fichas', () => {
    const html = termosEmHtml(texto);
    expect(html.match(/<ol>.*?<\/ol>/)?.[0].match(/<li>/g)).toHaveLength(12);
    expect(html.match(/<dt>/g)).toHaveLength(9);
    expect(html).not.toMatch(/\*\*|\|/);
  });
});

describe('aviso "Os Termos mudaram" na Home', () => {
  it('aparelho que nunca guardou versão guarda a de agora, sem faixa', () => {
    expect(avisoDosTermos(undefined)).toBe('guardar');
    expect(avisoDosTermos('')).toBe('guardar');
  });
  it('mesma versão: nada; versão anterior: faixa até abrir #termos', () => {
    expect(avisoDosTermos(DATA_DA_VERSAO)).toBe('nada');
    expect(avisoDosTermos('31/10/2026', '15/12/2026')).toBe('mostrar');
  });
});

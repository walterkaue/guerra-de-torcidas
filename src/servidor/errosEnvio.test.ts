import { describe, expect, it } from 'vitest';
import { conferirErro } from '../jogo/erros';
import { montar } from './errosEnvio';

describe('envio do registro de erros', () => {
  it('monta só os campos do contrato, com a mensagem limpa e o nome da tela', () => {
    const causa = Object.assign(new Error('x'), { codigo: 'sem_sessao', stack: 'at C:\\Users\\kaue\\a.js:1:2' });
    const e = montar({ tipo: 'promessa', mensagem: 'falhou para ze@x.com em https://a.com/assets/p-Bx9kQ2aZ.js?u=1', erro: causa, tela: 'provaResultado' });
    expect(Object.keys(e).sort()).toEqual(['mensagem', 'motivo', 'qualidade', 'tela', 'tipo', 'versao']);
    expect(e).toMatchObject({ mensagem: 'falhou para <email> em p-Bx9kQ2aZ.js', tela: 'provaResultado', motivo: 'sem_sessao', tipo: 'promessa' });
    // Sem o index-*.js na página (teste, dev), a versão é "desconhecida"; o que sai passa na conferência da função.
    expect(e.versao).toBe('desconhecida');
    expect(conferirErro(e)).toEqual(e);
  });

  it('antes da 1ª tela, "carregando"', () => {
    expect(montar({ tipo: 'erro', mensagem: 'boom', erro: null, tela: null }).tela).toBe('carregando');
  });
});

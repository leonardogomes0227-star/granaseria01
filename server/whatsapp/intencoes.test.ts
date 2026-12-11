import { describe, expect, it } from 'vitest';
import { intencao, semSaudacao } from './intencoes';

const tipo = (t: string) => { const r = intencao(t); if (!r) return null; const tx = r.out.map((o) => ('text' in o ? o.text : '')).join(' '); return tx.includes('Planos do Grana') ? 'planos' : tx.includes('É só escrever o gasto') ? 'anotar' : tx.includes('dinheiro que entrou') ? 'entrada' : tx.includes('Bem-vindo') ? 'comecar' : tx.includes('cancelar ou pedir reembolso') ? 'cancelar' : tx.includes('Registrei o seu pedido') ? 'pedido' : tx.includes('quem responde sou eu') ? 'suporte' : 'outro'; };

describe('frases do dia a dia que antes viravam "Não entendi"', () => {
  it('as mensagens que o próprio site manda', () => {
    expect(tipo('Oi! Quero anotar meus gastos por aqui.')).toBe('anotar');
    expect(tipo('Oi! Quero assinar o plano anual da Grana Séria.')).toBe('planos');
    expect(tipo('Oi! Quero assinar o plano mensal da Grana Séria.')).toBe('planos');
    expect(tipo('Oi! Acabei de assinar o Grana Séria e quero ajuda para começar.')).toBe('comecar');
  });
  it('perguntas comuns', () => {
    expect(tipo('como anoto uma entrada')).toBe('entrada');
    expect(tipo('como anotar um gasto')).toBe('anotar');
    expect(tipo('quanto custa o app')).toBe('planos');
    expect(tipo('cancelar assinatura')).toBe('cancelar');
    expect(tipo('quero reembolso')).toBe('cancelar');
    expect(tipo('falar com atendente')).toBe('suporte');
    expect(tipo('ajuda: paguei e não recebi o acesso')).toBe('pedido');
    const outro = intencao('paguei com outro email');
    const textoOutro = outro?.out.map((o) => ('text' in o ? o.text : '')).join(' ') ?? '';
    expect(textoOutro).toMatch(/não libero/);
    expect(textoOutro).toMatch(/comprovante/);
    expect(textoOutro).not.toMatch(/liberei|acesso liberado|já está liberado/i);
    expect(outro?.evento).toBe('feedback:note:suporte');
    expect(intencao('ajuda: paguei e não recebi o acesso')?.evento).toBe('feedback:note:suporte');
  });
  it('não rouba o que já funciona', () => {
    for (const f of ['assinaturas', 'meu plano', 'plano', 'contas', 'gastei 35 no mercado', 'recebi 2500 de salário', 'ajuda', 'menu', 'oi', 'quanto posso gastar hoje', 'paguei o aluguel']) expect(tipo(f), f).toBeNull();
    expect(semSaudacao('Oi! Quero anotar meus gastos por aqui.')).toBe('quero anotar meus gastos');
  });
});

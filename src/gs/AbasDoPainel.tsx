import { useEffect, useRef } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { painelDaTela } from './abasDoPainel';
import { tocar } from './sons';
import { useEstado } from './store';

/** No modo simples, cada painel mostra só as abas essenciais. */
const ESSENCIAIS: Record<string, string[]> = { contas: ['resumo', 'contas'], dividas: ['quitar', 'atrasos'], gastos: ['resumo', 'lancamentos'] };

/** Faixa de abas do painel (Dívidas: Quitar · Atrasos · Empréstimo · Direitos · Recuperação). Some nas telas sem painel. */
export function AbasDoPainel() {
  const { pathname, search } = useLocation();
  const simples = !useEstado().config.modoCompleto;
  const achou = painelDaTela(pathname, search);
  const lista = useRef<HTMLDivElement>(null);
  const ativaId = achou?.ativa;
  // com muitas abas a faixa rola: deixa a aba atual à vista
  useEffect(() => {
    const el = lista.current?.querySelector<HTMLElement>('a.on');
    const box = lista.current;
    if (el && box) box.scrollTo({ left: Math.max(0, el.offsetLeft - 16), behavior: 'auto' });
  }, [pathname, ativaId]);
  if (!achou) return null;
  const { painel, ativa, sub } = achou;
  const abaAtual = painel.abas.find((a) => a.id === ativa);
  return (
    <nav className="ab-painel" aria-label={`Partes de ${painel.titulo}`}>
      <span className="ab-painel-nome">{painel.titulo}</span>
      <div className="ab-painel-lista" ref={lista}>
        {painel.abas.filter((a) => !simples || !ESSENCIAIS[painel.id] || ESSENCIAIS[painel.id].includes(a.id) || a.id === ativa).map((a) => (
          <Link key={a.id} to={a.rota} className={a.id === ativa ? 'on' : ''} aria-current={a.id === ativa ? 'page' : undefined} onClick={() => tocar('tique')}>{a.rotulo}</Link>
        ))}
      </div>
      {abaAtual?.sub && (
        <div className="ab-painel-sub" role="group" aria-label={`Ferramentas de ${abaAtual.rotulo}`}>
          {abaAtual.sub.map((x) => (
            <Link key={x.id} to={x.rota} className={x.id === sub ? 'on' : ''} aria-current={x.id === sub ? 'page' : undefined} onClick={() => tocar('tique')}>{x.rotulo}</Link>
          ))}
        </div>
      )}
    </nav>
  );
}

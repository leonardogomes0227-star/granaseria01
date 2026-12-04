import { Link, useLocation } from 'react-router-dom';
import { painelDaTela } from './abasDoPainel';
import { tocar } from './sons';

/** Faixa de abas do painel (Dívidas: Quitar · Atrasos · Empréstimo · Direitos · Recuperação). Some nas telas sem painel. */
export function AbasDoPainel() {
  const { pathname } = useLocation();
  const achou = painelDaTela(pathname);
  if (!achou) return null;
  const { painel, ativa } = achou;
  return (
    <nav className="ab-painel" aria-label={`Partes de ${painel.titulo}`}>
      <span className="ab-painel-nome">{painel.titulo}</span>
      <div className="ab-painel-lista">
        {painel.abas.map((a) => (
          <Link key={a.id} to={a.rota} className={a.id === ativa ? 'on' : ''} aria-current={a.id === ativa ? 'page' : undefined} onClick={() => tocar('tique')}>{a.rotulo}</Link>
        ))}
      </div>
    </nav>
  );
}

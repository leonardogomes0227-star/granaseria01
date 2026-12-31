// "Seu próximo passo": o coach no topo do Início. Um passo só, com um botão. Os passos vêm do mesmo motor do "Meu caminho".
import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, Compass } from 'lucide-react';
import { useEstado } from './store';
import { useHoje } from './useHoje';
import { passoAtual, passosDoMes, resumoDosPassos } from './passos';
import { passosDoPlano } from './planoPessoal';
import { useExecutarPasso } from './PassosUI';
import { tocar } from './sons';

export function ProximoPasso() {
  const e = useEstado();
  const hoje = useHoje();
  const { executar, folhas } = useExecutarPasso(hoje);
  const passos = useMemo(() => passosDoPlano(passosDoMes(e, hoje, { comOcultos: false }), e, hoje).visiveis, [e, hoje]);
  const atual = passoAtual(passos);
  const { feitos, total } = resumoDosPassos(passos);
  const depois = passos.filter((p) => p.status === 'pendente' || p.status === 'segurado').length;
  return (
    <section className="rv-proximo" aria-label="Seu próximo passo">
      <span className="rv-proximo-rot"><Compass size={15} aria-hidden="true" /> Seu próximo passo{total > 0 && <em>{feitos} de {total} feitos</em>}</span>
      {atual ? (
        <>
          <b className="rv-proximo-t">{atual.titulo}</b>
          <p className="rv-proximo-d">{atual.detalhe}</p>
          <div className="rv-proximo-acoes">
            {atual.acao.rota && !atual.acao.handler
              ? <Link to={atual.acao.rota} className="rv-ouro" onClick={() => tocar('tique')}>{atual.acao.rotulo} <ArrowRight size={16} aria-hidden="true" /></Link>
              : <button type="button" className="rv-ouro" onClick={() => { tocar('tique'); executar(atual); }}>{atual.acao.rotulo} <ArrowRight size={16} aria-hidden="true" /></button>}
            <Link to="/caminho" className="pv-b2" onClick={() => tocar('tique')}>{depois > 1 ? `Ver os outros ${depois} passos` : depois === 1 ? 'Ver o outro passo' : 'Ver meu caminho'}</Link>
          </div>
        </>
      ) : (
        <>
          <b className="rv-proximo-t"><Check size={18} aria-hidden="true" /> Tudo em dia por agora</b>
          <p className="rv-proximo-d">Nada pendente no seu plano. Veja o caminho até a sua meta.</p>
          <div className="rv-proximo-acoes"><Link to="/caminho" className="pv-b2" onClick={() => tocar('tique')}>Ver meu caminho</Link></div>
        </>
      )}
      {folhas}
    </section>
  );
}

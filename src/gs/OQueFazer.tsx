import { Link } from 'react-router-dom';
import { CreditCard, Landmark, MapPinned, PiggyBank, ShoppingBag, ArrowRight, PieChart, Plus, Wrench, type LucideIcon } from 'lucide-react';
import { abrirAdicionar } from './AdicionarMov';
import { tocar } from './sons';

/* ---------- "O que você quer fazer?": os caminhos principais, escritos como necessidade, em botões grandes ---------- */

type Caminho = { t: string; d: string; Icone: LucideIcon; rota?: string; acao?: () => void };
const CAMINHOS: Caminho[] = [
  { t: 'Anotar um gasto', d: 'Leva 5 segundos', Icone: Plus, acao: () => abrirAdicionar() },
  { t: 'Pagar uma conta', d: 'O que vence e o que pagar primeiro', Icone: CreditCard, rota: '/pagar' },
  { t: 'Sair das dívidas', d: 'Quanto falta e quando fico livre', Icone: Landmark, rota: '/plano/dividas' },
  { t: 'Guardar dinheiro', d: 'Reserva e metas', Icone: PiggyBank, rota: '/guardar' },
  { t: 'Para onde foi meu dinheiro', d: 'Gastos por tipo e por dia', Icone: PieChart, rota: '/gastos' },
  { t: 'Todas as ferramentas', d: 'Separadas pelo que você quer resolver', Icone: Wrench, rota: '/mais' },
];

/** Pede ao Midas a visita guiada (ele mostra onde fica cada coisa). */
export const pedirVisitaGuiada = () => window.dispatchEvent(new CustomEvent('gs:visita-guiada'));

export function OQueFazer() {
  return (
    <section className="rv-precisa rv-card" aria-label="O que você quer fazer?">
      <h2>O que você quer fazer?</h2>
      <div className="rv-precisa-grade">
        {CAMINHOS.map(({ t, d, Icone, rota, acao }) => {
          const dentro = <><i aria-hidden="true"><Icone size={20} /></i><b>{t}</b><small>{d}</small></>;
          return rota
            ? <Link key={t} to={rota} onClick={() => tocar('tique')}>{dentro}</Link>
            : <button key={t} type="button" onClick={() => { tocar('tique'); acao?.(); }}>{dentro}</button>;
        })}
      </div>
      <Link to="/plano/online" className="rv-precisa-online" onClick={() => tocar('tique')}><i aria-hidden="true"><ShoppingBag size={20} /></i><span><b>Compras online</b><small>Quanto você gasta na Shopee, Amazon e outras lojas</small></span><ArrowRight size={18} aria-hidden="true" /></Link>
      <button type="button" className="rv-precisa-guia" onClick={() => { tocar('tique'); pedirVisitaGuiada(); }}><MapPinned size={16} aria-hidden="true" />Me mostra onde fica cada coisa</button>
    </section>
  );
}

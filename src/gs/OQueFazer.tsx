import { Link } from 'react-router-dom';
import { CreditCard, Landmark, MapPinned, PiggyBank, ShoppingBag, PieChart, Wrench, type LucideIcon } from 'lucide-react';
import { tocar } from './sons';
import { areasDoModo, gravarModo, useModo, type AreaModo } from './modoSimples';
import { abrirAdicionar } from './AdicionarMov';

/* ---------- "O que você quer fazer?": os caminhos principais, escritos como necessidade, em botões grandes ---------- */

type Caminho = { t: string; d: string; Icone: LucideIcon; rota?: string; acao?: () => void };
const CAMINHOS: Caminho[] = [
  { t: 'Pagar uma conta', d: 'O que vence e o que pagar primeiro', Icone: CreditCard, rota: '/pagar' },
  { t: 'Sair das dívidas', d: 'Quanto falta e quando fico livre', Icone: Landmark, rota: '/plano/dividas' },
  { t: 'Guardar dinheiro', d: 'Reserva e metas', Icone: PiggyBank, rota: '/guardar' },
  { t: 'Para onde foi meu dinheiro', d: 'Gastos por tipo e por dia', Icone: PieChart, rota: '/gastos' },
  { t: 'Compras online', d: 'Shopee, Amazon e outras lojas', Icone: ShoppingBag, rota: '/plano/online' },
  { t: 'Todas as ferramentas', d: 'Separadas pelo que você quer resolver', Icone: Wrench, rota: '/mais' },
];

/** Pede ao Midas a visita guiada (ele mostra onde fica cada coisa). */
export const pedirVisitaGuiada = () => window.dispatchEvent(new CustomEvent('gs:visita-guiada'));

const AREA_DO_CAMINHO: Record<string, AreaModo> = {
  'Pagar uma conta': 'contas',
  'Sair das dívidas': 'dividas',
  'Guardar dinheiro': 'guardar',
  'Para onde foi meu dinheiro': 'gastos',
  'Compras online': 'gastos',
};

export function OQueFazer() {
  const modo = useModo();
  const areas = areasDoModo(modo);
  const visiveis = areas === 'todas' ? CAMINHOS : CAMINHOS.filter((c) => areas.includes(AREA_DO_CAMINHO[c.t]));
  return (
    <section className="rv-precisa rv-card" aria-label="O que você quer fazer?">
      <h2>O que você quer fazer?</h2>
      <div className="rv-precisa-grade">
        {visiveis.map(({ t, d, Icone, rota, acao }) => {
          const dentro = <><i aria-hidden="true"><Icone size={20} /></i><b>{t}</b><small>{d}</small></>;
          return rota
            ? <Link key={t} to={rota} onClick={() => tocar('tique')}>{dentro}</Link>
            : <button key={t} type="button" onClick={() => { tocar('tique'); acao?.(); }}>{dentro}</button>;
        })}
        {areas !== 'todas' && areas.includes('receitas') && (
          <button type="button" onClick={() => { tocar('tique'); abrirAdicionar({ tipo: 'receita' }); }}>
            <i aria-hidden="true"><PiggyBank size={20} /></i><b>Anotar receita</b><small>Salário ou dinheiro que entrou</small>
          </button>
        )}
        {areas !== 'todas' && (
          <button type="button" onClick={() => { tocar('tique'); gravarModo({ tipo: 'completo' }); }}>
            <i aria-hidden="true"><Wrench size={20} /></i><b>Mostrar tudo</b><small>As outras ferramentas voltam. Nada foi apagado.</small>
          </button>
        )}
      </div>
      <button type="button" className="rv-precisa-guia" onClick={() => { tocar('tique'); pedirVisitaGuiada(); }}><MapPinned size={16} aria-hidden="true" />Me mostra onde fica cada coisa</button>
    </section>
  );
}

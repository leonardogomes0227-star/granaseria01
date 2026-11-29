import { Link } from 'react-router-dom';
import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { Moeda } from '../components/ui/Moeda';
import { waLink } from '../whatsapp';

/* ---------- Depois do pagamento na Cakto: confirma e mostra o próximo passo ---------- */

export function Obrigado() {
  return (
    <section className="ob" aria-label="Pagamento recebido">
      <Moeda tamanho={64} />
      <h1>Pagamento recebido. Bem-vindo ao Grana Séria.</h1>
      <p>Obrigado pela confiança. O seu acesso é liberado em poucos minutos, assim que a confirmação do pagamento chegar.</p>
      <ol>
        <li><Check size={18} aria-hidden="true" /><span><b>Entre com o mesmo WhatsApp ou e-mail</b> que você usou na compra. É assim que o app reconhece o seu acesso.</span></li>
        <li><Check size={18} aria-hidden="true" /><span><b>Informe quanto você ganha.</b> Em 2 minutos você vê quanto pode gastar hoje.</span></li>
        <li><Check size={18} aria-hidden="true" /><span><b>Cadastre as contas do mês.</b> O app avisa antes de vencer e mostra o que pagar primeiro.</span></li>
      </ol>
      <div className="ob-acoes">
        <Link to="/entrar" className="gs-btn cheio">Entrar no app <ArrowRight size={18} aria-hidden="true" /></Link>
        <a href={waLink('Oi! Acabei de assinar o Grana Séria e quero ajuda para começar.')} target="_blank" rel="noopener noreferrer" className="gs-btn sec"><MessageCircle size={18} aria-hidden="true" /> Falar com a gente</a>
      </div>
      <small>Pagou e o acesso não liberou em 1 hora? Fale com a gente pelo WhatsApp, com o comprovante.</small>
    </section>
  );
}

import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { Moeda } from '../components/ui/Moeda';
import { waLink } from '../whatsapp';
import { esquecerAcesso } from './acesso';

/* ---------- Depois do pagamento na Cakto: confirma e mostra o próximo passo ---------- */

export function Obrigado() {
  useEffect(() => { esquecerAcesso(); }, []); // a próxima abertura pergunta de novo e já vê a assinatura
  return (
    <section className="ob" aria-label="Pagamento recebido">
      <Moeda tamanho={64} />
      <h1>Pagamento recebido. Bem-vindo ao Grana Séria.</h1>
      <p>Obrigado pela confiança. Em poucos minutos o seu acesso chega no WhatsApp.</p>
      <ol>
        <li><Check size={18} aria-hidden="true" /><span><b>O seu acesso vai sozinho para o seu WhatsApp</b>, no número que você colocou na compra, assim que o pagamento é confirmado.</span></li>
        <li><Check size={18} aria-hidden="true" /><span><b>Toque no link da mensagem.</b> O app abre já com a sua conta, sem senha.</span></li>
        <li><Check size={18} aria-hidden="true" /><span><b>Informe quanto você ganha.</b> Em 2 minutos você vê quanto pode gastar hoje.</span></li>
        <li><Check size={18} aria-hidden="true" /><span><b>Coloque o app na tela inicial</b>, com ícone, como um aplicativo. <Link to="/instalar">Veja como</Link>.</span></li>
      </ol>
      <div className="ob-acoes">
        <a href={waLink('entrar')} target="_blank" rel="noopener noreferrer" className="gs-btn sec"><MessageCircle size={18} aria-hidden="true" /> Não chegou? Pedir o link no WhatsApp</a>
        <Link to="/conta" className="gs-btn sec">Entrar com o e-mail da compra <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
      <small>A confirmação do pagamento leva alguns minutos. Se o WhatsApp disser que ainda não tem acesso, mande <b>entrar</b> de novo daqui a pouco. Pagou com outro número? Responda lá com o comprovante.</small>
    </section>
  );
}

import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { Moeda } from '../components/ui/Moeda';
import { waLink } from '../whatsapp';
import { suporteLink } from '../config';
import { esquecerAcesso } from './acesso';

/* ---------- Depois do pagamento na Cakto: confirma e mostra o próximo passo ---------- */

export function Obrigado() {
  useEffect(() => { esquecerAcesso(); }, []); // a próxima abertura pergunta de novo e já vê a assinatura
  return (
    <section className="ob" aria-label="Pagamento recebido">
      <Moeda tamanho={64} />
      <h1>Pagamento recebido. Bem-vindo ao Grana Séria.</h1>
      <p>Obrigado pela confiança. Entre agora com o e-mail da compra. O link de acesso também chega no seu WhatsApp.</p>
      <ol>
        <li><Check size={18} aria-hidden="true" /><span><b>Toque em Entrar com o e-mail da compra</b> e use o mesmo e-mail que você colocou ao pagar. Mandamos um link, sem senha.</span></li>
        <li><Check size={18} aria-hidden="true" /><span><b>Toque no link do e-mail.</b> O app abre já com a sua conta. O pagamento leva alguns minutos para ser confirmado.</span></li>
        <li><Check size={18} aria-hidden="true" /><span><b>Informe quanto você ganha.</b> Em 2 minutos você vê quanto pode gastar hoje.</span></li>
        <li><Check size={18} aria-hidden="true" /><span><b>Coloque o app na tela inicial</b>, com ícone, como um aplicativo. <Link to="/instalar">Veja como</Link>.</span></li>
      </ol>
      <div className="ob-acoes">
        <Link to="/conta" className="gs-btn cheio">Entrar com o e-mail da compra <ArrowRight size={18} aria-hidden="true" /></Link>
        <a href={waLink('entrar')} target="_blank" rel="noopener noreferrer" className="gs-btn sec"><MessageCircle size={18} aria-hidden="true" /> Receber o link no WhatsApp</a>
      </div>
      <small>Se o app disser que ainda não tem acesso, espere uns minutos e tente de novo: é a confirmação do pagamento. Pagou com outro e-mail ou número? <a href={suporteLink('Oi! Acabei de pagar e preciso de ajuda para entrar.')} target="_blank" rel="noopener noreferrer">Fale com o suporte pelo WhatsApp</a>, com o comprovante.</small>
    </section>
  );
}

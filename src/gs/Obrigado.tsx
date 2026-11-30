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
      <p>Obrigado pela confiança. O seu acesso é liberado em poucos minutos, assim que a confirmação do pagamento chegar.</p>
      <ol>
        <li><Check size={18} aria-hidden="true" /><span><b>Toque em Receber meu acesso.</b> O WhatsApp abre com a mensagem pronta. Envie do <b>mesmo número</b> que você colocou na compra.</span></li>
        <li><Check size={18} aria-hidden="true" /><span><b>A gente responde com o seu link pessoal.</b> É só tocar nele para abrir o app, sem senha.</span></li>
        <li><Check size={18} aria-hidden="true" /><span><b>Informe quanto você ganha.</b> Em 2 minutos você vê quanto pode gastar hoje.</span></li>
      </ol>
      <div className="ob-acoes">
        <a href={waLink('entrar')} target="_blank" rel="noopener noreferrer" className="gs-btn cheio"><MessageCircle size={18} aria-hidden="true" /> Receber meu acesso no WhatsApp</a>
        <Link to="/entrar" className="gs-btn sec">Prefiro entrar com e-mail <ArrowRight size={18} aria-hidden="true" /></Link>
      </div>
      <small>A confirmação do pagamento leva alguns minutos. Se o WhatsApp disser que ainda não tem acesso, mande <b>entrar</b> de novo daqui a pouco. Pagou com outro número? Responda lá com o comprovante.</small>
    </section>
  );
}

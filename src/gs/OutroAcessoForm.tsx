import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { suporteLink } from '../config';
import { useSession } from '../account';
import { mensagemOutroAcesso } from './outroAcesso';

/** Formulário que monta a mensagem para o suporte. Não chama o servidor e não libera acesso. */
export function OutroAcessoForm({ emailLogin = '' }: { emailLogin?: string }) {
  const [emailCompra, setEmailCompra] = useState('');
  const [foneCompra, setFoneCompra] = useState('');
  const [emailEntrou, setEmailEntrou] = useState(emailLogin);
  const [foneAgora, setFoneAgora] = useState('');
  useEffect(() => { if (emailLogin) setEmailEntrou((atual) => atual || emailLogin); }, [emailLogin]);
  const pronto = emailCompra.trim().includes('@') || foneCompra.replace(/\D/g, '').length >= 10;
  const href = pronto ? suporteLink(mensagemOutroAcesso({ emailCompra, emailLogin: emailEntrou, foneCompra, foneLogin: foneAgora })) : undefined;
  return (
    <details className="ac-outro">
      <summary>Paguei com outro e-mail ou número</summary>
      <p>O site não libera por aqui. Esta mensagem só ajuda o suporte a achar o pagamento. Quem libera é a equipe, na mão. Tenha o comprovante da Cakto para enviar na conversa.</p>
      <label htmlFor="outro-email-compra">E-mail da compra</label>
      <input id="outro-email-compra" className="field-input" type="email" inputMode="email" autoComplete="email" placeholder="o e-mail que você digitou na Cakto" value={emailCompra} onChange={(e) => setEmailCompra(e.target.value)} />
      <label htmlFor="outro-fone-compra">WhatsApp da compra</label>
      <input id="outro-fone-compra" className="field-input" type="tel" inputMode="tel" autoComplete="tel" placeholder="(67) 99999-9999" value={foneCompra} onChange={(e) => setFoneCompra(e.target.value)} />
      <label htmlFor="outro-email-login">E-mail que você está usando para entrar</label>
      <input id="outro-email-login" className="field-input" type="email" inputMode="email" autoComplete="email" placeholder="se for outro" value={emailEntrou} onChange={(e) => setEmailEntrou(e.target.value)} />
      <label htmlFor="outro-fone-agora">WhatsApp que você usa agora</label>
      <input id="outro-fone-agora" className="field-input" type="tel" inputMode="tel" autoComplete="tel" placeholder="se for outro" value={foneAgora} onChange={(e) => setFoneAgora(e.target.value)} />
      <a className="gs-btn sec" href={href} target="_blank" rel="noopener noreferrer" aria-disabled={!pronto} onClick={(e) => { if (!pronto) e.preventDefault(); }}>
        <MessageCircle size={16} aria-hidden="true" /> Mandar para o suporte no WhatsApp
      </a>
      {!pronto && <small>Diga o e-mail ou o WhatsApp da compra para o botão abrir a conversa.</small>}
    </details>
  );
}

/** O mesmo formulário, já com o e-mail da sessão preenchido quando a pessoa entrou. */
export function OutroAcessoComSessao() {
  const session = useSession();
  return <OutroAcessoForm emailLogin={session?.user.email ?? ''} />;
}

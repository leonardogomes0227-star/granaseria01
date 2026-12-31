import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Check, MessageCircle } from 'lucide-react';
import { Moeda } from '../components/ui/Moeda';
import { waLink } from '../whatsapp';
import { suporteLink } from '../config';
import { esquecerAcesso } from './acesso';
import { confete, vibrar } from '../lib/celebrar';
import { OutroAcessoComSessao } from './OutroAcessoForm';

/* ---------- Depois do pagamento na Cakto: explica como entrar. Esta página NÃO libera acesso. ---------- */
// Quem libera é só o webhook verificado da Cakto (server/acesso/rotas.ts). Um parâmetro na URL não conta.

export const BOTAO_WHATSAPP_OBRIGADO = 'Pedir o link no WhatsApp';

export const AVISO_OBRIGADO = 'Obrigado pela confiança. Esta página não libera o app sozinha: o pagamento é confirmado pelo servidor. Para entrar agora, use o mesmo e-mail da compra. Se preferir o WhatsApp, toque em Pedir o link no WhatsApp: isso abre a conversa e manda entrar, mesmo que você nunca tenha falado antes. A mensagem que sai sozinha, sem você escrever, só chega se a conversa já estava aberta nas últimas 24 horas.';

export const PASSOS_OBRIGADO: { titulo: string; texto: string; instalar?: boolean }[] = [
  { titulo: 'Toque em Entrar com o e-mail da compra', texto: 'e use o mesmo e-mail que você colocou ao pagar. Mandamos um link, sem senha.' },
  { titulo: 'Toque no link do e-mail.', texto: 'O app abre com a sua conta. Se ainda disser que não tem acesso, espere a confirmação do pagamento e tente de novo.' },
  { titulo: 'Informe quanto você ganha.', texto: 'Em seguida você vê quanto pode gastar hoje.' },
  { titulo: 'Anote o primeiro gasto pelo WhatsApp.', texto: 'Conecte o seu número no app e mande, por exemplo, “gastei 35 no mercado”. Leva 5 segundos e já aparece no painel.' },
  { titulo: 'Coloque o app na tela inicial', texto: 'com ícone, como um aplicativo.', instalar: true },
];

/** A URL de volta da Cakto (status, e-mail, etc.) não libera nada. Sempre falso. */
// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function acessoLiberadoPelaPagina(_busca: string): false {
  return false;
}

export function Obrigado() {
  useEffect(() => { esquecerAcesso(); confete('grande'); vibrar(60); }, []); // a próxima abertura pergunta de novo e já vê a assinatura
  return (
    <section className="ob" aria-label="Pagamento recebido">
      <Moeda tamanho={64} />
      <h1>Pagamento recebido. Bem-vindo ao Grana Séria.</h1>
      <p className="ob-garantia"><b>7 dias de garantia:</b> se não fizer sentido para você, é só pedir o reembolso.</p>
      <p>{AVISO_OBRIGADO}</p>
      <ol>
        {PASSOS_OBRIGADO.map((passo) => (
          <li key={passo.titulo}><Check size={18} aria-hidden="true" /><span><b>{passo.titulo}</b> {passo.texto}{passo.instalar ? <> <Link to="/instalar">Veja como</Link>.</> : null}</span></li>
        ))}
      </ol>
      <div className="ob-acoes">
        <Link to="/conta" className="gs-btn cheio">Entrar com o e-mail da compra <ArrowRight size={18} aria-hidden="true" /></Link>
        <a href={waLink('entrar')} target="_blank" rel="noopener noreferrer" className="gs-btn sec"><MessageCircle size={18} aria-hidden="true" /> {BOTAO_WHATSAPP_OBRIGADO}</a>
      </div>
      <OutroAcessoComSessao />
      <small>Se o app disser que ainda não tem acesso, espere uns minutos e tente de novo: é a confirmação do pagamento. O e-mail da compra continua sendo o caminho mais certo. <a href={suporteLink('Oi! Acabei de pagar e preciso de ajuda para entrar.')} target="_blank" rel="noopener noreferrer">Fale com o suporte pelo WhatsApp</a> se preferir escrever sem o formulário.</small>
    </section>
  );
}

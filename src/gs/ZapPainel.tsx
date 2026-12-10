import { useState } from 'react';
import { MessageCircle, ArrowRight } from 'lucide-react';
import { openWhatsApp, waLink } from '../whatsapp';
import { painelToken } from '../painel';
import { tocar } from './sons';
import { useSession } from '../account';
import { ConectarWhatsApp } from './ConectarWhatsApp';

/* ---------- WhatsApp no painel: conectar com um toque e frases prontas, para quem prefere falar a digitar no app ---------- */

const FRASES: { rotulo: string; texto: string }[] = [
  { rotulo: 'Como anotar um gasto', texto: 'como anotar um gasto' },
  { rotulo: 'Quanto posso gastar?', texto: 'quanto posso gastar hoje' },
  { rotulo: 'Posso comprar?', texto: 'posso comprar um tênis de 300' },
  { rotulo: 'Ver meu mês', texto: 'mês' },
  { rotulo: 'Contas a pagar', texto: 'contas' },
  { rotulo: 'Meu saldo', texto: 'saldo' },
  { rotulo: 'Gastos de hoje', texto: 'hoje' },
  { rotulo: 'Como anotar uma entrada', texto: 'como anotar uma entrada' },
  { rotulo: 'Aviso toda manhã', texto: 'resumo diário' },
  { rotulo: 'Últimos anotados', texto: 'últimos' },
];

export function ZapPainel() {
  const ligado = Boolean(painelToken());
  const session = useSession();
  const porEmail = !ligado && Boolean(session); // entrou por e-mail: conecta com o código VINCULAR
  const [abrindo, setAbrindo] = useState(false);
  const conectar = async () => {
    tocar('tique');
    setAbrindo(true);
    try { await openWhatsApp('painel'); } catch { window.location.href = waLink('menu'); } finally { setAbrindo(false); }
  };
  return (
    <section className="rv-zap rv-card" aria-label="Grana Séria no WhatsApp">
      <div className="rv-zap-cab">
        <span className="rv-zap-ic" aria-hidden="true"><MessageCircle size={20} /></span>
        <div>
          <h2>{ligado ? 'Seu WhatsApp está ligado ao painel' : 'Anote pelo WhatsApp'}</h2>
          <p>Mande uma mensagem ou um áudio. Aparece aqui no painel na hora.</p>
        </div>
        {!porEmail && (
          <button type="button" className="rv-ouro rv-zap-bt" onClick={conectar} disabled={abrindo}>
            {ligado ? 'Abrir conversa' : 'Conectar WhatsApp'} <ArrowRight size={15} aria-hidden="true" />
          </button>
        )}
      </div>
      {porEmail && <ConectarWhatsApp />}
      <div className="rv-zap-frases" role="list" aria-label="Frases prontas para mandar">
        {FRASES.slice(0, 4).map((f) => (
          <a key={f.rotulo} role="listitem" href={waLink(f.texto)} target="_blank" rel="noopener noreferrer" onClick={() => tocar('tique')}>
            <b>{f.rotulo}</b><span>“{f.texto}”</span>
          </a>
        ))}
      </div>
      <details className="rv-zap-mais">
        <summary>Mais frases para mandar</summary>
        <div className="rv-zap-frases" role="list">
          {FRASES.slice(4).map((f) => (
            <a key={f.rotulo} role="listitem" href={waLink(f.texto)} target="_blank" rel="noopener noreferrer" onClick={() => tocar('tique')}>
              <b>{f.rotulo}</b><span>“{f.texto}”</span>
            </a>
          ))}
        </div>
      </details>
    </section>
  );
}

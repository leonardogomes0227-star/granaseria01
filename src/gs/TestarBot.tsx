import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Send } from 'lucide-react';
import { tokenDaSessao } from './acesso';

/* ---------- Teste do bot do WhatsApp, dentro do site (só o dono) ----------
   Escreve a frase que mandaria no WhatsApp e vê a resposta, com os botões e o menu. Não passa pela Meta,
   então funciona mesmo se a entrega de mensagens do WhatsApp estiver com problema. O que você anota aqui vai de verdade
   para a sua conta (apague com "apagar"). */

type Msg =
  | { tipo: 'texto'; texto: string }
  | { tipo: 'botoes'; texto: string; itens: { id: string; titulo: string }[] }
  | { tipo: 'lista'; texto: string; botao: string; itens: { id: string; titulo: string; descricao?: string }[] };
type Balao = { de: 'eu' | 'bot'; msg: Msg };

/** *negrito*, _itálico_ e links, como no WhatsApp (sem HTML solto: tudo vira elemento do React). */
function formatar(texto: string): ReactNode[] {
  return texto.split(/(\*[^*\n]+\*|_[^_\n]+_|https?:\/\/\S+)/g).map((p, i) => {
    if (/^\*[^*\n]+\*$/.test(p)) return <b key={i}>{p.slice(1, -1)}</b>;
    if (/^_[^_\n]+_$/.test(p)) return <i key={i}>{p.slice(1, -1)}</i>;
    if (/^https?:\/\//.test(p)) return <a key={i} href={p} target="_blank" rel="noopener noreferrer">{p.length > 46 ? p.slice(0, 44) + '…' : p}</a>;
    return p;
  });
}

const ATALHOS = ['menu', 'Oi! Quero anotar meus gastos por aqui.', 'quanto posso gastar hoje', 'contas', 'mês', 'gastei 35 no mercado no pix', 'quanto custa o app'];

export function TestarBot() {
  const [baloes, setBaloes] = useState<Balao[]>([]);
  const [texto, setTexto] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');
  const chat = useRef<HTMLDivElement>(null);
  // rola só o chat (não a página inteira) até a última mensagem
  useEffect(() => { const c = chat.current; if (c) c.scrollTop = c.scrollHeight; }, [baloes, enviando]);

  const enviar = async (envio: string, mostrar = envio) => {
    const t = envio.trim();
    if (!t || enviando) return;
    setErro(''); setTexto('');
    setBaloes((b) => [...b, { de: 'eu', msg: { tipo: 'texto', texto: mostrar } }]);
    setEnviando(true);
    try {
      const token = await tokenDaSessao();
      const res = await fetch('/api/testar-bot', { method: 'POST', headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) }, body: JSON.stringify({ texto: t }) });
      const j = (await res.json().catch(() => ({}))) as { mensagens?: Msg[]; error?: string };
      if (!res.ok) { setErro(j.error ?? 'Não consegui falar com o bot agora.'); return; }
      setBaloes((b) => [...b, ...(j.mensagens ?? []).map((msg) => ({ de: 'bot' as const, msg }))]);
    } catch { setErro('Sem conexão. Tente de novo.'); } finally { setEnviando(false); }
  };

  return (
    <section className="tb" aria-label="Teste do bot do WhatsApp">
      <header>
        <span className="cm-eyebrow">Só para o dono</span>
        <h1>Testar o bot</h1>
        <p>É a mesma conversa do WhatsApp, sem passar pela Meta. O que você anotar aqui entra de verdade na sua conta.</p>
      </header>
      <div className="tb-atalhos" role="group" aria-label="Frases para testar">
        {ATALHOS.map((a) => <button key={a} type="button" onClick={() => void enviar(a)} disabled={enviando}>{a}</button>)}
      </div>
      <div className="tb-chat" aria-live="polite" ref={chat}>
        {baloes.length === 0 && <p className="tb-vazio">Toque numa frase acima ou escreva a sua.</p>}
        {baloes.map((b, i) => (
          <div key={i} className={`tb-b ${b.de}`}>
            <div className="tb-t">{formatar(b.msg.texto)}</div>
            {b.msg.tipo === 'botoes' && <div className="tb-op">{b.msg.itens.map((it) => <button key={it.id} type="button" onClick={() => void enviar(it.id, it.titulo)} disabled={enviando}>{it.titulo}</button>)}</div>}
            {b.msg.tipo === 'lista' && <div className="tb-op lista">{b.msg.itens.map((it) => <button key={it.id} type="button" onClick={() => void enviar(it.id, it.titulo)} disabled={enviando}><b>{it.titulo}</b>{it.descricao && <small>{it.descricao}</small>}</button>)}</div>}
          </div>
        ))}
        {enviando && <div className="tb-b bot"><div className="tb-t tb-dig">digitando…</div></div>}
      </div>
      {erro && <p className="field-error" role="alert">{erro}</p>}
      <form className="tb-form" onSubmit={(e) => { e.preventDefault(); void enviar(texto); }}>
        <input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escreva como no WhatsApp…" aria-label="Mensagem" maxLength={500} autoComplete="off" />
        <button type="submit" className="gs-btn" disabled={enviando || !texto.trim()} aria-label="Enviar"><Send size={18} aria-hidden="true" /></button>
      </form>
    </section>
  );
}

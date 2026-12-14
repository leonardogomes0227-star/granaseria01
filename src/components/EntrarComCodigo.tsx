import { useState } from 'react';
import { ArrowRight, MessageCircle } from 'lucide-react';
import { WHATSAPP_NUMBER } from '../supabase';
import { setPainelToken } from '../painel';
import { track } from '../analytics';

/** Entrar no app instalado: o WhatsApp manda um código de 8 dígitos, a pessoa digita aqui e fica logada (sem abrir link em outro navegador). */
export function EntrarComCodigo() {
  const [codigo, setCodigo] = useState('');
  const [estado, setEstado] = useState<'idle' | 'enviando' | 'erro'>('idle');
  const [msg, setMsg] = useState('');
  const link = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('entrar')}`;

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    const limpo = codigo.replace(/\D/g, '');
    if (limpo.length !== 8) return;
    setEstado('enviando');
    setMsg('');
    try {
      const res = await fetch('/api/painel?acao=codigo', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ code: limpo }) });
      const j = (await res.json().catch(() => ({}))) as { token?: string; error?: string };
      if (res.ok && j.token) {
        setPainelToken(j.token);
        track('login_codigo_whatsapp');
        window.location.assign('/inicio');
        return;
      }
      setMsg(j.error ?? 'Não consegui entrar agora. Tente de novo.');
    } catch {
      setMsg('Sem internet agora. Tente de novo.');
    }
    setEstado('erro');
  };

  return (
    <form className="account-form" onSubmit={entrar} style={{ marginTop: 18 }} noValidate>
      <p className="diag-label" style={{ marginBottom: 6 }}>Usa o app instalado no celular?</p>
      <ol className="field-hint" style={{ margin: '0 0 10px', paddingLeft: 18 }}>
        <li>Toque em <b>Pedir código no WhatsApp</b> e envie a mensagem <b>entrar</b>.</li>
        <li>Volte para o app e digite o código de 8 números que chegar.</li>
      </ol>
      <a className="btn-outline" href={link} target="_blank" rel="noopener noreferrer" style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, textDecoration: 'none', marginBottom: 10 }}>
        <MessageCircle size={16} aria-hidden="true" /> Pedir código no WhatsApp
      </a>
      <label className="field-label" htmlFor="codigo-zap">Código do WhatsApp</label>
      <input id="codigo-zap" className="field-input" inputMode="numeric" autoComplete="one-time-code" placeholder="00000000" maxLength={9} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, '').slice(0, 8))} style={{ letterSpacing: '.25em', fontSize: 20, textAlign: 'center' }} />
      {msg && <p className="field-error">{msg}</p>}
      <button className="btn-primary" type="submit" disabled={estado === 'enviando' || codigo.length !== 8}>{estado === 'enviando' ? 'Entrando…' : 'Entrar'} <ArrowRight size={16} aria-hidden="true" /></button>
    </form>
  );
}

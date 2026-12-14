import { useEffect, useState } from 'react';
import { Mail, MessageCircle, LogOut, Trash2, Check, Bell, ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Session } from '@supabase/supabase-js';
import { supabase, accountsEnabled, WHATSAPP_NUMBER } from '../supabase';
import { suporteLink } from '../config';
import { clearLocalData, stopSync } from '../sync';
import { track } from '../analytics';

/* ---------- Minha conta: entrar, sincronizar, vincular WhatsApp ---------- */

export function AccountPage({ session }: { session: Session | null }) {
  if (!accountsEnabled) {
    return (
      <div className="page-wrap anim-in">
        <div className="kicker"><span className="wedge" />Conta</div>
        <h1>Em breve</h1>
        <p className="wizard-sub">A conta (pra salvar seu plano em qualquer aparelho e receber lembretes no WhatsApp) ainda não foi ativada.</p>
      </div>
    );
  }
  return (
    <div className="page-wrap anim-in account-page">
      <div className="kicker"><span className="wedge" />Conta</div>
      {session ? <LoggedIn session={session} /> : <Login />}
    </div>
  );
}

function Login() {
  const [email, setEmail] = useState(() => { try { return localStorage.getItem('gs-email-login') ?? ''; } catch { return ''; } });
  const [state, setState] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle');
  const lembrado = (() => { try { return localStorage.getItem('gs-email-login') ?? ''; } catch { return ''; } })();
  const [modo, setModo] = useState<'senha' | 'codigo'>(lembrado ? 'senha' : 'codigo');
  const [senha, setSenha] = useState('');
  const [entrando, setEntrando] = useState(false);
  const [erroSenha, setErroSenha] = useState('');
  const [codigo, setCodigo] = useState('');
  const [conferindo, setConferindo] = useState(false);
  const [erroCodigo, setErroCodigo] = useState('');

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !/^\S+@\S+\.\S+$/.test(email)) return;
    setState('sending');
    const { error } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo: `${window.location.origin}/conta` },
    });
    setState(error ? 'error' : 'sent');
    if (!error) track('login_link_enviado');
  };

  // Entrar com e-mail e senha: direto, sem código nem link, em qualquer aparelho.
  const entrarComSenha = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || !/^\S+@\S+\.\S+$/.test(email) || senha.length < 6) return;
    setEntrando(true);
    setErroSenha('');
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password: senha });
    setEntrando(false);
    if (error) setErroSenha('E-mail ou senha incorretos. Se ainda não criou uma senha, receba o código por e-mail.');
    else { try { localStorage.setItem('gs-email-login', email.trim()); } catch { /* ok */ } track('login_senha_ok'); }
  };

  // Entrar digitando o código do e-mail: não precisa sair do app nem abrir link em outro navegador.
  const conferir = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = codigo.replace(/\D/g, '');
    if (!supabase || token.length < 6) return;
    setConferindo(true);
    setErroCodigo('');
    const { error } = await supabase.auth.verifyOtp({ email: email.trim(), token, type: 'email' });
    setConferindo(false);
    if (error) setErroCodigo('Esse código não confere ou já venceu. Confira o e-mail ou peça um novo.');
    else { try { localStorage.setItem('gs-email-login', email.trim()); } catch { /* ok */ } track('login_codigo_ok'); }
  };

  return (
    <>
      <h1>Entrar</h1>
      <p className="wizard-sub">
        {modo === 'senha' ? 'Entre com o seu e-mail e a sua senha. ' : 'Primeira vez? Mandamos um código pro seu e-mail e você digita aqui. Depois você cria uma senha e nunca mais precisa de código. '}Com a conta, seu diagnóstico e seu plano ficam salvos em qualquer aparelho, e você pode receber os lembretes do plano no WhatsApp.
      </p>
      {modo === 'senha' ? (
        <form className="account-form" onSubmit={entrarComSenha} noValidate>
          <label className="field-label" htmlFor="account-email-s">Seu e-mail</label>
          <input id="account-email-s" className="field-input" type="email" inputMode="email" autoComplete="username" placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} />
          <label className="field-label" htmlFor="account-senha">Senha</label>
          <input id="account-senha" className="field-input" type="password" autoComplete="current-password" placeholder="Sua senha" value={senha} onChange={(e) => setSenha(e.target.value)} />
          {erroSenha && <p className="field-error">{erroSenha}</p>}
          <button className="btn-primary" type="submit" disabled={entrando || senha.length < 6}>{entrando ? 'Entrando…' : 'Entrar'} <ArrowRight size={16} /></button>
          <button type="button" className="btn-outline" onClick={() => setModo('codigo')}>Primeira vez ou esqueci a senha: receber código no e-mail</button>
        </form>
      ) : state === 'sent' ? (
        <form className="account-form" onSubmit={conferir} noValidate>
          <div className="insight insight-good">
            <b>Enviamos para {email}.</b> Abra o e-mail, copie o código e digite abaixo. Se preferir, toque no link do e-mail.
          </div>
          <label className="field-label" htmlFor="account-codigo">Código do e-mail</label>
          <input id="account-codigo" className="field-input" inputMode="numeric" autoComplete="one-time-code" placeholder="000000" maxLength={8} value={codigo} onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ''))} autoFocus style={{ letterSpacing: '.3em', fontSize: 22, textAlign: 'center' }} />
          {erroCodigo && <p className="field-error">{erroCodigo}</p>}
          <button className="btn-primary" type="submit" disabled={conferindo || codigo.length < 6}>
            {conferindo ? 'Conferindo…' : 'Entrar'} <ArrowRight size={16} />
          </button>
          <button type="button" className="btn-outline" onClick={() => { setState('idle'); setCodigo(''); setErroCodigo(''); }}>Usar outro e-mail ou pedir novo código</button>
        </form>
      ) : (
        <form className="account-form" onSubmit={send} noValidate>
          <label className="field-label" htmlFor="account-email">Seu e-mail</label>
          <input
            id="account-email"
            className="field-input"
            type="email"
            inputMode="email"
            autoComplete="email"
            placeholder="voce@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
          {state === 'error' && <p className="field-error">Não consegui mandar o código agora. Confere o e-mail e tenta de novo.</p>}
          <button className="btn-primary" type="submit" disabled={state === 'sending'}>
            <Mail size={16} /> {state === 'sending' ? 'Enviando…' : 'Mandar código de acesso'}
          </button>
          <button type="button" className="btn-outline" onClick={() => setModo('senha')}>Já tenho senha</button>
        </form>
      )}
      <p className="field-hint" style={{ marginTop: 14 }}>
        Pagou e não consegue entrar? <a href={suporteLink('Oi! Paguei e não consigo entrar no Grana Séria.')} target="_blank" rel="noopener noreferrer">Fale com o suporte</a>.
      </p>
      <p className="field-hint" style={{ marginTop: 14 }}>
        Os números que você já preencheu neste aparelho vão junto pra sua conta.
      </p>
    </>
  );
}

interface Row {
  phone: string | null;
  link_code: string | null;
  link_code_expires: string | null;
  reminder_day: number | null;
  reminders: boolean;
}

function maskPhone(p: string) {
  const d = p.replace(/\D/g, '');
  return d.length >= 12 ? `(${d.slice(2, 4)}) •••••-${d.slice(-4)}` : p;
}

/** Criar (ou trocar) a senha: a pessoa entra direto, em qualquer aparelho, sem código nem link. */
function SenhaCard({ session }: { session: Session }) {
  const tem = Boolean((session.user.user_metadata as { tem_senha?: boolean } | undefined)?.tem_senha);
  const [aberto, setAberto] = useState(!tem);
  const [senha, setSenha] = useState('');
  const [estado, setEstado] = useState<'idle' | 'salvando' | 'ok' | 'erro'>('idle');
  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || senha.length < 8) return;
    setEstado('salvando');
    const { error } = await supabase.auth.updateUser({ password: senha, data: { tem_senha: true } });
    setEstado(error ? 'erro' : 'ok');
    if (!error) { setSenha(''); setAberto(false); try { localStorage.setItem('gs-email-login', session.user.email ?? ''); } catch { /* ok */ } track('senha_criada'); }
  };
  if (!aberto) {
    return (
      <div className="stat-card account-card">
        <p className="account-line"><Check size={14} style={{ verticalAlign: '-2px' }} /> {estado === 'ok' ? 'Senha salva. ' : 'Você entra com e-mail e senha. '}<button type="button" className="link-btn" onClick={() => { setAberto(true); setEstado('idle'); }}>Trocar senha</button></p>
      </div>
    );
  }
  return (
    <form className="stat-card account-card account-form" onSubmit={salvar}>
      <p className="diag-label" style={{ marginBottom: 6 }}>{tem ? 'Trocar a senha' : 'Crie uma senha: entre direto da próxima vez'}</p>
      {!tem && <p className="field-hint">Com a senha você entra em qualquer aparelho, sem receber código nem link. Leva 10 segundos.</p>}
      <label className="field-label" htmlFor="nova-senha">Senha (mínimo 8 caracteres)</label>
      <input id="nova-senha" className="field-input" type="password" autoComplete="new-password" value={senha} onChange={(e) => setSenha(e.target.value)} />
      {estado === 'erro' && <p className="field-error">Não consegui salvar a senha agora. Tente de novo.</p>}
      <button className="btn-primary" type="submit" disabled={estado === 'salvando' || senha.length < 8}>{estado === 'salvando' ? 'Salvando…' : 'Salvar senha'}</button>
    </form>
  );
}

function LoggedIn({ session }: { session: Session }) {
  const [row, setRow] = useState<Row | null>(null);
  const [busy, setBusy] = useState(false);
  const [erroCodigo, setErroCodigo] = useState('');

  const load = async () => {
    if (!supabase) return;
    const { data } = await supabase
      .from('user_state')
      .select('phone, link_code, link_code_expires, reminder_day, reminders')
      .eq('user_id', session.user.id)
      .maybeSingle();
    setRow((data as Row | null) ?? { phone: null, link_code: null, link_code_expires: null, reminder_day: null, reminders: true });
  };

  useEffect(() => {
    track('login_feito');
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- carrega uma vez por sessão
  }, [session.user.id]);

  const codeValid = row?.link_code && row.link_code_expires && new Date(row.link_code_expires) > new Date();

  // enquanto o código está na tela, confere se o WhatsApp já foi vinculado
  useEffect(() => {
    if (!codeValid || row?.phone) return;
    const id = window.setInterval(load, 4000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [codeValid, row?.phone]);

  useEffect(() => {
    if (row?.phone) track('whatsapp_vinculado');
  }, [row?.phone]);

  const save = async (patch: Partial<Row>) => {
    if (!supabase) return;
    setBusy(true);
    await supabase.from('user_state').upsert({ user_id: session.user.id, ...patch });
    await load();
    setBusy(false);
  };

  const newCode = async () => {
    if (!supabase) return;
    setBusy(true);
    setErroCodigo('');
    const { data } = await supabase.auth.getSession();
    const token = data.session?.access_token;
    const res = token
      ? await fetch('/api/painel?acao=vincular', { method: 'POST', headers: { Authorization: `Bearer ${token}` } }).catch(() => null)
      : null;
    if (!res?.ok) setErroCodigo(res?.status === 429 ? 'Você gerou vários códigos. Espere um pouco e tente de novo.' : 'Não consegui gerar o código agora. Tente de novo em instantes.');
    await load();
    setBusy(false);
  };

  const unlink = async () => {
    if (!supabase) return;
    setBusy(true);
    await supabase.rpc('unlink_whatsapp');
    await load();
    setBusy(false);
  };

  const signOut = async () => {
    stopSync();
    await supabase?.auth.signOut();
  };

  const deleteAll = async () => {
    if (!supabase) return;
    if (!window.confirm('Apagar todos os seus dados da conta e deste aparelho? Isso não tem volta.')) return;
    stopSync();
    await supabase.from('user_state').delete().eq('user_id', session.user.id);
    clearLocalData();
    await supabase.auth.signOut();
    window.location.href = '/';
  };

  const waLink = row?.link_code && WHATSAPP_NUMBER ? `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(`VINCULAR ${row.link_code}`)}` : null;

  return (
    <>
      <h1>Minha conta</h1>
      <div className="insight insight-good" style={{ marginBottom: 18 }}>
        <Check size={16} style={{ verticalAlign: '-3px' }} /> Conectado como <b>{session.user.email}</b>. Seu diagnóstico, seu plano e os vazamentos achados estão salvos na conta.
      </div>

      <Link to="/inicio" className="btn-primary" style={{ marginBottom: 18, display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 8, width: '100%', textDecoration: 'none' }}>
        Abrir meu painel <ArrowRight size={16} aria-hidden="true" />
      </Link>

      <SenhaCard session={session} />

      <div className="stat-card account-card">
        <p className="diag-label" style={{ marginBottom: 6 }}><MessageCircle size={14} style={{ verticalAlign: '-2px' }} /> Lembretes no WhatsApp</p>
        {row === null ? (
          <p className="field-hint">Carregando…</p>
        ) : row.phone ? (
          <>
            <p className="account-line">WhatsApp vinculado: <b>{maskPhone(row.phone)}</b></p>
            <label className="field-label" htmlFor="reminder-day" style={{ marginTop: 12 }}>
              <Bell size={13} style={{ verticalAlign: '-2px' }} /> Dia do lembrete (o dia em que seu salário cai)
            </label>
            <select
              id="reminder-day"
              className="field-input"
              value={row.reminder_day ?? ''}
              disabled={busy}
              onChange={(e) => void save({ reminder_day: e.target.value ? Number(e.target.value) : null })}
            >
              <option value="">Escolha o dia</option>
              {Array.from({ length: 31 }, (_, i) => i + 1).map((d) => (
                <option key={d} value={d}>Todo dia {d}</option>
              ))}
            </select>
            <label className="toggle" style={{ marginTop: 12 }}>
              <input type="checkbox" checked={row.reminders} disabled={busy} onChange={(e) => void save({ reminders: e.target.checked })} />
              <span />
              Receber o lembrete do plano todo mês
            </label>
            <p className="field-hint">
              No WhatsApp você também pode mandar <b>plano</b> pra ver o mês, <b>paguei</b> quando fizer o que o plano pede no mês, ou registrar gastos (“gastei 35 no mercado”).
            </p>
            <button type="button" className="plan-more" onClick={unlink} disabled={busy}>Desvincular este WhatsApp</button>
          </>
        ) : codeValid && row.link_code ? (
          <>
            <p className="account-line">Mande esta mensagem pro WhatsApp da Grana Séria:</p>
            <p className="account-code">VINCULAR {row.link_code}</p>
            {waLink && (
              <a className="btn-primary" href={waLink} target="_blank" rel="noopener noreferrer">
                <MessageCircle size={16} /> Abrir o WhatsApp com a mensagem pronta
              </a>
            )}
            <p className="field-hint">O código vale por 30 minutos. Esta tela atualiza sozinha quando o vínculo for feito.</p>
          </>
        ) : (
          <>
            <p className="account-line">Receba no dia do pagamento o que fazer no mês e responda “paguei” quando fizer.</p>
            <button type="button" className="btn-primary" onClick={() => void newCode()} disabled={busy}>
              <MessageCircle size={16} /> Vincular meu WhatsApp
            </button>
            {erroCodigo && <p className="field-error">{erroCodigo}</p>}
          </>
        )}
      </div>

      <p className="field-hint" style={{ marginBottom: 14 }}>
        Precisa de ajuda? <a href={suporteLink()} target="_blank" rel="noopener noreferrer">Falar com o suporte no WhatsApp</a>.
      </p>

      <div className="account-actions">
        <button type="button" className="btn-outline" onClick={signOut}>
          <LogOut size={15} /> Sair
        </button>
        <button type="button" className="plan-more danger" onClick={deleteAll}>
          <Trash2 size={15} /> Apagar meus dados
        </button>
      </div>
    </>
  );
}

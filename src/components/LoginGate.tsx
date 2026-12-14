import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { useSession } from '../account';
import { accountsEnabled } from '../supabase';
import { fetchPainel, getName, painelToken, rememberAfterLogin, setName } from '../painel';
import { track } from '../analytics';
import { EntrarComCodigo } from './EntrarComCodigo';
import { CHECKOUT_ANUAL, CHECKOUT_MENSAL, PRECO_ANUAL, PRECO_MENSAL } from '../config';

/* ---------- Login obrigatório pra usar as ferramentas ---------- */
// O login é o WhatsApp (link pessoal, sem senha); quem tem conta por e-mail também passa. Depois do login, o nome
// é obrigatório. Assim tudo fica salvo e o dono sabe quem usa o quê.

export function LoginGate({ what, header, children }: { what: string; header?: ReactNode; children: ReactNode }) {
  const session = useSession();
  const location = useLocation();
  const [name, setNameState] = useState(getName());
  const logged = Boolean(painelToken() || session);
  // navegador novo: o nome pode já estar guardado pelo WhatsApp. Confere lá antes de perguntar de novo.
  const [checking, setChecking] = useState(() => Boolean(painelToken()) && !getName());
  useEffect(() => {
    if (!checking) return;
    let alive = true;
    fetchPainel()
      .then((d) => {
        const saved = d?.state['gs-nome'];
        if (saved && alive) {
          setName(saved);
          setNameState(getName());
        }
      })
      .catch(() => undefined)
      .finally(() => alive && setChecking(false));
    return () => {
      alive = false;
    };
  }, [checking]);

  if (!logged) {
    return (
      <>
        {header}
        <LoginWall what={what} onGo={() => rememberAfterLogin(location.pathname + location.search)} />
      </>
    );
  }
  if (!name && checking) {
    return (
      <>
        {header}
        <div className="page-wrap skeleton-stack" aria-label="Carregando"><span className="skeleton skeleton-card" /><span className="skeleton skeleton-row" /></div>
      </>
    );
  }
  if (!name) {
    return (
      <>
        {header}
        <NameForm
          onDone={(n) => {
            setName(n);
            setNameState(n);
            track('nome_informado');
          }}
        />
      </>
    );
  }
  return <>{children}</>;
}

function LoginWall({ what, onGo }: { what: string; onGo: () => void }) {
  return (
    <div className="page-wrap anim-in login-wall">
      <div className="kicker"><span className="wedge" />Área do assinante</div>
      <h1>Assine para usar {what}</h1>
      <p className="wizard-sub">
        O Grana Séria é <b>só para assinantes</b>. Escolha o seu plano. Depois de pagar, entre com o mesmo e-mail da compra. No WhatsApp, abra a conversa e mande entrar: isso vale mesmo se você nunca falou antes.
      </p>
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', margin: '4px 0 22px' }}>
        <a className="btn-primary btn-shine" href={CHECKOUT_MENSAL} target="_blank" rel="noopener noreferrer">Assinar mensal · R$ {PRECO_MENSAL}/mês</a>
        <a className="btn-primary btn-shine" href={CHECKOUT_ANUAL} target="_blank" rel="noopener noreferrer">Assinar anual · R$ {PRECO_ANUAL}/ano</a>
      </div>
      <h2 className="login-sub">Já é assinante?</h2>
      {accountsEnabled && (
        <Link to="/conta" onClick={onGo} className="btn-outline login-cta">Entrar com o e-mail da compra</Link>
      )}
      <EntrarComCodigo />
      <p className="field-hint" style={{ marginTop: 12 }}>
        O caminho certo para entrar é o e-mail da compra. No WhatsApp, o botão que manda entrar abre a conversa na hora. A mensagem automática, sozinha, só chega se você já tiver escrito nas últimas 24 horas.
      </p>
    </div>
  );
}

function NameForm({ onDone }: { onDone: (name: string) => void }) {
  const [value, setValue] = useState('');
  const ok = /^[\p{L}][\p{L} '.-]{1,39}$/u.test(value.trim());
  return (
    <div className="page-wrap anim-in login-wall">
      <div className="kicker"><span className="wedge" />Quase lá</div>
      <h1>Como você quer ser chamado?</h1>
      <p className="wizard-sub">É assim que o seu painel e o assistente vão falar com você.</p>
      <form
        className="account-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (ok) onDone(value.trim());
        }}
      >
        <label className="field-label" htmlFor="login-name">Seu nome</label>
        <input id="login-name" className="field-input" autoComplete="given-name" placeholder="Ex.: Ana" value={value} onChange={(e) => setValue(e.target.value)} autoFocus required />
        {value.trim().length > 0 && !ok && <p className="field-error">Escreva só o nome, com letras (ex.: Ana, João).</p>}
        <button type="submit" className="btn-primary" disabled={!ok}>
          Continuar <ArrowRight size={16} />
        </button>
      </form>
    </div>
  );
}

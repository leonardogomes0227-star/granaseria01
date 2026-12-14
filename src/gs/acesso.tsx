// Acesso ao app: o servidor diz se a pessoa está liberada, assinando, no prazo de fundador ou sem acesso.
// Quem decide é o servidor (/api/acesso). Sem resposta e sem uma resposta boa recente, o app não abre.
import { useEffect, useState } from 'react';
import { OutroAcessoComSessao } from './OutroAcessoForm';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, MessageCircle, X } from 'lucide-react';
import { aguardarEntrada, painelToken } from '../painel';
import { supabase } from '../supabase';
import { suporteLink, CHECKOUT_ANUAL, CHECKOUT_FUNDADOR_ANUAL, CHECKOUT_FUNDADOR_MENSAL, CHECKOUT_MENSAL, PRECO_ANUAL, PRECO_FUNDADOR_ANUAL, PRECO_FUNDADOR_MENSAL, PRECO_MENSAL } from '../config';
import { Moeda } from '../components/ui/Moeda';
import { EntrarComCodigo } from '../components/EntrarComCodigo';
import { brl0 } from './datas';

export interface EstadoAcesso { estado: 'liberado' | 'ativo' | 'carencia' | 'bloqueado' | 'entrar' | 'erro'; ate?: string; dias?: number; novo?: boolean }
const CHAVE = 'gs-acesso:v3'; // v3: respostas antigas (de quando a trava estava desligada) não valem
const FRESCO = 10 * 60_000; // não pergunta de novo por 10 minutos
const OFFLINE = 72 * 3600_000; // sem internet, vale a última resposta boa por até 3 dias

/** O token de quem está logado (link do WhatsApp ou sessão de e-mail), para chamar o servidor. */
export async function tokenDaSessao(): Promise<string | null> {
  await aguardarEntrada(); // se acabou de abrir o link do WhatsApp, espera a troca pelo token longo
  const link = painelToken();
  if (link) return link;
  let { data } = (await supabase?.auth.getSession()) ?? { data: { session: null } };
  // sessão vencida mas com chave de renovação guardada: renova em silêncio em vez de pedir login de novo
  if (!data.session) data = (await supabase?.auth.refreshSession().catch(() => null)) ?? { data: { session: null } } as never;
  return data.session?.access_token ?? null;
}

type Cache = { t: number; v: EstadoAcesso; quem: string };
function lerCache(): Cache | null {
  try { return JSON.parse(localStorage.getItem(CHAVE) ?? 'null'); } catch { return null; }
}
const podeUsar = (v: EstadoAcesso) => v.estado === 'liberado' || v.estado === 'ativo' || v.estado === 'carencia';
/** Sem internet, só vale uma resposta "pagou" guardada (nunca um "liberado" geral). */
const pagoGuardado = (v: EstadoAcesso) => v.estado === 'ativo' || v.estado === 'carencia';
/** Um pedaço do token, só para saber se a resposta guardada é da mesma pessoa logada. */
const marca = (t: string | null) => {
  if (!t) return '';
  // o token do e-mail muda a cada hora (renovação): a marca é a pessoa (campo "sub"), não o token
  try { const sub = JSON.parse(atob(t.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub; if (typeof sub === 'string') return sub.slice(-12); } catch { /* token do WhatsApp */ }
  return t.slice(-12);
};
/** Esquece a resposta guardada (ao sair da conta ou depois de pagar). */
export function esquecerAcesso() { try { localStorage.removeItem(CHAVE); } catch { /* ok */ } }

/** Entre um "tentar de novo" e outro, para não martelar o servidor. */
export const ESPERA_TENTATIVA_MS = 20_000;
export const TITULO_ACABOU_DE_PAGAR = 'Acabou de pagar?';
export const TEXTO_TENTAR_DE_NOVO = 'Espere um minuto e toque em tentar de novo. Esta tela não libera o app: ela só pergunta de novo ao servidor.';
let proximaTentativa = 0;
export function msAteTentar(agora = Date.now()): number {
  return Math.max(0, proximaTentativa - agora);
}
/** true se esta tentativa pode ir ao servidor. A próxima só depois da espera. */
export function registrarTentativa(agora = Date.now()): boolean {
  if (agora < proximaTentativa) return false;
  proximaTentativa = agora + ESPERA_TENTATIVA_MS;
  return true;
}
export function zerarTentativas(): void { proximaTentativa = 0; }

/** null enquanto pergunta. O servidor decide; sem resposta, vale a última boa da mesma pessoa (até 3 dias). Sem nada, não abre. */
export function useAcesso(): { acesso: EstadoAcesso | null; deNovo: () => void } {
  const [rodada, setRodada] = useState(0);
  // para não piscar: começa com a última resposta boa, e confere logo em seguida
  // abre na hora com a última confirmação de pagamento desta mesma pessoa (até 3 dias), e confere com o servidor logo em seguida;
  // se o servidor disser que não tem acesso, a tela fecha
  const [a, setA] = useState<EstadoAcesso | null>(() => {
    const c = lerCache();
    const link = painelToken();
    if (!c || !podeUsar(c.v)) return null;
    if (Date.now() - c.t < FRESCO) return c.v;
    return link && c.quem === marca(link) && pagoGuardado(c.v) && Date.now() - c.t < OFFLINE ? c.v : null;
  });
  useEffect(() => {
    if (import.meta.env.DEV) { setA({ estado: 'liberado' }); return; } // no computador de quem programa não há /api
    let vivo = true;
    const ctl = new AbortController();
    const limite = setTimeout(() => ctl.abort(), 8000);
    (async () => {
      const t = await tokenDaSessao().catch(() => null);
      const c = lerCache();
      if (rodada === 0 && c && c.quem === marca(t) && podeUsar(c.v) && Date.now() - c.t < FRESCO) { if (vivo) setA(c.v); clearTimeout(limite); return; }
      try {
        const res = await fetch('/api/acesso', { headers: t ? { Authorization: `Bearer ${t}` } : {}, signal: ctl.signal, cache: 'no-store' });
        if (!res.ok) throw new Error(String(res.status));
        const v = (await res.json()) as EstadoAcesso;
        if (!v?.estado) throw new Error('resposta estranha');
        try { localStorage.setItem(CHAVE, JSON.stringify({ t: Date.now(), v, quem: marca(t) })); } catch { /* sem storage */ }
        if (vivo) setA(v);
      } catch {
        // numa conferência automática (rodada > 0) uma falha de rede não derruba quem já estava dentro
        if (vivo) setA((atual) => (rodada > 0 && atual && podeUsar(atual) ? atual : c && c.quem === marca(t) && pagoGuardado(c.v) && Date.now() - c.t < OFFLINE ? c.v : { estado: 'erro' }));
      } finally { clearTimeout(limite); }
    })();
    return () => { vivo = false; clearTimeout(limite); ctl.abort(); };
  }, [rodada]);
  // com o app aberto, confere o acesso de novo a cada 10 minutos e quando a pessoa volta para a aba:
  // quem pediu reembolso perde o painel sem precisar sair
  useEffect(() => {
    if (import.meta.env.DEV) return;
    let ultimo = Date.now();
    const conferir = () => { ultimo = Date.now(); setRodada((r) => r + 1); };
    const timer = setInterval(() => { if (document.visibilityState === 'visible') conferir(); }, FRESCO);
    const volta = () => { if (document.visibilityState === 'visible' && Date.now() - ultimo >= FRESCO) conferir(); };
    document.addEventListener('visibilitychange', volta);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', volta); };
  }, []);
  return { acesso: a, deNovo: () => { if (!registrarTentativa()) return; setA(null); setRodada((r) => r + 1); } };
}

const dataBR = (iso?: string) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { day: 'numeric', month: 'long' }) : '');

function Ofertas({ secundario = false }: { secundario?: boolean }) {
  const principal = secundario ? 'gs-btn sec' : 'gs-btn';
  return (
    <div className="ac-ofertas">
      <a className={principal} href={CHECKOUT_FUNDADOR_MENSAL} target="_blank" rel="noopener noreferrer">Fundador mensal · {brl0(PRECO_FUNDADOR_MENSAL)}/mês <ArrowRight size={16} aria-hidden="true" /></a>
      <a className="gs-btn sec" href={CHECKOUT_FUNDADOR_ANUAL} target="_blank" rel="noopener noreferrer">Fundador anual · {brl0(PRECO_FUNDADOR_ANUAL)}/ano</a>
    </div>
  );
}

/** Quem já usava antes: agradece, mostra o prazo de verdade e o preço de fundador. */
export function AvisoFundador({ ate, dias }: { ate?: string; dias?: number }) {
  const [fechado, setFechado] = useState(() => { try { return sessionStorage.getItem('gs-aviso-fundador') === '1'; } catch { return false; } });
  if (fechado) return null;
  return (
    <aside className="ac-aviso" aria-label="Preço de fundador">
      <button type="button" className="ac-x" aria-label="Fechar aviso por agora" onClick={() => { setFechado(true); try { sessionStorage.setItem('gs-aviso-fundador', '1'); } catch { /* ok */ } }}><X size={16} aria-hidden="true" /></button>
      <span className="cm-eyebrow">Você é um dos primeiros</span>
      <h2>Obrigado por usar o Grana Séria desde o começo.</h2>
      <p>Seu acesso segue liberado até <b>{dataBR(ate)}</b>{dias !== undefined ? ` (${dias} ${dias === 1 ? 'dia' : 'dias'})` : ''}. Para continuar, garanta o <b>preço de fundador</b>, menor que o preço de lançamento e fixo enquanto a sua assinatura estiver ativa.</p>
      <Ofertas />
      <small>Se preferir não continuar, tudo bem: você pode baixar os seus dados em <Link to="/dados">Meus dados</Link> antes da data.</small>
    </aside>
  );
}

function OfertasNormais({ secundario = false }: { secundario?: boolean }) {
  const principal = secundario ? 'gs-btn sec' : 'gs-btn';
  return (
    <div className="ac-ofertas">
      <a className={principal} href={CHECKOUT_MENSAL} target="_blank" rel="noopener noreferrer">Mensal · {brl0(PRECO_MENSAL)}/mês <ArrowRight size={16} aria-hidden="true" /></a>
      <a className="gs-btn sec" href={CHECKOUT_ANUAL} target="_blank" rel="noopener noreferrer">Anual · {brl0(PRECO_ANUAL)}/ano</a>
    </div>
  );
}

function BotaoTentar({ deNovo }: { deNovo?: () => void }) {
  const [faltam, setFaltam] = useState(() => msAteTentar());
  useEffect(() => {
    const id = window.setInterval(() => setFaltam(msAteTentar()), 500);
    return () => window.clearInterval(id);
  }, []);
  const seg = Math.ceil(faltam / 1000);
  return (
    <div className="ac-ofertas">
      <button type="button" className="gs-btn" disabled={faltam > 0} onClick={() => { deNovo?.(); setFaltam(msAteTentar()); }}>
        {faltam > 0 ? `Aguarde ${seg}s` : 'Tentar de novo'} <ArrowRight size={16} aria-hidden="true" />
      </button>
    </div>
  );
}

/** Sem assinatura e fora do prazo: o app não abre, mas a pessoa leva os dados. Quem já usava vê o preço de fundador; quem chegou agora precisa do convite. */
export function TelaAcesso({ novo = false, motivo = 'bloqueado', deNovo }: { novo?: boolean; motivo?: 'bloqueado' | 'entrar' | 'erro'; deNovo?: () => void }) {
  if (motivo === 'erro') return (
    <section className="ac-tela" aria-label="Confirmando acesso">
      <Moeda tamanho={64} />
      <h1>Não consegui confirmar o seu acesso</h1>
      <p>Confira a internet e tente de novo. Os seus dados continuam guardados neste aparelho.</p>
      <div className="ac-ofertas"><button type="button" className="gs-btn" onClick={deNovo}>Tentar de novo <ArrowRight size={16} aria-hidden="true" /></button></div>
    </section>
  );
  if (motivo === 'entrar') return (
    <section className="ac-tela" aria-label="Entrar">
      <Moeda tamanho={64} />
      <h1>Entre para abrir o Grana Séria</h1>
      <p>O app é só para assinantes. Entre com o <b>mesmo WhatsApp ou e-mail</b> que você usou na compra.</p>
      <div className="ac-ofertas">
        <Link to="/entrar" className="gs-btn">Já sou assinante: entrar <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link to="/planos" className="gs-btn sec">Ainda não assinei: ver os planos</Link>
      </div>
      <EntrarComCodigo />
    </section>
  );
  return (
    <section className="ac-tela" aria-label={novo ? 'Escolha seu plano' : 'Acesso encerrado'}>
      <Moeda tamanho={64} />
      {novo ? (
        <>
          <h1>{TITULO_ACABOU_DE_PAGAR}</h1>
          <p>{TEXTO_TENTAR_DE_NOVO}</p>
          <BotaoTentar deNovo={deNovo} />
          <p>Ainda não assinou? Os planos ficam aqui, em segundo plano. Use o mesmo e-mail no checkout.</p>
          <OfertasNormais secundario />
        </>
      ) : (
        <>
          <h1>Seu acesso ao Grana Séria terminou</h1>
          <p>{TEXTO_TENTAR_DE_NOVO} Se você acabou de renovar, é só a confirmação atrasar.</p>
          <BotaoTentar deNovo={deNovo} />
          <p>Se o prazo acabou de verdade, assine para voltar de onde parou. Os seus dados continuam guardados por um tempo.</p>
          <Ofertas secundario />
        </>
      )}
      <OutroAcessoComSessao />
      <div className="ac-links">
        <Link to="/dados"><Download size={15} aria-hidden="true" /> Baixar os meus dados</Link>
        <a href={suporteLink('Oi! Paguei mas não consegui entrar no Grana Séria.')} target="_blank" rel="noopener noreferrer"><MessageCircle size={15} aria-hidden="true" /> Paguei e não abriu? Falar com o suporte</a>
      </div>
    </section>
  );
}

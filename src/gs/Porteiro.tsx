import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useEstado } from './store';
import { Onboarding } from './Onboarding';
import { useImportarServidor } from './servidor';
import { InstalarApp } from './InstalarApp';
import { NotificadorAvisos } from './BannerAvisos';
import { AvisoFundador, TelaAcesso, useAcesso } from './acesso';
import { Moeda } from '../components/ui/Moeda';

/* ---------- Porteiro: na primeira abertura, só pergunta a renda. Também traz o WhatsApp e mostra os avisos. ---------- */

/** Só passa quem o servidor confirmou que pagou. Vale para o app inteiro, as ferramentas avulsas e o diagnóstico.
    A única tela que abre sem acesso é "Meus dados" (baixar ou apagar os próprios dados, como pede a LGPD). */
export function SoAssinante({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();
  const { acesso, deNovo } = useAcesso();
  if (pathname === '/dados') return <>{children}</>;
  if (!acesso) return <div className="ac-tela" aria-busy="true" aria-label="Confirmando acesso"><Moeda tamanho={48} /><p className="gs-mudo" role="status">Abrindo o seu painel…</p></div>;
  if (acesso.estado === 'bloqueado' || acesso.estado === 'entrar' || acesso.estado === 'erro') return <TelaAcesso novo={acesso.novo} motivo={acesso.estado} deNovo={deNovo} />;
  return <>{children}{acesso.estado === 'carencia' && <AvisoFundador ate={acesso.ate} dias={acesso.dias} />}</>;
}

export function Porteiro({ children }: { children: ReactNode }) {
  const e = useEstado();
  const { pathname } = useLocation();
  useImportarServidor();
  return (
    <SoAssinante>
      {!e.config.onboardingFeito && pathname !== '/dados' ? <Onboarding /> : (
        <>
          <NotificadorAvisos />
          <InstalarApp />
          {children}
        </>
      )}
    </SoAssinante>
  );
}

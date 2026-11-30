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

export function Porteiro({ children }: { children: ReactNode }) {
  const e = useEstado();
  const { pathname } = useLocation();
  useImportarServidor();
  const { acesso, deNovo } = useAcesso();
  // telas que abrem sem acesso: levar os dados, apagar a conta e entrar
  const livre = ['/dados', '/perfil', '/entrar'].includes(pathname);
  if (!livre) {
    if (!acesso) return <div className="ac-tela" aria-busy="true" aria-label="Confirmando acesso"><Moeda tamanho={48} /></div>;
    if (acesso.estado === 'bloqueado' || acesso.estado === 'entrar' || acesso.estado === 'erro') return <TelaAcesso novo={acesso.novo} motivo={acesso.estado} deNovo={deNovo} />;
  }
  if (!e.config.onboardingFeito && pathname !== '/dados') return <Onboarding />;
  return (
    <>
      <NotificadorAvisos />
      <InstalarApp />
      {acesso?.estado === 'carencia' && <AvisoFundador ate={acesso.ate} dias={acesso.dias} />}
      {children}
    </>
  );
}

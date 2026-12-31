import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.tsx';
import './tokens.css';
import './index.css';
import './site.css';
import './theme.css';
import './app.css';
import './gs/gs.css';
import './gs/gs2.css';
import './gs/caminho.css';
import './gs/painelVisual.css';
import './gs/sistema.css';
import './gs/movimento.css';
import './gs/visual.css';
import './gs/video.css';
import './gs/noite.css';
import './gs/painelVideo.css';
import './gs/painelRv.css';
import './gs/planosCartoes.css';
import './gs/fluidez.css';
import './gs/leve.css';
import './gs/legivel.css';
import './gs/celular.css';
import './gs/profissional.css';
import './gs/pico.css';
import './gs/acabamento.css';
import './gs/tema';
import { initAnalytics } from './analytics';
import { iniciarDestaqueNumeros } from './gs/destaqueNumeros';
import { iniciarPicoFim } from './gs/pico';
import { recarregarParaVersaoNova } from './gs/importar';

// versão nova publicada com a página aberta: o Vite avisa que um pedaço antigo sumiu; recarrega em vez de quebrar
window.addEventListener('vite:preloadError', (ev) => { if (recarregarParaVersaoNova()) ev.preventDefault(); });

initAnalytics();
iniciarDestaqueNumeros();
iniciarPicoFim();

// PWA: guarda só o casco do app; nunca mexe em /api (public/sw.js)
if ('serviceWorker' in navigator && import.meta.env.PROD) {
  // se já havia uma versão guardada no aparelho, assim que a nova assume a página recarrega uma vez para mostrar a nova
  const havia = Boolean(navigator.serviceWorker.controller);
  let recarregou = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (havia && !recarregou) { recarregou = true; window.location.reload(); } });
  window.addEventListener('load', () => void navigator.serviceWorker.register('/sw.js').then((r) => {
    void r.update();
    // procura versão nova ao voltar para o app e a cada 30 minutos: achou, troca e recarrega sozinho (controllerchange)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') void r.update().catch(() => undefined); });
    window.setInterval(() => void r.update().catch(() => undefined), 30 * 60_000);
  }).catch(() => undefined));
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>
);

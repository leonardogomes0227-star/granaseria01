import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ehVersaoAntiga, recarregarParaVersaoNova } from './importar';

/* ---------- Se uma tela quebrar, a pessoa vê isto (e não uma tela em branco) ---------- */

export class ErroGlobal extends Component<{ children: ReactNode }, { erro: boolean; motivo: string; atualizando: boolean }> {
  state = { erro: false, motivo: '', atualizando: false };
  static getDerivedStateFromError(e: Error) {
    // versão nova publicada com a página aberta: recarrega sozinho em vez de mostrar erro
    if (ehVersaoAntiga(e) && recarregarParaVersaoNova()) return { erro: true, motivo: '', atualizando: true };
    return { erro: true, motivo: '', atualizando: false };
  }
  componentDidCatch(_e: Error, info: ErrorInfo) {
    // sem dados pessoais no log
    console.error('Erro de tela', info.componentStack?.split('\n')[1]?.trim());
  }
  render() {
    if (!this.state.erro) return this.props.children;
    if (this.state.atualizando) return <div className="gs-card gs-vazio" role="status"><b>Atualizando para a versão nova…</b><p>Só um instante.</p></div>;
    return (
      <div className="gs-card gs-vazio" role="alert">
        <b>Algo deu errado nesta tela</b>
        <p>Seus dados estão salvos. Tente de novo.</p>
        <button type="button" className="gs-btn" onClick={() => window.location.reload()}>Tentar de novo</button>
      </div>
    );
  }
}

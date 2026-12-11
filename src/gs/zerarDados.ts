// Começar do zero: a mesma limpeza que já existia em Meus dados.
// Esvazia a cópia no servidor (conta de e-mail e WhatsApp) sem sair da conta e sem mexer na assinatura,
// depois zera o aparelho. A sincronização que já existe (src/sync.ts e src/painel.ts) não é alterada:
// na próxima abertura ela encontra os dois lados vazios. gs-modo-app e o login ficam.

import { limparCopiaDoNumero, startPainelSync, stopPainelSync } from '../painel';
import { clearLocalData, limparCopiaDaConta, stopSync } from '../sync';
import { hoje } from './datas';
import { apagarTudo, getEstado, STORE_KEY } from './store';

export const PALAVRA_ZERAR = 'ZERAR';

const PREFERENCIAS_LOCAIS = ['gs-coach-conversa', 'gs-ocultar-valores', 'gs-ultima-conta'];

export function palavraZerarConfere(digitado: string): boolean {
  return digitado.trim().toUpperCase() === PALAVRA_ZERAR;
}

/** Arquivo com os dados de agora, para a pessoa guardar antes de zerar. */
export function baixarCopiaDosDados(): void {
  const blob = new Blob([JSON.stringify(getEstado(), null, 2)], { type: 'application/json' });
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = `grana-seria-${hoje()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** true = zerou. false = o servidor não confirmou e nada deste aparelho foi apagado. */
export async function zerarMeusDados(): Promise<boolean> {
  stopPainelSync();
  stopSync();
  const [numero, conta] = await Promise.all([limparCopiaDoNumero(), limparCopiaDaConta().catch(() => false)]);
  if (!numero || !conta) {
    void startPainelSync().catch(() => undefined);
    return false;
  }
  const nomeAntes = (() => { try { return localStorage.getItem('gs-nome'); } catch { return null; } })();
  apagarTudo();
  clearLocalData();
  for (const k of [STORE_KEY, ...PREFERENCIAS_LOCAIS]) {
    try { localStorage.removeItem(k); } catch { /* sem armazenamento */ }
  }
  if (nomeAntes) { try { localStorage.setItem('gs-nome', nomeAntes); } catch { /* sem armazenamento */ } }
  return true;
}

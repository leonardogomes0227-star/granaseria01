// Depois de publicar uma versão nova, a página que já estava aberta procura pedaços da versão antiga, que não existem mais.
// Nesse caso a página recarrega sozinha (pega a versão nova) em vez de mostrar erro.
// Proteção contra repetir sem fim: no máximo uma recarga a cada 20 segundos.

const CHAVE = 'gs-recarregou-em';

export const ehVersaoAntiga = (err: unknown) => /dynamically imported module|Importing a module script failed|error loading dynamically imported|Failed to fetch dynamically|ChunkLoadError|Loading chunk/i.test(String((err as Error)?.message ?? err));

/** Recarrega para a versão nova. Devolve false se acabou de recarregar (aí mostra o erro de verdade). */
export function recarregarParaVersaoNova(): boolean {
  try {
    const ultima = Number(sessionStorage.getItem(CHAVE) || 0);
    if (Date.now() - ultima < 20_000) return false;
    sessionStorage.setItem(CHAVE, String(Date.now()));
  } catch { /* sem storage: recarrega mesmo assim */ }
  window.location.reload();
  return true;
}

export function importarComRetry<T>(f: () => Promise<T>): Promise<T> {
  return f().catch((err) => {
    if (recarregarParaVersaoNova()) return new Promise<T>(() => undefined);
    throw err;
  });
}

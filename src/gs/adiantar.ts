import { useEffect } from 'react';

/** Com o app aberto e parado, já baixa as telas principais: tocar em Contas, Gastos, Dívidas ou Mais abre na hora. */
export function useAdiantarTelas(ligado = true) {
  useEffect(() => {
    if (!ligado) return;
    const ir = () => { for (const f of [() => import('./Areas'), () => import('./Mais'), () => import('./Dividas')]) void f().catch(() => undefined); };
    const w = window as Window & { requestIdleCallback?: (cb: () => void) => number; cancelIdleCallback?: (id: number) => void };
    if (w.requestIdleCallback && w.cancelIdleCallback) {
      const id = w.requestIdleCallback(ir);
      const cancelar = w.cancelIdleCallback;
      return () => cancelar(id);
    }
    const id = window.setTimeout(ir, 2500);
    return () => window.clearTimeout(id);
  }, [ligado]);
}

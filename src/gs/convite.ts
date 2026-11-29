// O convite da pessoa (link ?convite=CÓDIGO, guardado no aparelho) ainda vale? Só então os planos abrem.
import { useEffect, useState } from 'react';

export interface Convite { valido: boolean; ate: string | null }
const CHAVE = 'gs-convite';
const guardar = (v: string) => { try { localStorage.setItem(CHAVE, v); } catch { /* sem storage */ } };
const ler = () => { try { return localStorage.getItem(CHAVE); } catch { return null; } };

export function useConvite(): Convite {
  const [c, setC] = useState<Convite>({ valido: false, ate: null });
  useEffect(() => {
    const codigo = (new URLSearchParams(window.location.search).get('convite') ?? ler() ?? '').trim();
    if (!/^[A-Z0-9]{6}\.[a-f0-9]{16}$/.test(codigo)) return;
    fetch(`/api/fila?convite=${encodeURIComponent(codigo)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((j: Convite | null) => { if (j?.valido) { guardar(codigo); setC(j); } })
      .catch(() => undefined);
  }, []);
  return c;
}

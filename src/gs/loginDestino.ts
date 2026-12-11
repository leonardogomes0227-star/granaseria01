// Para onde o link do e-mail pode mandar. Só o nosso site, nunca um endereço de fora.

/** Link do e-mail: sempre a página inicial desta origem. Ignora qualquer caminho que a pessoa tente enfiar. */
export function urlDepoisDoLogin(origem: string): string {
  try {
    const u = new URL(origem);
    if (u.protocol !== 'https:' && u.protocol !== 'http:') throw new Error('protocolo');
    if (u.username || u.password) throw new Error('credencial');
    return `${u.origin}/`;
  } catch {
    return 'https://www.granaseria.com.br/';
  }
}

/** Caminho interno (o que a pessoa queria abrir antes de entrar). Endereço externo vira null. */
export function caminhoInterno(valor: string | null | undefined): string | null {
  if (!valor) return null;
  const bruto = valor.trim();
  if (!bruto.startsWith('/') || bruto.startsWith('//') || bruto.includes('\\') || bruto.includes('://')) return null;
  let decodificado = bruto;
  try { decodificado = decodeURIComponent(bruto); } catch { return null; }
  if (!decodificado.startsWith('/') || decodificado.startsWith('//') || decodificado.includes('\\') || decodificado.includes('://')) return null;
  try {
    const u = new URL(decodificado, 'https://granaseria.local');
    if (u.origin !== 'https://granaseria.local') return null;
    return `${u.pathname}${u.search}${u.hash}`;
  } catch {
    return null;
  }
}

/** O retorno do link do e-mail (Supabase) traz o token no fragmento ou um code na query. */
export function voltouDoEmail(url: URL): boolean {
  const hash = new URLSearchParams(url.hash.replace(/^#/, ''));
  if (hash.get('access_token')) return true;
  const tipo = hash.get('type');
  if (tipo === 'magiclink' || tipo === 'signup' || tipo === 'recovery') return true;
  const code = url.searchParams.get('code') ?? '';
  return /^[A-Za-z0-9_-]{20,}$/.test(code);
}

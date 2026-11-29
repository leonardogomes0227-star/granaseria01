// Quem está chamando: pelo token do link do WhatsApp ou pela sessão de e-mail do Supabase. null quando o token não vale.
import { findUserById } from '../account/db.js';
import { phoneFromWebLink } from '../whatsapp/hubdb.js';

export async function quemE(token: string): Promise<{ phone: string | null; email: string | null; criadoEm: string | null } | null> {
  const porLink = await phoneFromWebLink(token).catch(() => null);
  if (porLink) return { phone: porLink, email: null, criadoEm: null };
  const url = process.env.SUPABASE_URL?.replace(/\/$/, '');
  const chave = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !chave || token.split('.').length !== 3) return null;
  const res = await fetch(`${url}/auth/v1/user`, { headers: { apikey: chave, Authorization: `Bearer ${token}` } });
  if (!res.ok) return null;
  const u = (await res.json()) as { id?: string; email?: string | null; phone?: string | null; created_at?: string };
  let phone = u.phone ? u.phone.replace(/\D/g, '') : null;
  if (!phone && u.id) phone = (await findUserById(u.id).catch(() => null))?.phone ?? null;
  return { phone, email: u.email ?? null, criadoEm: u.created_at ?? null };
}

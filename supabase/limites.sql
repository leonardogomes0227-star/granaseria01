-- Contador de tentativas que vale para TODOS os servidores da Vercel (o contador em memória não valia).
-- Rode no SQL Editor do Supabase. Pode rodar de novo. Não mexe em nenhum dado existente.

create table if not exists public.limites (
  chave text primary key,
  n     integer     not null default 0,
  ate   timestamptz not null
);

alter table public.limites enable row level security;
revoke all on table public.limites from anon, authenticated;

-- Conta uma tentativa na janela e devolve quantas já houve.
create or replace function public.limite_contar(p_chave text, p_janela_s integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare r integer;
begin
  insert into public.limites as l (chave, n, ate)
  values (left(p_chave, 200), 1, now() + make_interval(secs => greatest(p_janela_s, 1)))
  on conflict (chave) do update
    set n   = case when l.ate < now() then 1 else l.n + 1 end,
        ate = case when l.ate < now() then now() + make_interval(secs => greatest(p_janela_s, 1)) else l.ate end
  returning n into r;
  if random() < 0.02 then
    delete from public.limites where ate < now() - interval '1 day';
  end if;
  return r;
end $$;

-- Quantas tentativas valem agora (0 se a janela já acabou).
create or replace function public.limite_ver(p_chave text)
returns integer
language sql
security definer
set search_path = public
stable
as $$
  select coalesce((select case when ate > now() then n else 0 end from public.limites where chave = left(p_chave, 200)), 0);
$$;

revoke all on function public.limite_contar(text, integer) from public, anon, authenticated;
revoke all on function public.limite_ver(text) from public, anon, authenticated;
grant execute on function public.limite_contar(text, integer) to service_role;
grant execute on function public.limite_ver(text) to service_role;

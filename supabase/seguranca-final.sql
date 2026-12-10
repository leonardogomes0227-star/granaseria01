-- Aplicado em producao em 2026-12-09 (via API). Fecha tabelas antigas e a funcao handle_new_user para visitantes. Pode rodar de novo.
revoke all on table public.gastos, public.diagnosticos, public.profiles from anon;
revoke truncate, references, trigger on table public.gastos, public.diagnosticos, public.profiles from authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;

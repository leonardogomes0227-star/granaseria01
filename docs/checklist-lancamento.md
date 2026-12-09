# Checklist de lançamento (conferido em 09/12/2026)

## Feito e conferido
- Dados: visitante sem login recebe 401 em todas as tabelas sensíveis.
- Banco só com conexão SSL; backup diário (7 dias); limite de tentativas no banco.
- WhatsApp: assinatura da Meta, links com hash, saída da IA filtrada, mensagem repetida ignorada, mídia só de domínios da Meta.
- Site: página de vendas nova, privacidade (LGPD), termos, 9 páginas respondendo 200, cabeçalhos de segurança.
- Código: 681 testes, tipos ok, 0 vulnerabilidades, nenhum segredo no repositório.
- Login do Supabase aponta para www.granaseria.com.br.

## Depende do dono (ordem de prioridade)
### Urgente
1. Trocar as chaves expostas no chat: `SUPABASE_SERVICE_ROLE_KEY`, `WHATSAPP_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN`. Depois de trocar, fazer Redeploy na Vercel e atualizar o token de verificação no webhook da Meta.
2. E-mail de login próprio (Resend + registros no Registro.br + SMTP no Supabase).
3. Compra de teste completa (Pix R$30, webhook Cakto, acesso, WhatsApp) e reembolso depois.
4. Limite de gasto mensal na Anthropic.
5. Verificação em duas etapas: GitHub, Vercel, Supabase, Cakto, Meta.
6. Apagar o token `claude-conferencia` no Supabase.

### Primeira semana
7. Vercel Pro (Hobby é só uso não comercial).
8. Variáveis novas na Vercel: `METRICS_SALT`, `CRON_SECRET`, `ADMIN_SECRET`, `CONVITE_SECRET` (valores longos e aleatórios).
9. Monitor de site fora do ar (UptimeRobot).
10. Canal de suporte definido.
11. Decidir sobre `WHATSAPP_OPEN=true` no lançamento.
12. Telefone do MEI na Receita.

## Pode esperar
Rota inexistente com status 404, contador de uso atômico, apagar contas inativas, limpar `wa_processed`, atualizar bibliotecas, reduzir CSS.

## Decidido deixar como está
Banco aberto a qualquer IP (a Vercel precisa), PITR desligado, proteção de senha vazada (não usamos senha). Nunca ligar `ENCRYPTION_AT_REST` sem guardar a chave em dois lugares.

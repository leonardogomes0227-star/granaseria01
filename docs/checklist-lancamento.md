# Checklist de lançamento (atualizado em 09/12/2026, manhã)

## Feito e conferido
- Dados: visitante sem login recebe 401 em todas as 13 tabelas sensíveis; sem cadastro anônimo; sem arquivos públicos.
- `service_role` do Supabase trocada por chave `sb_secret_` nova e as chaves legadas (JWT) desativadas. Bot testado depois (responde e registra).
- 2FA ligado: Gmail (os dois), GitHub, Vercel, Supabase.
- Banco só com SSL; backup diário (7 dias); limite de tentativas no banco.
- WhatsApp: assinatura da Meta, links com hash, saída da IA filtrada, mensagem repetida ignorada, mídia só de domínios da Meta.
- Webhook da Cakto exige segredo. Sem `ANTHROPIC_API_KEY` na Vercel: custo de IA zero.
- Site: página de vendas nova, privacidade (LGPD), termos. 681 testes, tipos ok, 0 vulnerabilidades, nenhum segredo no repositório.

## Para a noite (nesta ordem)
1. E-mail de login pelo Resend: criar conta, adicionar `granaseria.com.br`, colocar os registros no Registro.br (o DNS está lá), esperar verificar, configurar SMTP no Supabase (Authentication → Emails). Depois subir `rate_limit_email_sent`.
2. Trocar as 3 chaves que ainda faltam: `WHATSAPP_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_VERIFY_TOKEN` (atualizar na Vercel, no webhook da Meta, e Redeploy).
3. Compra de teste: Pix de R$30, ver se a Cakto libera o acesso (o Security Checkpoint da Vercel pode barrar o webhook; conferir em Firewall), e pedir reembolso.
4. Apagar o token `claude-conferencia` no Supabase (Account preferences → Access Tokens).

## Primeira semana
- 2FA na Cakto e na Meta.
- Vercel Pro (Hobby é só uso não comercial).
- UptimeRobot.
- Variáveis novas na Vercel: `METRICS_SALT`, `CRON_SECRET`, `ADMIN_SECRET`, `CONVITE_SECRET` (valores longos e aleatórios; apagar o arquivo de chaves depois).
- Canal de suporte; decidir `WHATSAPP_OPEN=true`; telefone do MEI na Receita.
- Decidir sobre a IA: ligar a `ANTHROPIC_API_KEY` (com limite de gasto) ou tirar do site a promessa de leitura de fatura.

## Pode esperar
Rota inexistente com 404, contador de uso atômico, apagar contas inativas, limpar `wa_processed`, atualizar bibliotecas, reduzir CSS.

## Decidido deixar como está
Banco aberto a qualquer IP (a Vercel precisa), PITR desligado. Nunca ligar `ENCRYPTION_AT_REST` sem guardar a chave em dois lugares.

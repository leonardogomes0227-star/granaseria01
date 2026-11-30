# O que fazer hoje à noite (só você consegue: são as suas contas)

Tudo o que é código já está pronto e no ar. Falta configurar 5 coisas. Leva uns 15 minutos.
Marque cada uma quando terminar.

## 0. Para testar agora de tarde (sem a Meta)
Abra **https://www.granaseria.com.br/testar-bot**, entre com o e-mail `leonardogomes0227@gmail.com` e converse com o bot ali.
É a mesma conversa do WhatsApp. O que você anotar entra de verdade na sua conta. Esta tela é só do dono.

## 1. WhatsApp não chega: o endereço do webhook (causa mais provável)
O endereço **sem www** (`granaseria.com.br`) redireciona para o www, e a Meta não segue redirecionamento: a mensagem nunca chega no bot.

Faça **um** dos dois:

**A. Na Vercel (mais fácil, não precisa digitar token)**
1. vercel.com → projeto **granaseria01** → **Settings** → **Domains**.
2. Ache `granaseria.com.br` (sem www), que diz "Redirects to www.granaseria.com.br". Clique em **Edit**.
3. Troque para **Connect to an environment → Production**. Salve.

**B. Na Meta**
1. developers.facebook.com → seu app → **WhatsApp → Configuração → Webhook → Editar**.
2. **URL de retorno:** `https://www.granaseria.com.br/api/whatsapp` (com www).
3. **Token de verificação:** o mesmo valor de `WHATSAPP_VERIFY_TOKEN` da Vercel.
4. **Verificar e salvar**. Confira que o campo **messages** está assinado.

Depois, mande "menu" no WhatsApp. Se continuar mudo, vá ao item 2.

## 2. Token do WhatsApp vencido (segunda causa mais provável)
O token de teste da Meta vale só 24 horas. Se o bot recebe a mensagem mas não responde, é isso.
1. Meta Business → **Configurações do negócio → Usuários → Usuários do sistema** → crie um (Admin).
2. **Gerar token** do app, com as permissões `whatsapp_business_messaging` e `whatsapp_business_management`, validade **Nunca**.
3. Na Vercel: **Settings → Environment Variables** → `WHATSAPP_TOKEN` → cole o token novo → **Save**.
4. **Deployments → ⋯ no último → Redeploy**.

## 3. Vercel: duas variáveis
Em **Settings → Environment Variables** (marque **Production**), depois **Redeploy**:
- `ANTHROPIC_API_KEY` = a chave da IA (começa com `sk-ant-`, pegue em console.anthropic.com → API Keys). Liga as perguntas abertas no bot, a leitura de foto/fatura e o chat de investimentos.
- `ALLOWED_NUMBERS` = os números que entram sem pagar além do seu (amigos, namorada), com DDD, separados por vírgula. O seu número e o seu e-mail já estão liberados no código.

## 4. Supabase: uma tabela
1. supabase.com → projeto → **SQL Editor → New query**.
2. Cole o conteúdo de `supabase/seguranca-extra.sql` (pasta `supabase` do projeto no GitHub) e clique **Run**. Tem que aparecer "Success".
3. Em **Database → Backups**, confira se há cópias diárias.

## 5. Cakto: página de obrigado
Nos dois produtos (mensal e anual), em **Página de obrigado / redirecionar após a compra**, coloque:
`https://www.granaseria.com.br/obrigado`

## Depois de tudo
1. Mande "menu" no WhatsApp: deve chegar o menu completo.
2. Faça uma compra de teste no link de R$ 20 (fundador) ou na do anual com outro número e confira que o link de acesso chega no WhatsApp.
3. **Me escreva "feito"** que eu confiro tudo no site de verdade.

## Para tirar quando não precisar mais
A tela `/testar-bot` e o seu e-mail liberado no código (arquivo `server/acesso/portao.ts`, lista `DONOS_EMAIL`) são só do dono. Pode deixar.

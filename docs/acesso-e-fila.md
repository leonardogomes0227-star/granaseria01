# Fila de espera, convite, preço de fundador e corte de acesso

Nada disto liga sozinho. Enquanto você não fizer os passos 1 a 3, o app continua aberto para todos.

## 1. Banco de dados (uma vez)
Supabase → SQL Editor → cole e rode `supabase/acesso.sql`. Cria `fila_espera` e `acessos` (só o servidor lê e grava).

## 2. Variáveis na Vercel
| Variável | Para quê |
|---|---|
| `CAKTO_WEBHOOK_SECRET` | segredo do aviso de pagamento da Cakto (você escolhe; o mesmo vai no passo 3) |
| `ADMIN_SECRET` | já existe; protege a lista da fila e o botão de chamar os próximos |
| `ACESSO_CORTE` | data limite de quem já usava, em ISO. Ex.: `2026-12-10T23:59:00-03:00` |
| `ACESSO_NOVOS_DESDE` | **quem chega depois não ganha o prazo**. Conta por e-mail: vale a data de criação. Só WhatsApp: vale o primeiro gasto ou mensagem do número. Sem essa variável, **ninguém** ganha prazo (só entra quem pagou). Ex.: `2026-11-30T00:00:00-03:00` |
| `ACESSO_MODO` | `convite` liga a trava: **só entra quem pagou** (ou está no prazo de fundador). Sem ela, ninguém é cortado |
| `ALLOWED_NUMBERS` | o seu número (e de quem testa): entra sempre, no app e no WhatsApp, sem pagar |

## 3. Aviso de pagamento (Cakto)
Cakto → Integrações → Webhooks → adicionar:
- **URL:** `https://www.granaseria.com.br/api/cakto`
- **Segredo:** o mesmo de `CAKTO_WEBHOOK_SECRET`
- **Eventos:** compra aprovada, renovação, cancelamento, reembolso, chargeback.

Faça uma compra de teste e olhe os logs da Vercel (`cakto: ...`): confirma que o aviso chegou. O servidor reconhece **preço de fundador pelo valor pago**: mensal até R$ 25 e anual abaixo de R$ 250. Se mudar os preços, ajuste em `api/cakto.ts`.

## 4. A trava (com `ACESSO_MODO=convite`)
Quem decide é o servidor, não a tela. Fechado por padrão: na dúvida, **não** libera.
- **App:** sem login, pede para entrar. Logado sem pagamento, mostra o convite/fila. Se o servidor não responde, vale a última resposta boa da mesma pessoa por até 3 dias (para quem está sem internet); sem ela, "tentar de novo".
- **WhatsApp:** o bot só responde a quem pagou. Os outros recebem (até 3 vezes por dia) o aviso com a fila e a dica "acabou de pagar? mande *entrar* de novo". O link de entrada (*entrar*, *painel*) também só sai para quem pagou.
- **Servidor:** painel, lançamentos, coach, leitor de fatura e as IAs recusam (402) quem não tem acesso. Baixar e apagar os próprios dados continua aberto (LGPD).
- **Reembolso e chargeback cortam na hora.** Cancelamento simples vale até o fim do período pago.
- **Telefone:** o número da Cakto e o do WhatsApp são comparados no mesmo formato (com ou sem 55, com ou sem o nono dígito).

### Como a pessoa recebe o acesso
1. Paga na Cakto → a Cakto avisa o servidor (`/api/cakto`) em segundos → o acesso fica gravado pelo **WhatsApp e e-mail da compra**.
2. A Cakto manda a pessoa para `/obrigado` → botão **Receber meu acesso no WhatsApp** (abre a conversa com *entrar*).
3. O bot confere o pagamento e responde com o **link pessoal** → um toque e o app abre, sem senha. Quem preferir usa **Entrar com e-mail** (o mesmo da compra).

### Liberar alguém na mão (pagou com outro número, cortesia)
```
curl -X POST https://www.granaseria.com.br/api/acesso \
  -H "Authorization: Bearer SEU_ADMIN_SECRET" -H "Content-Type: application/json" \
  -d '{"whatsapp":"67999999999","dias":35}'
```
Use `"email"` no lugar de `"whatsapp"` se for o caso, e `"cortesia": true` para liberar sem prazo de pagamento.

## 5. Como funciona para a pessoa
- **Quem já usava** (modo `convite`): vê um aviso com o prazo e os dois links de fundador (mensal e anual). Até `ACESSO_CORTE` o acesso segue. Depois, sem assinatura, o app mostra "acesso encerrado", com os links, **Baixar os meus dados** e o contato.
- **Quem chega agora:** entra na fila na página inicial (nome + WhatsApp). A posição é real e sobe 5 lugares por indicação. Se criar conta sem convite (depois de `ACESSO_NOVOS_DESDE`), vê "O Grana Séria é por convite", com o botão da fila, e não o preço de fundador.
- **/planos:** os botões de assinar também só abrem para quem tem convite válido.
- **Convite:** você chama os próximos (passo 6). A resposta já traz o `link` de cada pessoa (`https://www.granaseria.com.br/?convite=CÓDIGO.assinatura`). Só esse link assinado destrava os planos: o código de indicação sozinho não vale. A assinatura usa `CONVITE_SECRET` (ou `ADMIN_SECRET` se não houver).

## 6. Chamar a próxima onda
```
curl -X POST https://www.granaseria.com.br/api/fila \
  -H "Authorization: Bearer $ADMIN_SECRET" -H "Content-Type: application/json" \
  -d '{"acao":"convidar","quantidade":50,"dias":7}'
```
Devolve `nome`, `whatsapp`, `codigo`, `ate` e o `link` do convite de cada chamado. Para ver a fila toda: `GET /api/fila?lista=1` com o mesmo cabeçalho.

## 7. Mensagens (WhatsApp)
Mensagens que **você** inicia precisam de modelo aprovado pela Meta. Textos sugeridos:

**Fundadores (quem usa com frequência)**
> Oi, {nome}! Você está com a gente desde o começo e isso fez diferença no Grana Séria. Estamos abrindo o plano oficial e quero que você continue com preço de fundador: R$ 20 por mês (ou R$ 200 por ano), fixo enquanto a assinatura estiver ativa. O seu acesso segue liberado até {data}. Garanta aqui: {link}. Se preferir não continuar, tudo bem: dá para baixar os seus dados em Meus dados.

**Convite da fila**
> {nome}, a sua vez chegou. O seu convite do Grana Séria vale até {data}: {link do convite}.

**Lembrete (um dia antes do fim)**
> {nome}, o seu convite vence amanhã. Garanta a sua vaga: {link do convite}.

Enquanto os modelos não estão aprovados, o bot só responde a quem escreveu nas últimas 24 horas.

## 8. Lançar com segurança
1. Rode o passo 1 e teste a fila na página pública.
2. Configure o webhook (passo 3) e faça uma compra de teste.
3. Defina `ACESSO_CORTE` com uma data **a pelo menos 10 dias** e `ACESSO_NOVOS_DESDE` com a data de hoje.
4. Só então coloque `ACESSO_MODO=convite`. Para desfazer na hora: apague a variável.
5. Em qualquer erro do servidor de acesso o app **libera**: cortar só acontece quando o servidor tem certeza.

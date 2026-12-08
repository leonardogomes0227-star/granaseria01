import { Link } from 'react-router-dom';

function PageShell({
  title,
  kicker,
  children,
}: {
  title: string;
  kicker: string;
  children: React.ReactNode;
}) {
  return (
    <div className="page-wrap anim-in">
      <div className="kicker"><span className="wedge" />{kicker}</div>
      <h1>{title}</h1>
      <div className="page-body">{children}</div>
    </div>
  );
}

export function PrivacyPage() {
  return (
    <PageShell title="Política de privacidade" kicker="Legal">
      <p><small>Última atualização: 8 de dezembro de 2026.</small></p>
      <p>
        Esta página explica, sem juridiquês, quais dados o Grana Séria guarda, para quê, com quem passam e como você
        apaga tudo. Seguimos a Lei Geral de Proteção de Dados (LGPD, Lei 13.709/2018). Não vendemos seus dados e não
        os usamos para publicidade de terceiros.
      </p>
      <h3>Quem é o responsável</h3>
      <p>
        O Grana Séria é operado por 69.557.683 Leonardo Gomes Baloque, CNPJ 69.557.683/0001-89, responsável pelo
        tratamento dos seus dados (controlador, na LGPD). O canal para qualquer pedido sobre dados está no fim desta página.
      </p>
      <h3>Quais dados guardamos</h3>
      <ul>
        <li><b>Do diagnóstico e do caderno:</b> renda, gastos, contas, dívidas, metas, reserva e o nome que você informar.</li>
        <li><b>De acesso:</b> seu e-mail (para o link de entrada, sem senha) e/ou seu número de WhatsApp.</li>
        <li><b>Do WhatsApp:</b> o número, os gastos que você registra (valor, descrição e categoria), suas preferências de lembrete e as respostas das ferramentas que você usa por lá.</li>
        <li><b>Da assinatura:</b> se o plano está ativo, renovado ou cancelado. Dados de cartão e Pix <b>não</b> passam por nós: ficam no checkout da Cakto.</li>
        <li><b>De uso:</b> contagens de uso das telas, sem valores em reais e sem identificar você.</li>
      </ul>
      <p>Não pedimos senha de banco, não conectamos contas bancárias e não pedimos dados sensíveis (saúde, religião, etc.).</p>
      <h3>Para que usamos e em qual base legal</h3>
      <ul>
        <li>Calcular seu plano, mostrar seus números e lembrar suas contas: <b>execução do contrato</b> do serviço que você pediu.</li>
        <li>Liberar e manter seu acesso depois do pagamento: <b>execução do contrato</b>.</li>
        <li>Medir o que funciona para melhorar o app: <b>legítimo interesse</b>, com métricas sem identificação.</li>
        <li>Guardar registros de pagamento e atender a pedidos legais: <b>cumprimento de obrigação legal</b>.</li>
        <li>Envio de mensagens opcionais, como o lembrete mensal: <b>seu consentimento</b>, que você desliga quando quiser.</li>
      </ul>
      <h3>Onde seus dados ficam</h3>
      <p>
        Sem conta, tudo fica apenas no seu navegador. Para apagar, use "Apagar tudo" em Meus dados ou limpe os dados do site.
      </p>
      <p>
        Se você entra com e-mail ou pelo link do WhatsApp, uma cópia do seu caderno (plano, gastos, dívidas, nome e o
        restante) é guardada no nosso banco de dados (Supabase), ligada à sua conta ou ao seu número, para o site e o
        WhatsApp mostrarem a mesma coisa em qualquer aparelho. Só você, autenticado, acessa essa cópia. O link de acesso
        é pessoal: não compartilhe.
      </p>
      <h3>Com quem os dados passam</h3>
      <p>Usamos prestadores para o serviço funcionar. Cada um recebe só o necessário:</p>
      <ul>
        <li><b>Supabase</b>: banco de dados e login.</li>
        <li><b>Vercel</b>: hospedagem do site e dos serviços do servidor.</li>
        <li><b>Meta (WhatsApp)</b>: entrega as mensagens trocadas com o bot.</li>
        <li><b>Cakto</b>: pagamento e confirmação da assinatura.</li>
        <li><b>Anthropic (Claude)</b>: leitura de fatura e entendimento de mensagens complexas, detalhado abaixo.</li>
        <li><b>Plausible</b>: métricas de uso sem cookies. O Pixel da Meta, se estiver ligado, recebe só o nome das páginas e ações, nunca seus números.</li>
      </ul>
      <p>Também podemos informar dados a autoridades quando a lei exigir.</p>
      <h3>Inteligência artificial</h3>
      <p>
        <b>Leitor de fatura:</b> o PDF ou a foto é enviado à Anthropic só para ler e devolver o resultado. Não guardamos o
        arquivo. Evite enviar documentos com dados que você não quer compartilhar.
      </p>
      <p>
        <b>Assistente no WhatsApp:</b> mensagens simples ("gastei 35 no mercado") são entendidas pelo nosso próprio
        sistema. Quando a frase é mais complexa (pergunta, vários gastos, correção), o texto e um resumo dos seus gastos
        do mês vão para a Anthropic apenas para entender e responder. Seu número de telefone, nome e e-mail não são enviados.
      </p>
      <p>
        <b>Coach e chat de investimentos:</b> quando a conversa com IA está ligada, enviamos sua pergunta e um resumo dos
        números, sem nome, telefone ou e-mail. <b>Áudios</b>, quando a transcrição está ligada, seguem para o serviço de
        transcrição configurado e não ficam gravados por nós.
      </p>
      <h3>Transferência para outros países</h3>
      <p>
        Alguns prestadores acima (como Supabase, Vercel, Meta e Anthropic) podem processar dados fora do Brasil. Nesses
        casos, o envio acontece para cumprir o serviço que você pediu e com prestadores que adotam medidas de segurança
        e contratos de proteção de dados, conforme a LGPD.
      </p>
      <h3>Como protegemos</h3>
      <ul>
        <li>Conexão criptografada (HTTPS) em todo o site e nas APIs.</li>
        <li>Banco com acesso por regras: cada pessoa só alcança os próprios dados.</li>
        <li>Status de assinatura gravado só no servidor, conferido por segredo. O navegador não consegue se declarar assinante.</li>
        <li>Chaves e segredos ficam no servidor, nunca no código do site. Nos registros técnicos, o número de WhatsApp aparece só pelos 4 últimos dígitos e o texto das mensagens não é registrado.</li>
        <li>Painel interno protegido por senha própria.</li>
      </ul>
      <p>
        Nenhum sistema é 100% seguro. Se houver um incidente que possa causar risco relevante a você, avisaremos você e
        a Autoridade Nacional de Proteção de Dados (ANPD), como a lei determina.
      </p>
      <h3>Por quanto tempo guardamos</h3>
      <p>
        Enquanto sua conta existir. Pedindo a exclusão, apagamos a cópia da conta, o vínculo do WhatsApp e os gastos
        registrados em até 15 dias. Registros de pagamento podem ser mantidos pelo prazo exigido em lei. Cópias de segurança
        do banco seguem o prazo do provedor e não são usadas para outra finalidade.
      </p>
      <h3>Seus direitos</h3>
      <p>
        Pela LGPD você pode: confirmar que tratamos seus dados, acessá-los, corrigi-los, exportá-los, apagá-los, pedir
        informação sobre com quem compartilhamos, revogar um consentimento e se opor a um tratamento. Em Meus dados, dentro do
        app, você exporta tudo e usa "Apagar tudo". Pelo WhatsApp, é só mandar <b>"apagar meus dados"</b>. Outros pedidos,
        pelo canal abaixo. Respondemos em até 15 dias. Você também pode reclamar à ANPD (gov.br/anpd).
      </p>
      <h3>Crianças e adolescentes</h3>
      <p>O Grana Séria é voltado a maiores de 18 anos. Não coletamos dados de menores de propósito; se soubermos, apagamos.</p>
      <h3>Armazenamento no seu aparelho</h3>
      <p>
        Usamos o armazenamento local do navegador (não cookies de publicidade) para guardar seu caderno, sua preferência de
        tema e para o app funcionar offline. Você apaga isso limpando os dados do site.
      </p>
      <h3>Mudanças nesta política</h3>
      <p>Se mudarmos algo importante, atualizamos a data no topo e avisamos no app.</p>
      <h3>Contato</h3>
      <p>
        Para exercer seus direitos ou tirar dúvidas, fale com o Grana Séria pelo WhatsApp oficial do serviço (o mesmo do
        bot) ou use o canal de suporte indicado ao assinar. Para apagar rapidamente, mande "apagar meus dados".
      </p>
    </PageShell>
  );
}

export function TermsPage() {
  return (
    <PageShell title="Termos de uso" kicker="Legal">
      <h3>O que é a Grana Séria</h3>
      <p>
        A Grana Séria é uma ferramenta de educação financeira baseada nos princípios do livro <i>O Homem Mais
        Rico da Babilônia</i>. Ela gera um diagnóstico e um plano de ação personalizados a partir das informações
        que você informa.
      </p>
      <h3>Não é consultoria financeira</h3>
      <p>
        A Grana Séria não é uma consultoria financeira registrada, não substitui o aconselhamento de um
        profissional certificado e não garante resultados financeiros. As projeções mostradas (incluindo a
        projeção de 10 anos) são estimativas baseadas nos dados informados e em premissas de rendimento, não uma
        promessa de retorno.
      </p>
      <h3 id="reembolso">Política de reembolso</h3>
      <p>
        Se você não ficar satisfeito, pode solicitar reembolso integral em até 7 dias corridos
        após a compra, pelo mesmo canal usado no pagamento (Cakto, ou a plataforma indicada no checkout).
      </p>
      <h3>Uso do serviço</h3>
      <p>
        Você é responsável pela veracidade das informações que insere no diagnóstico. Resultados e planos de
        ação dependem diretamente da precisão desses dados.
      </p>
    </PageShell>
  );
}

export function NotFoundPage() {
  return (
    <div className="page-wrap anim-in" style={{ textAlign: 'center', maxWidth: 560 }}>
      <p className="kicker" style={{ justifyContent: 'center' }}>Página não encontrada</p>
      <h1 style={{ marginBottom: 16 }}>Esse endereço não existe.</h1>
      <p className="wizard-sub" style={{ marginBottom: 28 }}>
        O link pode ter mudado. Volte ao início, veja os planos ou leia as perguntas frequentes.
      </p>
      <div className="gs-acoes" style={{ justifyContent: 'center' }}>
        <Link to="/" className="btn-primary">Voltar ao início</Link>
        <Link to="/planos" className="gs-btn sec">Ver planos</Link>
        <Link to="/faq" className="gs-btn sec">Perguntas frequentes</Link>
      </div>
    </div>
  );
}

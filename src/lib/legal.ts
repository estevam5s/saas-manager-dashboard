export type Secao = { h: string; p?: string[]; l?: string[] };
export type DocLegal = { slug: string; titulo: string; resumo: string; secoes: Secao[] };

/** Mudou o texto? Atualize as duas datas. */
export const LEGAL_DATA = "26 de dezembro de 2026";
export const LEGAL_ISO = "2026-12-26";
/** Endereço medido pelo Portal de Sistemas para o quadro do SLA. */
export const LEGAL_URL = "https://manager.sysresearch.com.br";

/** Os textos descrevem o que o código faz hoje. Mudou cookie, login ou fornecedor, mude aqui também. */
export const LEGAL: DocLegal[] = [
  {
    slug: "termos",
    titulo: "Termos de Uso",
    resumo: "O que você pode e não pode fazer, e o que esperar do sistema.",
    secoes: [
      {
        h: "1. O que é",
        p: [
          "O Saastra reúne uma vitrine de sistemas prontos e um painel para acompanhar clientes, assinaturas, receita e métricas de SaaS.",
          "O estado de cada sistema da vitrine vem de um monitor próprio, e os preços vêm da Stripe.",
        ],
      },
      {
        h: "2. Quem pode usar",
        p: [
          "A vitrine e as páginas públicas são abertas a todos. O painel é de quem tem conta e entra pela tela de login.",
          "Quem tem acesso responde pela própria senha e avisa se desconfiar de uso por outra pessoa.",
        ],
      },
      {
        h: "3. O que não pode",
        p: [
          "Tentar entrar sem autorização, testar senhas, derrubar o serviço ou procurar falhas sem combinar antes. Se achou uma falha, avise pelo formulário de contato.",
          "Usar a vitrine para copiar em massa os dados dos sistemas ou os textos dela.",
          "Copiar telas, textos ou marca para se passar pelo sistema.",
        ],
      },
      {
        h: "4. Limites",
        p: [
          "As métricas dependem dos dados ligados ao painel. A vitrine pode mostrar um sistema que mudou há poucos minutos.",
          "O sistema é oferecido como está. O responsável responde por danos causados por dolo ou culpa e nos casos em que a lei não permite afastar a responsabilidade, inclusive o Código de Defesa do Consumidor quando ele se aplicar.",
        ],
      },
      {
        h: "5. Preço",
        p: [
          "Os preços estão em [Planos](/#pricing). Os planos pagos por mês ou por ano têm 7 dias de teste antes da primeira cobrança.",
          "Quem contrata pela internet pode desistir em até 7 dias e receber o valor de volta (Código de Defesa do Consumidor, art. 49). Cancelar interrompe as cobranças seguintes, e o acesso segue até o fim do período pago.",
        ],
      },
      {
        h: "6. Mudanças, lei e foro",
        p: [
          "Se estes termos mudarem, a data no topo da página muda junto.",
          "Vale a lei brasileira. O foro é o da comarca de Florianópolis, Santa Catarina, sem tirar do consumidor o direito de usar o foro da própria cidade.",
        ],
      },
      {
        h: "7. Renovação, preço e aceite",
        p: [
          "A assinatura renova sozinha no fim de cada mês ou ano, pelo valor mostrado antes do pagamento, até você cancelar. O preço da tela é o total: não há taxa extra.",
          "Antes de pagar você marca que leu e aceita estes termos. Guardamos a data, o plano e a versão aceita. O pedido de reembolso dos 7 dias pode ser feito na tela de cobrança, em Meus dados.",
        ],
      },
      {
        h: "8. Menores de idade",
        p: [
          "As contas são para maiores de 18 anos. Quem tem de 16 a 17 anos só usa com autorização dos pais ou do responsável, e não criamos conta para menores de 16.",
          "O sistema não foi feito para crianças e não pede dados delas. Se souber de uma conta de criança, avise pelo [formulário de contato](https://www.estevamsouza.com.br/contact) e nós apagamos.",
        ],
      },
    ],
  },
  {
    slug: "privacidade",
    titulo: "Política de Privacidade",
    resumo: "Quais dados são tratados, para quê e com quem.",
    secoes: [
      {
        h: "1. Quem é responsável",
        p: [
          "O sistema é feito e mantido por Estevam Souza, desenvolvedor, pessoa física, no Brasil. Fale por aqui: [formulário de contato](https://www.estevamsouza.com.br/contact). Ele é o controlador dos dados de visita, de contato, de conta e de cobrança.",
          "Para os dados que cada cliente guarda sobre outras pessoas (clientes, faturas, tarefas e registros dos sistemas dele), quem decide é o cliente (controlador), e Estevam Souza só trata os dados em nome dele (operador).",
        ],
      },
      {
        h: "2. Dados de quem visita o site",
        p: ["Base legal: legítimo interesse em manter o site seguro e responder quem escreve (LGPD, art. 7º, IX)."],
        l: [
          "Contato: nome, e-mail e a mensagem que você escrever no formulário ou no chat.",
          "Registro técnico do servidor: IP, horário e endereço pedido, para segurança e para resolver defeitos.",
        ],
      },
      {
        h: "3. Dados de quem entra no sistema",
        l: [
          "Conta: nome, e-mail, foto (se enviada) e senha (só o resumo, no serviço de login).",
          "Painel: sistemas, tarefas, finanças, campanhas e mensagens que você registra.",
          "Assinatura: plano, situação e identificação do pagamento na Stripe.",
        ],
      },
      {
        h: "4. Inteligência artificial",
        p: [
          "A importação de portfólio pode enviar a um modelo de IA o texto que você escolher, para organizar os campos. Só acontece quando você pede.",
        ],
      },
      {
        h: "5. Com quem os dados passam",
        p: ["Nada é vendido nem usado para anúncio de terceiros. Pode haver entrega por ordem judicial."],
        l: [
          "Vercel, Estados Unidos: hospeda as páginas e as rotas do sistema e registra os pedidos recebidos.",
          "Supabase, Estados Unidos: banco de dados, arquivos e logins.",
          "Stripe, Estados Unidos e Irlanda: pagamento das assinaturas. O número do cartão é digitado na página dela e não passa por este sistema.",
          "Google, Estados Unidos: entrada com a conta Google, para quem escolhe esse botão.",
          "Telegram: entrega o código da segunda etapa do login do administrador.",
          "Provedor de e-mail: entrega os avisos da conta e as mensagens dos formulários.",
          "Contabo, empresa da Alemanha: servidor próprio onde fica o atendimento pelo chat do site (Chatwoot).",
          "OpenRouter, Estados Unidos: encaminha o pedido aos modelos de inteligência artificial, só quando você usa um recurso de IA.",
        ],
      },
      {
        h: "6. Fora do Brasil",
        p: [
          "Parte desses fornecedores fica fora do Brasil, e a transferência segue os contratos de tratamento de dados que cada um oferece (LGPD, arts. 33 a 36).",
        ],
      },
      {
        h: "7. Por quanto tempo",
        p: ["Os prazos estão na [Política de Retenção e Descarte](/legal/retencao)."],
      },
      {
        h: "8. Seus direitos",
        p: [
          "Você pode pedir confirmação, acesso, correção, cópia ou eliminação dos seus dados, e se opor ao tratamento, pelo [formulário de contato](https://www.estevamsouza.com.br/contact). A resposta sai em até 15 dias. Se não ficar satisfeito, procure a [ANPD](https://www.gov.br/anpd).",
        ],
      },
      {
        h: "9. Baixar os seus dados e pedir a exclusão",
        p: [
          "Quem tem conta baixa uma cópia dos dados e pede a exclusão na tela de cobrança, em Meus dados. O pedido fica registrado e a resposta sai em até 15 dias.",
          "Quem não tem conta pede pelo [formulário de contato](https://www.estevamsouza.com.br/contact).",
        ],
      },
      {
        h: "10. Inteligência artificial",
        p: [
          "A IA é usada só pela administração, para resumir projetos do portfólio. Dados de clientes não são enviados a ela nem usados para treinar modelos.",
        ],
      },
      {
        h: "11. E-mails",
        p: [
          "Mandamos só e-mails sobre a conta e o pagamento. Não mandamos propaganda. Se isso mudar, vamos pedir uma autorização separada, que você poderá retirar em qualquer mensagem.",
        ],
      },
    ],
  },
  {
    slug: "cookies",
    titulo: "Política de Cookies",
    resumo: "O que fica guardado no seu navegador.",
    secoes: [
      {
        h: "1. Visitando o site",
        p: ["Visitar as páginas públicas não grava cookie de anúncio nem de medição."],
        l: [
          "A resposta ao aviso de cookies fica guardada no navegador, com a data, para o aviso não voltar. Para mudar, use Preferências de cookies no rodapé.",
          "Tema claro ou escuro.",
          "Código da conversa do chat, só se você permitir o chat no aviso. Sem a permissão, o chat nem carrega.",
        ],
      },
      {
        h: "2. Entrando no sistema",
        p: ["São dados necessários ou de preferência sua. Nenhum serve para publicidade."],
        l: [
          "Sessão do login.",
          "Tema, fonte e jeito de ver o menu lateral.",
          "Prova da segunda etapa do login do administrador.",
        ],
      },
      {
        h: "3. De outras empresas",
        l: ["Stripe: grava os dela na página de pagamento.", "Google: só se você entrar com a conta Google."],
      },
      {
        h: "4. Como apagar",
        p: ["Limpe os dados do site nas configurações do navegador. Quem estiver conectado precisará entrar de novo."],
      },
    ],
  },
  {
    slug: "lgpd",
    titulo: "LGPD: como cumprimos",
    resumo: "Como a Lei Geral de Proteção de Dados é seguida na prática.",
    secoes: [
      {
        h: "1. Papéis",
        p: [
          "O sistema é feito e mantido por Estevam Souza, desenvolvedor, pessoa física, no Brasil. Fale por aqui: [formulário de contato](https://www.estevamsouza.com.br/contact). Ele é o controlador dos dados de visita, de contato, de conta e de cobrança.",
          "Para os dados que cada cliente guarda sobre outras pessoas (clientes, faturas, tarefas e registros dos sistemas dele), quem decide é o cliente (controlador), e Estevam Souza só trata os dados em nome dele (operador).",
        ],
      },
      {
        h: "2. Princípios na prática",
        l: [
          "Necessidade: as páginas públicas não registram quem visitou.",
          "Necessidade: o número do cartão nunca passa pelo sistema.",
          "Transparência: estas páginas dizem o que é tratado e onde fica.",
          "Segurança: medidas descritas na [Política de Segurança da Informação](/legal/seguranca-informacao).",
        ],
      },
      {
        h: "3. Bases legais usadas",
        l: [
          "Execução do serviço: manter conectado quem tem acesso e guardar o que a pessoa lança.",
          "Legítimo interesse: segurança, combate a abuso e resposta a quem escreve.",
          "Execução do contrato e obrigação legal: cobrança da assinatura e documentos fiscais.",
          "Dados de terceiros lançados no painel: a base legal é definida pelo cliente que os lança.",
        ],
      },
      {
        h: "4. Fornecedores que tratam dados",
        l: [
          "Vercel, Estados Unidos: hospeda as páginas e as rotas do sistema e registra os pedidos recebidos.",
          "Supabase, Estados Unidos: banco de dados, arquivos e logins.",
          "Stripe, Estados Unidos e Irlanda: pagamento das assinaturas. O número do cartão é digitado na página dela e não passa por este sistema.",
          "Google, Estados Unidos: entrada com a conta Google, para quem escolhe esse botão.",
          "Telegram: entrega o código da segunda etapa do login do administrador.",
          "Provedor de e-mail: entrega os avisos da conta e as mensagens dos formulários.",
          "Contabo, empresa da Alemanha: servidor próprio onde fica o atendimento pelo chat do site (Chatwoot).",
          "OpenRouter, Estados Unidos: encaminha o pedido aos modelos de inteligência artificial, só quando você usa um recurso de IA.",
        ],
      },
      {
        h: "5. Pedidos sobre dados pessoais",
        p: [
          "Estevam Souza recebe os pedidos pelo [formulário de contato](https://www.estevamsouza.com.br/contact). Diga qual sistema e qual pedido; não mande senha nem documento na primeira mensagem.",
          "A resposta sai em até 15 dias.",
        ],
      },
      {
        h: "6. Incidente",
        p: [
          "Se um incidente puder causar risco ou dano relevante, a ANPD e as pessoas afetadas são avisadas em até 3 dias úteis, como pede a Resolução CD/ANPD nº 15/2024.",
        ],
      },
    ],
  },
  {
    slug: "licenca",
    titulo: "Licença de Uso do Software",
    resumo: "O que a licença permite.",
    secoes: [
      {
        h: "1. De quem é",
        p: [
          "O código, as telas e a marca do Saastra são de Estevam Souza, com todos os direitos reservados (Leis 9.609/1998 e 9.610/1998). O código não é aberto.",
        ],
      },
      {
        h: "2. O que quem tem acesso pode fazer",
        p: [
          "Usar o sistema para a finalidade dele, enquanto o acesso estiver liberado. A licença é pessoal, sem exclusividade e não pode ser repassada.",
          "Os dados lançados continuam sendo de quem os lançou.",
        ],
      },
      {
        h: "3. O que não pode",
        p: [
          "Copiar, vender, alugar, publicar o código ou criar um produto derivado sem autorização por escrito. A engenharia reversa só é permitida nos casos previstos em lei.",
        ],
      },
      {
        h: "4. Partes de terceiros",
        p: ["Bibliotecas de código aberto usadas no sistema continuam com as licenças delas."],
      },
      {
        h: "5. Fim da licença",
        p: ["O acesso termina quando você encerra a conta ou quando estas regras são descumpridas."],
      },
    ],
  },
  {
    slug: "dados",
    titulo: "Acordo de Tratamento de Dados (operador)",
    resumo: "Regras para tratar dados em nome de quem usa o Saastra.",
    secoes: [
      {
        h: "1. Quando vale",
        p: [
          "Vale para os dados de outras pessoas que cada cliente guarda no sistema: clientes, faturas, tarefas e registros dos sistemas dele.",
        ],
      },
      {
        h: "2. Papéis",
        p: [
          "O cliente é o controlador: decide quais dados entram e por quê. Estevam Souza é o operador: trata os dados só para prestar o serviço e seguindo as instruções recebidas (LGPD, art. 39).",
        ],
      },
      {
        h: "3. Obrigações do operador",
        l: [
          "Usar os dados só para a finalidade combinada.",
          "Manter sigilo e dar acesso só a quem precisa.",
          "Aplicar as medidas da [Política de Segurança da Informação](/legal/seguranca-informacao).",
          "Avisar o controlador em até 48 horas depois de confirmar um incidente com os dados dele.",
          "Ajudar o controlador a responder pedidos de titulares e da ANPD.",
        ],
      },
      {
        h: "4. Suboperadores",
        p: ["Um fornecedor novo é informado nesta página antes de começar a tratar os dados."],
        l: [
          "Vercel, Estados Unidos: hospeda as páginas e as rotas do sistema e registra os pedidos recebidos.",
          "Supabase, Estados Unidos: banco de dados, arquivos e logins.",
          "Stripe, Estados Unidos e Irlanda: pagamento das assinaturas. O número do cartão é digitado na página dela e não passa por este sistema.",
          "Google, Estados Unidos: entrada com a conta Google, para quem escolhe esse botão.",
          "Telegram: entrega o código da segunda etapa do login do administrador.",
          "Provedor de e-mail: entrega os avisos da conta e as mensagens dos formulários.",
          "Contabo, empresa da Alemanha: servidor próprio onde fica o atendimento pelo chat do site (Chatwoot).",
          "OpenRouter, Estados Unidos: encaminha o pedido aos modelos de inteligência artificial, só quando você usa um recurso de IA.",
        ],
      },
      {
        h: "5. Obrigações do controlador",
        p: [
          "Ter base legal para os dados, informar as pessoas, manter a lista de acessos em dia e não lançar dado sensível que o sistema não peça.",
        ],
      },
      {
        h: "6. Fim do serviço",
        p: ["Os dados são devolvidos ou apagados em até 30 dias depois do pedido, salvo o que a lei mandar guardar."],
      },
    ],
  },
  {
    slug: "retencao",
    titulo: "Política de Retenção e Descarte de Dados",
    resumo: "Por quanto tempo cada dado fica e como é apagado.",
    secoes: [
      {
        h: "1. Prazos",
        l: [
          "Conta e registros do painel: enquanto a conta existir.",
          "Mensagens do chat e do contato: até serem apagadas pelo responsável ou a pedido.",
          "Dados da assinatura: pelo prazo fiscal, na Stripe.",
        ],
      },
      {
        h: "2. Como é apagado",
        p: [
          "O que tem prazo automático some sozinho. O resto é apagado do banco por você, pelo painel, ou pelo responsável, a seu pedido.",
        ],
      },
      {
        h: "3. Cópias de segurança",
        p: [
          "Um dado apagado pode continuar em uma cópia de segurança até ela ser substituída. Se a cópia for restaurada, a exclusão é refeita.",
        ],
      },
      {
        h: "4. Quando não apagamos na hora",
        p: ["Quando a lei manda guardar, como nos documentos fiscais, ou quando o dado é prova em uma disputa."],
      },
      {
        h: "5. Como pedir",
        p: ["Pelo [formulário de contato](https://www.estevamsouza.com.br/contact), com resposta em até 15 dias."],
      },
    ],
  },
  {
    slug: "sla",
    titulo: "Acordo de Nível de Serviço (SLA)",
    resumo: "A meta de disponibilidade, os números medidos e o atendimento.",
    secoes: [
      {
        h: "1. O que este acordo cobre",
        p: ["O endereço público do Saastra e as telas que ele abre."],
      },
      {
        h: "2. Meta e medição",
        p: [
          "A meta é ficar no ar 99,5% do tempo. Uma checagem externa abre o endereço a cada 5 minutos; se falhar, tenta até três vezes antes de contar como queda. O resultado dos últimos 30 dias aparece no quadro desta página.",
          "É uma meta, não uma garantia: não há crédito nem multa por parada.",
        ],
      },
      {
        h: "3. Atendimento",
        p: ["Canal: [formulário de contato](https://www.estevamsouza.com.br/contact)."],
        l: [
          "Falha de segurança ou suspeita de vazamento: tratada antes de tudo.",
          "Sistema fora do ar: correção no mesmo dia, sempre que possível.",
          "Defeito que não impede o uso e sugestão: sem prazo fixo.",
        ],
      },
      {
        h: "4. Manutenção",
        p: [
          "Uma atualização troca a versão no ar sem parar o sistema na maior parte das vezes. Pode haver alguns segundos de falha, sem aviso.",
        ],
      },
      {
        h: "5. Fora deste acordo",
        p: [
          "Internet de quem acessa e parada de fornecedores: Vercel, Supabase, Stripe, Google, Telegram, provedor de e-mail, Contabo, OpenRouter.",
        ],
      },
      {
        h: "6. Prazos contratados",
        p: ["Quem precisar de prazo garantido precisa de um contrato próprio, por escrito."],
      },
    ],
  },
  {
    slug: "seguranca-informacao",
    titulo: "Política de Segurança da Informação",
    resumo: "Como o sistema e os dados são protegidos.",
    secoes: [
      {
        h: "1. Objetivo",
        p: [
          "Proteger a confidencialidade, a integridade e a disponibilidade das informações, com medidas proporcionais ao risco de cada dado.",
        ],
      },
      {
        h: "2. Medidas em vigor",
        l: [
          "Cada conta só enxerga os próprios registros. A regra fica no banco de dados, não só na tela.",
          "Segunda etapa por Telegram no login do administrador.",
          "Aviso de pagamento da Stripe aceito só com assinatura válida.",
          "HTTPS em todos os endereços, com HSTS, e política de conteúdo (CSP) que recusa origens desconhecidas.",
        ],
      },
      {
        h: "3. Acesso",
        p: [
          "Cada pessoa tem só o acesso de que precisa.",
          "Chaves que dão acesso total ao banco ficam só no servidor, nunca no navegador.",
        ],
      },
      {
        h: "4. Mudanças no sistema",
        p: [
          "O código fica em repositório com histórico, o que permite republicar a versão anterior se uma atualização falhar.",
        ],
      },
      {
        h: "5. Incidentes",
        l: [
          "Conter: tirar o acesso e trocar as chaves afetadas.",
          "Investigar pelos registros disponíveis.",
          "Corrigir e registrar a causa.",
          "Avisar a ANPD e as pessoas afetadas quando houver risco ou dano relevante.",
        ],
      },
      {
        h: "6. Achou uma falha?",
        p: [
          "Avise pelo [formulário de contato](https://www.estevamsouza.com.br/contact), sem publicar antes. Não acesse dados de outras pessoas nem derrube o serviço para provar.",
        ],
      },
      {
        h: "7. Revisão",
        p: ["Esta política é revista uma vez por ano e depois de qualquer incidente relevante."],
      },
    ],
  },
];

export const docLegal = (slug: string) => LEGAL.find((d) => d.slug === slug);

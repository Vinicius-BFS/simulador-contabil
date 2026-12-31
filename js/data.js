/* =========================================================
   DADOS DO JOGO: CARGOS, DISCIPLINAS, QUESTÕES, DRILLS E PROJETOS
========================================================= */

const ROLES = [
  { name: "Estagiária", minXp: 0 },
  { name: "Assistente", minXp: 100 },
  { name: "Analista I", minXp: 250 },
  { name: "Analista II", minXp: 450 },
  { name: "Analista III", minXp: 700 },
  { name: "Especialista I", minXp: 1000 },
  { name: "Especialista II", minXp: 1350 },
  { name: "Coordenadora", minXp: 1750 },
  { name: "Gerente", minXp: 2200 },
  { name: "Head", minXp: 2700 },
  { name: "Sócia/Diretora", minXp: 3300 },
];

const SUBJECTS = [
  {
    id: "geral",
    name: "Contabilidade Geral",
    icon: "📘",
    desc: "CPCs, Balanço Patrimonial, DRE e DFC.",
    briefing: [
      "Ativo = Passivo + Patrimônio Líquido (sempre!).",
      "Receita e despesa seguem o Regime de Competência (fato gerador).",
      "Depreciação Acumulada e PECLD são contas retificadoras do Ativo (natureza credora).",
    ],
    library: [
      {
        level: "Estagiária",
        title: "Equação Fundamental & Natureza das Contas",
        text: "Bens e Direitos ficam no Ativo (natureza devedora). Obrigações com terceiros ficam no Passivo (credora) e o capital dos sócios no Patrimônio Líquido (credora).",
      },
      {
        level: "Assistente",
        title: "CPC 16 — Estoques",
        text: "Estoques são mensurados pelo menor valor entre o Custo e o Valor Realizável Líquido. O método UEPS não é permitido pela legislação tributária nem pelo CPC 16.",
      },
      {
        level: "Analista I",
        title: "CPC 27 — Ativo Imobilizado",
        text: "A depreciação começa quando o ativo está disponível para uso. O valor depreciável é o custo menos o valor residual.",
      },
    ],
  },
  {
    id: "custos",
    name: "Contabilidade de Custos",
    icon: "🏭",
    desc: "Custeio por absorção, variável e ponto de equilíbrio.",
    briefing: [
      "Custo = gasto ligado à produção. Despesa = gasto para vender ou administrar.",
      "No Custeio por Absorção, os custos fixos entram no estoque.",
      "Ponto de Equilíbrio Contábil (PEC) = Custos Fixos / Margem de Contribuição Unitária.",
    ],
    library: [
      {
        level: "Estagiária",
        title: "Custo vs. Despesa",
        text: "Matéria-prima e energia da fábrica são custos. Comissão de vendedor e aluguel do escritório administrativo são despesas.",
      },
      {
        level: "Analista I",
        title: "Custeio por Absorção vs. Variável",
        text: "O Absorção é obrigatório para fins fiscais e contábeis (rateia custos fixos). O Variável é gerencial (custos fixos vão direto para o resultado).",
      },
    ],
  },
  {
    id: "tributaria",
    name: "Contabilidade Tributária",
    icon: "💰",
    desc: "Simples, Lucro Presumido, Real e PIS/COFINS.",
    briefing: [
      "Lucro Real é obrigatório para faturamento anual acima de R$ 78 milhões.",
      "PIS/COFINS Cumulativo (3,65%) = Lucro Presumido. Não Cumulativo (9,25%) = Lucro Real.",
      "No Lucro Real, adições (multas indedutíveis) aumentam a base do IRPJ/CSLL no LALUR.",
    ],
    library: [
      {
        level: "Estagiária",
        title: "Regimes Tributários",
        text: "As empresas podem optar por Simples Nacional, Lucro Presumido ou Lucro Real, respeitando os limites e vedações legais.",
      },
      {
        level: "Especialista I",
        title: "LALUR (Lucro Real)",
        text: "O Lucro Líquido contábil sofre adições, exclusões e compensações (limite de 30% de prejuízo fiscal) para chegar ao Lucro Real.",
      },
    ],
  },
  {
    id: "publica",
    name: "Contabilidade Pública",
    icon: "🏛️",
    desc: "Lei 4.320/64, LRF e estágios da despesa.",
    briefing: [
      "Estágios da Despesa Pública: Empenho → Liquidação → Pagamento.",
      "Receita orçamentária segue o Regime de Caixa; despesa, o Regime de Competência/Misto.",
      "Restos a Pagar Processados são despesas empenhadas e liquidadas, mas não pagas no exercício.",
    ],
    library: [
      {
        level: "Estagiária",
        title: "Estágios da Despesa",
        text: "Primeiro empenha (reserva o crédito), depois liquida (verifica o direito do credor) e por fim paga.",
      },
      {
        level: "Analista II",
        title: "Receita Corrente vs. Capital",
        text: "Impostos e serviços são Receitas Correntes. Operações de crédito e alienação de bens são Receitas de Capital.",
      },
    ],
  },
  {
    id: "auditoria",
    name: "Auditoria e Perícia",
    icon: "🔍",
    desc: "NBC TAs, tipos de opinião e testes de auditoria.",
    briefing: [
      "Opinião sem ressalva = demonstrações livres de distorções relevantes.",
      "Com ressalva = distorção relevante, mas NÃO generalizada.",
      "Opinião adversa = distorção relevante E generalizada. Abstenção = falta de evidência suficiente e generalizada.",
    ],
    library: [
      {
        level: "Estagiária",
        title: "Tipos de Opinião (NBC TA 705)",
        text: "Avalie sempre dois critérios: Relevância e Generalização (se afeta o todo ou apenas uma conta específica).",
      },
      {
        level: "Analista I",
        title: "Circularização",
        text: "Confirmação externa direta com terceiros (bancos, clientes, fornecedores). Alta confiabilidade de evidência.",
      },
    ],
  },
  {
    id: "etica",
    name: "Ética e Legislação",
    icon: "⚖️",
    desc: "NBC PG 01, sigilo profissional e penalidades.",
    briefing: [
      "É vedado ao contador reter documentos ou livros confiados à sua guarda.",
      "O sigilo profissional deve ser mantido mesmo após o término do vínculo contratual.",
      "Pena de suspensão ou cassação é aplicada nos casos mais graves previstos no Código de Ética.",
    ],
    library: [
      {
        level: "Estagiária",
        title: "Deveres e Vedações (NBC PG 01)",
        text: "O contador deve exercer a profissão com zelo, diligência e honestidade, recusando serviços que violem a lei ou a ética.",
      },
    ],
  },
];

const BASE_QUESTIONS = [
  // GERAL
  {
    id: "cg_1",
    subjectId: "geral",
    text: "Uma sociedade empresária adquiriu, em 02/01/2026, uma máquina industrial pelo valor de R$ 220.000,00, à vista. Adicionalmente, incorreu em gastos com frete de R$ 15.000,00 e instalação/testes iniciais de R$ 5.000,00. Considerando que a máquina tem vida útil estimada de 10 anos e valor residual de R$ 40.000,00, assinale o valor da despesa de depreciação anual pelo método linear (CPC 27):",
    options: ["R$ 20.000,00", "R$ 22.000,00", "R$ 24.000,00", "R$ 18.000,00"],
    answer: 0,
    hint: "O custo do imobilizado inclui frete e instalação. Não esqueça de subtrair o valor residual antes de dividir pela vida útil!",
    summary: {
      concept: "Depreciação Linear de Ativo Imobilizado (CPC 27).",
      rule: "Custo = 220.000 + 15.000 + 5.000 = 240.000. Valor Depreciável = 240.000 - 40.000 = 200.000. Depreciação anual = 200.000 / 10 = R$ 20.000,00.",
      trap: "A banca costuma colocar o frete/instalação para tentar fazer você ignorar ou somar o valor residual.",
      memory:
        "Depreciável = Custo Total (até ficar pronto para uso) − Valor Residual.",
    },
  },
  {
    id: "cg_2",
    subjectId: "geral",
    text: "No encerramento do exercício social, determinada empresa comercial identificou que o custo histórico de um lote de mercadorias em estoque era de R$ 85.000,00. O preço estimado de venda desse lote é de R$ 90.000,00, porém as despesas necessárias para concluir a venda totalizam R$ 12.000,00. De acordo com o CPC 16 (Estoques), o valor contábil desse estoque no Balanço Patrimonial deve ser de:",
    options: ["R$ 85.000,00", "R$ 90.000,00", "R$ 78.000,00", "R$ 73.000,00"],
    answer: 2,
    hint: "Compare o Custo Histórico (R$ 85 mil) com o Valor Realizável Líquido (Preço de venda − Despesas para vender).",
    summary: {
      concept: "Mensuração de Estoques (CPC 16).",
      rule: "Valor Realizável Líquido (VRL) = 90.000 − 12.000 = R$ 78.000,00. Como o VRL (78k) é menor que o custo (85k), prevalece o menor.",
      trap: "Ignorar os gastos de venda ou escolher o custo histórico por hábito.",
      memory: "Estoque = MENOR entre Custo e VRL (prudência).",
    },
  },
  // CUSTOS
  {
    id: "cu_1",
    subjectId: "custos",
    text: "Uma indústria fabrica e vende um único produto cujo preço unitário de venda é de R$ 150,00. Os custos e despesas variáveis unitários somam R$ 90,00, enquanto os custos fixos totais do período correspondem a R$ 180.000,00. Para atingir o Ponto de Equilíbrio Contábil (PEC), a indústria precisará produzir e vender exatamente:",
    options: [
      "1.200 unidades",
      "2.000 unidades",
      "3.000 unidades",
      "1.800 unidades",
    ],
    answer: 2,
    hint: "Primeiro calcule a Margem de Contribuição unitária (PV − CVu).",
    summary: {
      concept: "Ponto de Equilíbrio Contábil (PEC).",
      rule: "MCu = 150 − 90 = R$ 60. PEC = 180.000 / 60 = 3.000 unidades.",
      trap: "Dividir os custos fixos diretamente pelo preço de venda (180.000 / 150 = 1.200).",
      memory: "PEC = Custos Fixos ÷ Margem de Contribuição.",
    },
  },
  // TRIBUTÁRIA
  {
    id: "tr_1",
    subjectId: "tributaria",
    text: "Determinada sociedade empresária tributada pelo Lucro Real apurou, no encerramento do trimestre, Lucro Líquido contábil de R$ 400.000,00. Durante a revisão fiscal, verificou-se que foram contabilizadas multas de trânsito (indedutíveis) no valor de R$ 30.000,00 e receita de equivalência patrimonial (não tributável) de R$ 50.000,00. Desconsiderando outros ajustes, a base de cálculo do IRPJ (Lucro Real) será de:",
    options: [
      "R$ 380.000,00",
      "R$ 420.000,00",
      "R$ 480.000,00",
      "R$ 400.000,00",
    ],
    answer: 0,
    hint: "Despesa indedutível SOMA no LALUR; receita não tributável SUBTRAI.",
    summary: {
      concept: "Ajustes do LALUR no Lucro Real.",
      rule: "400.000 + 30.000 (adição) − 50.000 (exclusão) = R$ 380.000,00.",
      trap: "Inverter os sinais de adição e exclusão.",
      memory: "Despesa proibida? Adiciona. Receita isenta/MEP? Exclui.",
    },
  },
  // PÚBLICA
  {
    id: "pu_1",
    subjectId: "publica",
    text: "Nos termos da Lei nº 4.320/1964, o ato emanado de autoridade competente que cria para o Estado obrigação de pagamento pendente ou não de implemento de condição denomina-se:",
    options: ["Liquidação", "Empenho", "Pagamento", "Restos a Pagar"],
    answer: 1,
    hint: "É o primeiro estágio da execução da despesa pública.",
    summary: {
      concept: "Estágios da Despesa Pública (Lei 4.320/64).",
      rule: "Empenho → Liquidação → Pagamento.",
      trap: "Confundir Empenho (criação da obrigação) com Liquidação (verificação do direito adquirido).",
      memory: "ELP: Empenha, Liquida e Paga.",
    },
  },
  // AUDITORIA
  {
    id: "au_1",
    subjectId: "auditoria",
    text: "Durante os trabalhos de auditoria independente, o auditor concluiu que as distorções encontradas nas demonstrações contábeis são relevantes E generalizadas, afetando a apresentação adequada das demonstrações como um todo. Conforme a NBC TA 705, o auditor deve emitir:",
    options: [
      "Opinião sem ressalva",
      "Opinião com ressalva",
      "Opinião adversa",
      "Abstenção de opinião",
    ],
    answer: 2,
    hint: "Quando o auditor CONSEGUE evidência, mas o erro é relevante e generalizado, a opinião é...",
    summary: {
      concept: "Tipos de Opinião Modificada (NBC TA 705).",
      rule: "Relevante + Generalizado (com evidência) = Opinião Adversa.",
      trap: "Confundir Adversa (tem evidência de erro) com Abstenção (não tem evidência).",
      memory:
        "Sabe que tá tudo errado? Adversa. Não conseguiu olhar? Abstenção.",
    },
  },
  // ÉTICA
  {
    id: "et_1",
    subjectId: "etica",
    text: "De acordo com a NBC PG 01 (Código de Ética Profissional do Contador), diante do rompimento contratual com um cliente inadimplente, é VEDADO ao profissional da contabilidade:",
    options: [
      "Cobrar honorários pendentes judicialmente.",
      "Reter abusivamente livros, papéis e documentos comprovadamente confiados à sua guarda.",
      "Notificar formalmente a rescisão do contrato.",
      "Manter sigilo sobre os fatos conhecidos durante a prestação de serviço.",
    ],
    answer: 1,
    hint: "Documentos pertencem ao cliente, não podem ser usados como moeda de troca.",
    summary: {
      concept: "Vedações Éticas (NBC PG 01).",
      rule: "É proibido reter livros e documentos confiados à guarda do contador, mesmo em caso de inadimplência.",
      trap: "Achar que o não pagamento de honorários autoriza retenção de documentos.",
      memory: "Cobrar na Justiça pode; segurar papel do cliente não pode!",
    },
  },
];

const DRILLS = [
  {
    type: "wordbank",
    prompt: "Monte o lançamento de compra de mercadoria para revenda A PRAZO:",
    tokens: ["DÉBITO", "Estoques", "CRÉDITO", "Fornecedores"],
    distractors: ["Caixa", "Despesas"],
    explain:
      "Entra mercadoria no Ativo (D: Estoques) e nasce uma obrigação no Passivo (C: Fornecedores).",
  },
  {
    type: "wordbank",
    prompt:
      "Coloque os estágios da despesa pública na ordem correta (Lei 4.320/64):",
    tokens: ["Empenho", "Liquidação", "Pagamento"],
    distractors: ["Lançamento", "Arrecadação"],
    explain: "Ordem clássica ELP: Empenho → Liquidação → Pagamento.",
  },
  {
    type: "gap",
    prompt: "Ativo = Passivo + _________",
    answer: "Patrimônio Líquido",
    choices: ["Patrimônio Líquido", "Receita Bruta", "Lucro Líquido"],
    explain: "Equação fundamental da contabilidade.",
  },
  {
    type: "gap",
    prompt:
      "Pelo regime de _________, as receitas e despesas são reconhecidas quando ocorrem, independentemente do pagamento.",
    answer: "competência",
    choices: ["competência", "caixa", "empenho"],
    explain: "O Regime de Competência registra pelo fato gerador.",
  },
  {
    type: "tf",
    prompt:
      "Depreciação Acumulada é uma conta de natureza credora que reduz o valor do Ativo Imobilizado.",
    answer: true,
    explain: "Verdadeiro! É uma conta retificadora do Ativo.",
  },
  {
    type: "tf",
    prompt:
      "O método UEPS de avaliação de estoques é aceito pela legislação do Imposto de Renda no Brasil e pelo CPC 16.",
    answer: false,
    explain: "Falso! Apenas PEPS e Custo Médio Ponderado são aceitos.",
  },
];

const PROJECTS = [
  {
    id: "proj_padaria",
    name: "Padaria Sol & Trigo",
    tag: "Comércio & Produção",
    requiredRoleIndex: 0,
    xpReward: 120,
    steps: [
      {
        discipline: "Contabilidade Geral",
        title: "Abertura",
        text: "Os sócios integralizaram R$ 100.000 em dinheiro e compraram um forno por R$ 40.000 à vista. Qual o Total do Ativo?",
        options: ["R$ 100.000", "R$ 140.000", "R$ 60.000"],
        answer: 1 - 1,
        explain:
          "Apenas permuta dentro do Ativo: Caixa R$ 60k + Forno R$ 40k = R$ 100.000.",
      },
      {
        discipline: "Custos",
        title: "Farinha e Aluguel",
        text: "A farinha usada nos pães é classificada como:",
        options: ["Custo Variável", "Custo Fixo", "Despesa Administrativa"],
        answer: 0,
        explain: "Quanto mais pães produzidos, mais farinha se consome.",
      },
      {
        discipline: "Tributária",
        title: "Regime Inicial",
        text: "Com faturamento anual previsto de R$ 600.000, a padaria pode optar pelo:",
        options: ["Simples Nacional", "Apenas Lucro Real", "Nenhum regime"],
        answer: 0,
        explain: "O limite do Simples Nacional é R$ 4,8 milhões/ano.",
      },
      {
        discipline: "Pública",
        title: "Fornecimento Escolar",
        text: "Se a padaria vencer licitação para merenda escolar, qual documento a prefeitura emite primeiro?",
        options: ["Nota de Empenho", "Comprovante de TED", "DARF"],
        answer: 0,
        explain: "O Empenho reserva o orçamento antes da entrega.",
      },
      {
        discipline: "Auditoria",
        title: "Contagem Física",
        text: "Ao conferir o estoque de farinha pessoalmente, o auditor realiza o procedimento de:",
        options: ["Inspeção Física", "Cálculo", "Indagação"],
        answer: 0,
        explain: "Inspeção física comprova existência.",
      },
      {
        discipline: "Ética",
        title: "Dilema Ético",
        text: "O dono pede para não registrar R$ 15.000 em vendas sem nota. Você deve:",
        options: [
          "Recusar e orientar sobre a ilegalidade",
          "Aceitar por ser cliente antigo",
          "Lançar em adiantamento",
        ],
        answer: 0,
        explain: "Pela NBC PG 01, é dever recusar qualquer ato ilícito.",
      },
    ],
  },
  {
    id: "proj_technova",
    name: "TechNova Serviços Digitais",
    tag: "Tecnologia / SaaS",
    requiredRoleIndex: 2,
    xpReward: 180,
    steps: [
      {
        discipline: "Contabilidade Geral",
        title: "Software Interno",
        text: "Um software desenvolvido internamente para gerar benefícios econômicos futuros é registrado como:",
        options: ["Intangível", "Estoque", "Despesa de Viagem"],
        answer: 0,
        explain: "Ativos sem substância física são Intangíveis (CPC 04).",
      },
      {
        discipline: "Custos",
        title: "Servidores em Nuvem",
        text: "O servidor que escala conforme o número de usuários ativos é um:",
        options: ["Custo Variável", "Despesa Financeira", "Passivo Circulante"],
        answer: 0,
        explain: "Oscila diretamente conforme a demanda do serviço.",
      },
      {
        discipline: "Tributária",
        title: "PIS/COFINS",
        text: "No Lucro Presumido, as alíquotas cumulativas de PIS e COFINS somam:",
        options: ["3,65%", "9,25%", "15,00%"],
        answer: 0,
        explain: "PIS 0,65% + COFINS 3,00% = 3,65%.",
      },
      {
        discipline: "Pública",
        title: "Contrato Municipal",
        text: "Ao receber da prefeitura após entregar o sistema, ocorreu o estágio de:",
        options: ["Pagamento", "Empenho", "Licitação"],
        answer: 0,
        explain: "O ciclo termina no Pagamento.",
      },
      {
        discipline: "Auditoria",
        title: "Confirmação Externa",
        text: "Enviar carta direta ao banco para confirmar saldo é chamado de:",
        options: ["Circularização", "Recálculo", "Observação"],
        answer: 0,
        explain: "Circularização é confirmação externa independente.",
      },
      {
        discipline: "Ética",
        title: "Sigilo",
        text: "Após o fim do contrato com a TechNova, o contador pode divulgar o faturamento dela?",
        options: [
          "Não, o sigilo permanece",
          "Sim, após 30 dias",
          "Sim, em redes sociais",
        ],
        answer: 0,
        explain: "O sigilo é permanente segundo a NBC PG 01.",
      },
    ],
  },
];

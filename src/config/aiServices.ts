export type AI_Service = {
  name: string;
  pkr: string;
  usd: string;
  description: string;
  keyOfferings: string[];
  priceFactors: string[];
};

export const aiServices: AI_Service[] = [
  {
    name: 'AI Chatbot Development',
    pkr: 'PKR 35,000 – 75,000',
    usd: 'USD 300 – 750',
    description: 'Intelligent conversational assistants that help businesses handle customer inquiries, provide business-specific information, qualify leads, and improve customer support.',
    keyOfferings: [
      'Website AI chat assistants',
      'WhatsApp AI assistants',
      'Business-specific knowledge-base chatbots',
      'Customer support automation',
      'Lead qualification assistants',
      'FAQ automation',
      'Custom conversation flows',
    ],
    priceFactors: [
      'Complexity of chatbot functions',
      'Size/quality of knowledge base',
      'AI model selection',
      'Integrations',
    ],
  },
  {
    name: 'AI Workflow Automation',
    pkr: 'PKR 30,000 – 70,000',
    usd: 'USD 250 – 700',
    description: 'Automation of repetitive business tasks using AI, programming, APIs, and connected digital applications to reduce manual work.',
    keyOfferings: [
      'Automated email processing',
      'AI-assisted data extraction',
      'Document/content processing',
      'Automated report generation',
      'Lead collection and follow-up',
    ],
    priceFactors: [
      'Number of workflow steps',
      'Number of connected applications',
      'Data processing requirements',
    ],
  },
  {
    name: 'Custom AI Tools',
    pkr: 'PKR 60,000 – 150,000+',
    usd: 'USD 600 – 1,500+',
    description: 'Purpose-built AI-powered applications and internal tools designed around specific operational requirements.',
    keyOfferings: [
      'Internal AI assistants',
      'Custom AI-powered dashboards',
      'AI document analysis systems',
      'RAG knowledge management systems',
      'Custom AI web applications',
    ],
    priceFactors: [
      'Application complexity',
      'Database and architecture design',
      'Security and scalability',
      'RAG implementation',
    ],
  },
  {
    name: 'Business Process Automation',
    pkr: 'PKR 40,000 – 90,000+',
    usd: 'USD 400 – 900+',
    description: 'Optimization of larger business operations by connecting applications, mapping workflows, and streamlining manual processes.',
    keyOfferings: [
      'Business process mapping',
      'Workflow analysis and optimization',
      'Application integrations',
      'Approval workflows',
      'Multi-step business automation',
    ],
    priceFactors: [
      'Number of business processes',
      'Number of involved applications/departments',
      'Integration complexity',
    ],
  },
  {
    name: 'AI Integration & Consulting',
    pkr: 'PKR 15,000 – 35,000',
    usd: 'USD 150 – 350',
    description: 'Professional guidance to identify practical AI opportunities, choose appropriate technologies, and plan integration into existing operations.',
    keyOfferings: [
      'AI opportunity assessment',
      'AI readiness evaluation',
      'Technology selection',
      'Implementation roadmap',
      'AI adoption strategies',
    ],
    priceFactors: [
      'Scope of advisory assessment',
      'Depth of implementation roadmap',
    ],
  },
  {
    name: 'Custom AI Integrations',
    pkr: 'PKR 35,000 – 85,000+',
    usd: 'USD 350 – 850+',
    description: 'Technical implementation for clients who want to add AI capabilities to existing business software and systems.',
    keyOfferings: [
      'OpenAI/Anthropic API integration',
      'AI in existing websites',
      'AI-powered document processing',
      'Integration with existing databases',
    ],
    priceFactors: [
      'Existing architecture complexity',
      'API complexity',
      'Data processing/security',
    ],
  },
];

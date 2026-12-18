// Project records use tags. Keep product names readable in the portfolio and exports.
const names: Record<string, string> = {
  aem: 'AEM', 'ai-agents': 'AI agents', angularjs: 'AngularJS', appsync: 'AppSync',
  argocd: 'Argo CD', aws: 'AWS', 'aws (2020–2025)': 'AWS (2020–2025)', 'aws-cdk': 'AWS CDK',
  'azure-devops': 'Azure DevOps', cloudfront: 'CloudFront', codepipeline: 'CodePipeline',
  cqrs: 'CQRS', csharp: 'C#', css: 'CSS', dotnet: '.NET', dynamodb: 'DynamoDB',
  'entra-id': 'Entra ID', eventbridge: 'EventBridge', extjs: 'Ext JS', 'google-maps': 'Google Maps',
  graphql: 'GraphQL', 'headless-cms': 'Headless CMS', html: 'HTML', javascript: 'JavaScript',
  mcp: 'MCP', mongodb: 'MongoDB', mootools: 'MooTools', mysql: 'MySQL', nestjs: 'NestJS',
  oauth: 'OAuth', php: 'PHP', postgresql: 'PostgreSQL', 'qr-codes': 'QR codes',
  'react-testing-library': 'React Testing Library', 'react testing library': 'React Testing Library',
  'redux-toolkit': 'Redux Toolkit', rest: 'REST', 'sealed-secrets': 'Sealed Secrets',
  sharepoint: 'SharePoint', sns: 'SNS', sqs: 'SQS', tailwindcss: 'Tailwind CSS',
  typescript: 'TypeScript', 'web-components': 'Web Components', webrtc: 'WebRTC',
  xstate: 'XState', 'zend-framework': 'Zend Framework',
};

export const formatTechnologies = (tags: string[]) =>
  tags.map(tag => names[tag] ?? tag.charAt(0).toUpperCase() + tag.slice(1)).join(' · ');

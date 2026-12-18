export interface LabItem {
  id: string;
  period: {
    en: string;
    de: string;
  };
  title: {
    en: string;
    de: string;
  };
  description: {
    en: string;
    de: string;
  };
  ownership: {
    en: string;
    de: string;
  };
  operations: {
    en: string;
    de: string;
  };
  workflowExample?: {
    en: string;
    de: string;
  };
  highlights: {
    en: string[];
    de: string[];
  };
  technologies: string[];
}

export const labItems: LabItem[] = [
  {
    id: 'k8s-platform',
    period: {
      en: 'since 2025',
      de: 'seit 2025',
    },
    title: {
      en: 'EU-sovereign Kubernetes platform',
      de: 'EU-souveräne Kubernetes-Plattform',
    },
    description: {
      en: 'In 2025 I moved my applications from AWS to a Kubernetes cluster I run on European infrastructure.',
      de: '2025 bin ich mit meinen Anwendungen von AWS auf einen Kubernetes-Cluster umgezogen, den ich auf europäischer Infrastruktur selbst betreibe.',
    },
    ownership: {
      en: 'I provision the cluster with Terraform, deploy applications through Argo CD and take care of upgrades, monitoring and recovery.',
      de: 'Ich setze den Cluster mit Terraform auf, spiele Anwendungen über Argo CD ein und kümmere mich um Updates, Monitoring und Wiederherstellung.',
    },
    operations: {
      en: 'Five production applications run on the platform with PostgreSQL pooling, alerts, dashboards, logs and metrics.',
      de: 'Auf der Plattform laufen fünf produktive Anwendungen mit PostgreSQL-Pooling, Alerts, Dashboards, Logs und Metriken.',
    },
    highlights: {
      en: [
        'Cilium networking on Hetzner, with secrets encrypted in Git using Sealed Secrets',
        'PostgreSQL managed through CloudNativePG, monitoring and logs with Prometheus, Grafana and Loki',
      ],
      de: [
        'Netzwerk mit Cilium auf Hetzner, verschlüsselte Secrets in Git mit Sealed Secrets',
        'PostgreSQL mit CloudNativePG, Monitoring und Logs mit Prometheus, Grafana und Loki',
      ],
    },
    technologies: [
      'kubernetes',
      'terraform',
      'argocd',
      'cilium',
      'sealed-secrets',
      'prometheus',
      'grafana',
      'loki',
      'postgresql',
    ],
  },
  {
    id: 'yamiat',
    period: {
      en: 'since 2020',
      de: 'seit 2020',
    },
    title: {
      en: 'yamiat.com',
      de: 'yamiat.com',
    },
    description: {
      en: 'I built the original backend on AWS with CDK, Lambda, AppSync and a single-table DynamoDB model.',
      de: 'Das erste Backend habe ich auf AWS mit CDK, Lambda, AppSync und einem Single-Table-Modell in DynamoDB aufgebaut.',
    },
    ownership: {
      en: 'I’m building Yamiat to create fictional worlds and play in them. I wrote the application, designed its data model and built its deployment pipeline.',
      de: 'Mit Yamiat möchte ich eigene Welten erschaffen und darin spielen. Ich habe die Anwendung geschrieben, das Datenmodell entworfen und die Deployment-Pipeline aufgebaut.',
    },
    operations: {
      en: 'I ran it on AWS for five years before moving it to my Kubernetes cluster in 2025.',
      de: 'Nach fünf Jahren auf AWS ist Yamiat 2025 auf meinen Kubernetes-Cluster umgezogen.',
    },
    highlights: {
      en: ['SQS/SNS messaging between services and S3 static asset hosting via CloudFront'],
      de: ['SQS/SNS zur asynchronen Kommunikation zwischen Services und S3 für statische Assets via CloudFront'],
    },
    technologies: [
      'aws',
      'aws-cdk',
      'lambda',
      'node.js',
      'appsync',
      'dynamodb',
      'cognito',
      'eventbridge',
      'sqs',
      'sns',
      's3',
      'cloudfront',
      'codepipeline',
      'next.js',
      'react',
      'typescript',
      'graphql',
      'dotnet',
      'postgresql',
    ],
  },
  {
    id: 'agent-tooling',
    period: {
      en: 'since 2026',
      de: 'seit 2026',
    },
    title: {
      en: 'Agent tooling & MCP',
      de: 'Agent-Tooling & MCP',
    },
    description: {
      en: 'I use separate working copies so I can inspect an agent’s changes without interrupting my own work.',
      de: 'Mit getrennten Arbeitskopien kann ich die Änderungen eines Agenten prüfen, ohne meine laufende Arbeit zu unterbrechen.',
    },
    ownership: {
      en: 'I build and maintain an MCP server, skills and extensions for the coding agents I use every day.',
      de: 'Ich entwickle und pflege einen MCP-Server, Skills und Erweiterungen für die Coding-Agents, mit denen ich täglich arbeite.',
    },
    operations: {
      en: 'Used in daily engineering work with human review before changes are accepted.',
      de: 'Im täglichen Engineering-Einsatz, mit menschlichem Review bevor Änderungen übernommen werden.',
    },
    workflowExample: {
      en: 'Reviewable example: issue-scoped agent → isolated worktree → deterministic test and build gates → human-reviewed pull request.',
      de: 'Überprüfbares Beispiel: Agent mit begrenztem Issue-Scope → isolierter Worktree → deterministische Test- und Build-Gates → Pull Request mit menschlichem Review.',
    },
    highlights: {
      en: [],
      de: [],
    },
    technologies: [
      'typescript',
      'mcp',
      'ai-agents',
      'node.js',
    ],
  },
];

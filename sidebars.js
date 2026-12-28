const { SDKS } = require('./src/constants/sdks');

const developDotnetCategory = {
    type: 'category',
    label: '.NET SDK',
    collapsed: true,
    link: {
      type: 'doc',
      id: 'develop/dotnet/index',
    },
    items: [
      'develop/dotnet/set-up-your-local-dotnet',
      {
        type: 'category',
        label: 'Workflows',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/dotnet/workflows/index',
        },
        items: [
          'develop/dotnet/workflows/basics',
          'develop/dotnet/workflows/child-workflows',
          'develop/dotnet/workflows/continue-as-new',
          'develop/dotnet/workflows/cancellation',
          'develop/dotnet/workflows/timeouts',
          'develop/dotnet/workflows/message-passing',
          'develop/dotnet/workflows/schedules',
          'develop/dotnet/workflows/timers',
          'develop/dotnet/workflows/dynamic-workflow',
          'develop/dotnet/workflows/versioning',
          'develop/dotnet/workflows/workflow-streams',
        ],
      },
      {
        type: 'category',
        label: 'Activities',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/dotnet/activities/index',
        },
        items: [
          'develop/dotnet/activities/basics',
          'develop/dotnet/activities/execution',
          {
            type: 'category',
            label: 'Standalone Activities',
            collapsed: true,
            items: [
              'develop/dotnet/activities/standalone-activities-quickstart',
              'develop/dotnet/activities/standalone-activities',
            ],
          },
          'develop/dotnet/activities/timeouts',
          'develop/dotnet/activities/asynchronous-activity',
          'develop/dotnet/activities/dynamic-activity',
          'develop/dotnet/activities/benign-exceptions',
        ],
      },
      {
        type: 'category',
        label: 'Workers',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/dotnet/workers/index',
        },
        items: [
          'develop/dotnet/workers/run-worker-process',
          'develop/dotnet/workers/interceptors',
          {
            type: 'category',
            label: 'Serverless Workers',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/dotnet/workers/serverless-workers/index',
            },
            items: [
              'develop/dotnet/workers/serverless-workers/aws-lambda',
              'develop/dotnet/workers/serverless-workers/cloud-run',
            ],
          },
        ]
      },
      {
        type: 'category',
        label: 'Client',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/dotnet/client/index',
        },
        items: [
          'develop/dotnet/client/temporal-client'
        ],
      },
      {
        type: 'category',
        label: 'Nexus',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/dotnet/nexus/index',
        },
        items: [
          'develop/dotnet/nexus/quickstart',
          'develop/dotnet/nexus/feature-guide',
          'develop/dotnet/nexus/standalone-operations',
        ],
      },
      {
        type: 'category',
        label: 'Platform',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/dotnet/platform/index',
        },
        items: [
          'develop/dotnet/platform/observability',
          'develop/dotnet/platform/enriching-ui'
        ],
      },
      {
        type: 'category',
        label: 'Best practices',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/dotnet/best-practices/index',
        },
        items: [
          'develop/dotnet/best-practices/error-handling',
          'develop/dotnet/best-practices/testing-suite',
          'develop/dotnet/best-practices/debugging',
          {
            type: 'category',
            label: 'Data handling',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/dotnet/best-practices/data-handling/data-handling',
            },
            items: [
              'develop/dotnet/best-practices/data-handling/data-conversion',
              'develop/dotnet/best-practices/data-handling/data-encryption',
              'develop/dotnet/best-practices/data-handling/external-storage',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Integrations',
        className: 'sidebar-integrations',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/dotnet/integrations/index',
        },
        items: ['develop/dotnet/integrations/microsoft-agent-framework'],
      },
    ],
};
const developGoCategory = {
    type: 'category',
    label: 'Go SDK',
    collapsed: true,
    link: {
      type: 'doc',
      id: 'develop/go/index',
    },
    items: [
      'develop/go/set-up-your-local-go',
      {
        type: 'category',
        label: 'Workflows',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/go/workflows/index',
        },
        items: [
          'develop/go/workflows/basics',
          'develop/go/workflows/child-workflows',
          'develop/go/workflows/continue-as-new',
          'develop/go/workflows/cancellation',
          'develop/go/workflows/timeouts',
          'develop/go/workflows/message-passing',
          'develop/go/workflows/schedules',
          'develop/go/workflows/timers',
          'develop/go/workflows/selectors',
          'develop/go/workflows/side-effects',
          'develop/go/workflows/dynamic-workflow',
          'develop/go/workflows/versioning',
          'develop/go/workflows/workflow-streams',
        ],
      },
      {
        type: 'category',
        label: 'Activities',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/go/activities/index',
        },
        items: [
          'develop/go/activities/basics',
          'develop/go/activities/execution',
          {
            type: 'category',
            label: 'Standalone Activities',
            collapsed: true,
            items: [
              'develop/go/activities/standalone-activities-quickstart',
              'develop/go/activities/standalone-activities',
            ],
          },
          'develop/go/activities/timeouts',
          'develop/go/activities/asynchronous-activity',
          'develop/go/activities/dynamic-activity',
          'develop/go/activities/benign-exceptions',
        ],
      },
      {
        type: 'category',
        label: 'Workers',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/go/workers/index',
        },
        items: [
          'develop/go/workers/run-worker-process',
          'develop/go/workers/sessions',
          'develop/go/workers/interceptors',
          {
            type: 'category',
            label: 'Serverless Workers',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/go/workers/serverless-workers/index',
            },
            items: [
              'develop/go/workers/serverless-workers/aws-lambda',
              'develop/go/workers/serverless-workers/cloud-run',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Client',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/go/client/index',
        },
        items: ['develop/go/client/temporal-client', 'develop/go/client/namespaces'],
      },
      {
        type: 'category',
        label: 'Nexus',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/go/nexus/index',
        },
        items: [
          'develop/go/nexus/quickstart',
          'develop/go/nexus/feature-guide',
          'develop/go/nexus/standalone-operations',
        ],
      },
      {
        type: 'category',
        label: 'Platform',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/go/platform/index',
        },
        items: ['develop/go/platform/observability', 'develop/go/platform/enriching-ui'],
      },
      {
        type: 'category',
        label: 'Best practices',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/go/best-practices/index',
        },
        items: [
          'develop/go/best-practices/multithreading',
          'develop/go/best-practices/context-propagation',
          'develop/go/best-practices/error-handling',
          'develop/go/best-practices/debugging',
          'develop/go/best-practices/testing-suite',
          {
            type: 'category',
            label: 'Data handling',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/go/best-practices/data-handling/data-handling',
            },
            items: [
              'develop/go/best-practices/data-handling/data-conversion',
              'develop/go/best-practices/data-handling/data-encryption',
              'develop/go/best-practices/data-handling/external-storage',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Integrations',
        className: 'sidebar-integrations',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/go/integrations/index',
        },
        items: [
          'develop/go/integrations/google-adk',
          'develop/go/integrations/opentelemetry-v2',
        ],
      },
    ],
};
const developJavaCategory = {
    type: 'category',
    label: 'Java SDK',
    collapsed: true,
    link: {
      type: 'doc',
      id: 'develop/java/index',
    },
    items: [
      'develop/java/set-up-your-local-java',
      {
        type: 'category',
        label: 'Workflows',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/java/workflows/index',
        },
        items: [
          'develop/java/workflows/basics',
          'develop/java/workflows/child-workflows',
          'develop/java/workflows/continue-as-new',
          'develop/java/workflows/message-passing',
          'develop/java/workflows/cancellation',
          'develop/java/workflows/timeouts',
          'develop/java/workflows/schedules',
          'develop/java/workflows/timers',
          'develop/java/workflows/side-effects',
          'develop/java/workflows/versioning',
          'develop/java/workflows/workflow-streams',
        ],
      },
      {
        type: 'category',
        label: 'Activities',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/java/activities/index',
        },
        items: [
          'develop/java/activities/basics',
          'develop/java/activities/execution',
          {
            type: 'category',
            label: 'Standalone Activities',
            collapsed: true,
            items: [
              'develop/java/activities/standalone-activities-quickstart',
              'develop/java/activities/standalone-activities',
            ],
          },
          'develop/java/activities/timeouts',
          'develop/java/activities/asynchronous-activity',
          'develop/java/activities/benign-exceptions',
        ],
      },
      {
        type: 'category',
        label: 'Workers',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/java/workers/index',
        },
        items: [
          'develop/java/workers/run-worker-process',
          'develop/java/workers/interceptors',
          {
            type: 'category',
            label: 'Serverless Workers',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/java/workers/serverless-workers/index',
            },
            items: [
              'develop/java/workers/serverless-workers/aws-lambda',
              'develop/java/workers/serverless-workers/cloud-run',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Client',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/java/client/index',
        },
        items: ['develop/java/client/temporal-client', 'develop/java/client/namespaces'],
      },
      {
        type: 'category',
        label: 'Nexus',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/java/nexus/index',
        },
        items: [
          'develop/java/nexus/quickstart',
          'develop/java/nexus/feature-guide',
          'develop/java/nexus/standalone-operations',
          {
            type: 'category',
            label: 'Microservice Development Walkthrough',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/java/nexus/development-walkthrough/index',
            },
            items: [
              'develop/java/nexus/development-walkthrough/define-the-data-contract',
              'develop/java/nexus/development-walkthrough/generate-code',
              'develop/java/nexus/development-walkthrough/choose-backing-implementation',
              'develop/java/nexus/development-walkthrough/implement-the-service',
              'develop/java/nexus/development-walkthrough/publish-in-nexus',
              'develop/java/nexus/development-walkthrough/call-the-service',
              'develop/java/nexus/development-walkthrough/add-messaging',
              'develop/java/nexus/development-walkthrough/send-messages',
              'develop/java/nexus/development-walkthrough/add-a-standalone-activity',
              'develop/java/nexus/development-walkthrough/call-the-standalone-activity',
              'develop/java/nexus/development-walkthrough/debugging-and-tips',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Platform',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/java/platform/index',
        },
        items: ['develop/java/platform/observability', 'develop/java/platform/enriching-ui'],
      },
      {
        type: 'category',
        label: 'Best practices',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/java/best-practices/index',
        },
        items: [
          'develop/java/best-practices/error-handling',
          'develop/java/best-practices/testing-suite',
          'develop/java/best-practices/debugging',
          {
            type: 'category',
            label: 'Data handling',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/java/best-practices/data-handling/data-handling',
            },
            items: [
              'develop/java/best-practices/data-handling/data-conversion',
              'develop/java/best-practices/data-handling/data-encryption',
              'develop/java/best-practices/data-handling/external-storage',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Integrations',
        className: 'sidebar-integrations',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/java/integrations/index',
        },
        items: ['develop/java/integrations/spring-boot', 'develop/java/integrations/spring-ai'],
      },
    ],
};
const developPhpCategory = {
    type: 'category',
    label: 'PHP SDK',
    collapsed: true,
    link: {
      type: 'doc',
      id: 'develop/php/index',
    },
    items: [
      'develop/php/set-up-your-local-php',
      {
        type: 'category',
        label: 'Workflows',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/php/workflows/index',
        },
        items: [
          'develop/php/workflows/basics',
          'develop/php/workflows/child-workflows',
          'develop/php/workflows/continue-as-new',
          'develop/php/workflows/cancellation',
          'develop/php/workflows/timeouts',
          'develop/php/workflows/message-passing',
          'develop/php/workflows/schedules',
          'develop/php/workflows/timers',
          'develop/php/workflows/side-effects',
          'develop/php/workflows/versioning',
        ],
      },
      {
        type: 'category',
        label: 'Activities',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/php/activities/index',
        },
        items: [
          'develop/php/activities/basics',
          'develop/php/activities/execution',
          'develop/php/activities/timeouts',
          'develop/php/activities/asynchronous-activity',
        ],
      },
      {
        type: 'category',
        label: 'Workers',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/php/workers/index',
        },
        items: ['develop/php/workers/run-worker-process'],
      },
      {
        type: 'category',
        label: 'Client',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/php/client/index',
        },
        items: ['develop/php/client/temporal-client'],
      },
      {
        type: 'category',
        label: 'Platform',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/php/platform/index',
        },
        items: ['develop/php/platform/observability', 'develop/php/platform/enriching-ui'],
      },
      {
        type: 'category',
        label: 'Best practices',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/php/best-practices/index',
        },
        items: [
          'develop/php/best-practices/testing-suite',
          'develop/php/best-practices/debugging',
          {
            type: 'category',
            label: 'Data handling',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/php/best-practices/data-handling/data-handling',
            },
            items: [
              'develop/php/best-practices/data-handling/data-conversion',
              'develop/php/best-practices/data-handling/data-encryption',
            ],
          },
        ],
      },
    ],
};
const developPythonCategory = {
    type: 'category',
    label: 'Python SDK',
    collapsed: true,
    link: {
      type: 'doc',
      id: 'develop/python/index',
    },
    items: [
      'develop/python/set-up-your-local-python',
      {
        type: 'category',
        label: 'Workflows',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/python/workflows/index',
        },
        items: [
          'develop/python/workflows/basics',
          'develop/python/workflows/child-workflows',
          'develop/python/workflows/continue-as-new',
          'develop/python/workflows/cancellation',
          'develop/python/workflows/timeouts',
          'develop/python/workflows/message-passing',
          'develop/python/workflows/schedules',
          'develop/python/workflows/timers',
          'develop/python/workflows/versioning',
          'develop/python/workflows/workflow-streams',
        ],
      },
      {
        type: 'category',
        label: 'Activities',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/python/activities/index',
        },
        items: [
          'develop/python/activities/basics',
          'develop/python/activities/execution',
          {
            type: 'category',
            label: 'Standalone Activities',
            collapsed: true,
            items: [
              'develop/python/activities/standalone-activities-quickstart',
              'develop/python/activities/standalone-activities',
            ],
          },
          'develop/python/activities/timeouts',
          'develop/python/activities/asynchronous-activity',
          'develop/python/activities/benign-exceptions',
        ],
      },
      {
        type: 'category',
        label: 'Workers',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/python/workers/index',
        },
        items: [
          'develop/python/workers/run-worker-process',
          'develop/python/workers/interceptors',
          {
            type: 'category',
            label: 'Serverless Workers',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/python/workers/serverless-workers/index',
            },
            items: [
              'develop/python/workers/serverless-workers/aws-lambda',
              'develop/python/workers/serverless-workers/modal',
              'develop/python/workers/serverless-workers/agentcore',
              'develop/python/workers/serverless-workers/cloud-run',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Client',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/python/client/index',
        },
        items: ['develop/python/client/temporal-client'],
      },
      {
        type: 'category',
        label: 'Nexus',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/python/nexus/index',
        },
        items: [
          'develop/python/nexus/quickstart',
          'develop/python/nexus/feature-guide',
          'develop/python/nexus/standalone-operations',
        ],
      },
      {
        type: 'category',
        label: 'Platform',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/python/platform/index',
        },
        items: ['develop/python/platform/observability', 'develop/python/platform/enriching-ui'],
      },
      {
        type: 'category',
        label: 'Best practices',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/python/best-practices/index',
        },
        items: [
          'develop/python/best-practices/error-handling',
          'develop/python/best-practices/testing-suite',
          'develop/python/best-practices/python-sdk-sandbox',
          'develop/python/best-practices/debugging',
          {
            type: 'category',
            label: 'Data handling',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/python/best-practices/data-handling/data-handling',
            },
            items: [
              'develop/python/best-practices/data-handling/data-conversion',
              'develop/python/best-practices/data-handling/data-encryption',
              'develop/python/best-practices/data-handling/external-storage',
            ],
          },
          'develop/python/best-practices/python-sdk-sync-vs-async',
        ],
      },
      {
        type: 'category',
        label: 'Integrations',
        className: 'sidebar-integrations',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/python/integrations/index',
        },
        items: [
          'develop/python/integrations/arize',
          'develop/python/integrations/baseten',
          'develop/python/integrations/claude-agent-sdk',
          'develop/python/integrations/deepagents',
          'develop/python/integrations/fireworks-ai',
          'develop/python/integrations/google-adk',
          'develop/python/integrations/google-genai',
          'develop/python/integrations/langgraph',
          'develop/python/integrations/langsmith',
          'develop/python/integrations/locus',
          'develop/python/integrations/mcp',
          'develop/python/integrations/microsoft-agent-framework',
          'develop/python/integrations/nemo-relay',
          'develop/python/integrations/openai-agents',
          'develop/python/integrations/openrouter',
          'develop/python/integrations/strands-agents',
          'develop/python/integrations/together-ai',
        ],
      },
    ],
};
const developRubyCategory = {
    type: 'category',
    label: 'Ruby SDK',
    collapsed: true,
    link: {
      type: 'doc',
      id: 'develop/ruby/index',
    },
    items: [
      'develop/ruby/set-up-local-ruby',
      {
        type: 'category',
        label: 'Workflows',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/ruby/workflows/index',
        },
        items: [
          'develop/ruby/workflows/basics',
          'develop/ruby/workflows/child-workflows',
          'develop/ruby/workflows/continue-as-new',
          'develop/ruby/workflows/cancellation',
          'develop/ruby/workflows/timeouts',
          'develop/ruby/workflows/message-passing',
          'develop/ruby/workflows/schedules',
          'develop/ruby/workflows/timers',
          'develop/ruby/workflows/futures',
          'develop/ruby/workflows/dynamic-workflow',
          'develop/ruby/workflows/versioning',
        ],
      },
      {
        type: 'category',
        label: 'Activities',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/ruby/activities/index',
        },
        items: [
          'develop/ruby/activities/basics',
          'develop/ruby/activities/execution',
          {
            type: 'category',
            label: 'Standalone Activities',
            collapsed: true,
            items: [
              'develop/ruby/activities/standalone-activities-quickstart',
              'develop/ruby/activities/standalone-activities',
            ],
          },
          'develop/ruby/activities/timeouts',
          'develop/ruby/activities/asynchronous-activity',
          'develop/ruby/activities/dynamic-activity',
          'develop/ruby/activities/benign-exceptions',
        ],
      },
      {
        type: 'category',
        label: 'Workers',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/ruby/workers/index',
        },
        items: [
          'develop/ruby/workers/run-worker-process',
          {
            type: 'category',
            label: 'Serverless Workers',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/ruby/workers/serverless-workers/index',
            },
            items: [
              'develop/ruby/workers/serverless-workers/cloud-run',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Client',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/ruby/client/index',
        },
        items: [
          'develop/ruby/client/temporal-client'
        ],
      },
      {
        type: 'category',
        label: 'Platform',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/ruby/platform/index',
        },
        items: [
          'develop/ruby/platform/observability',
          'develop/ruby/platform/enriching-ui'
        ],
      },
      {
        type: 'category',
        label: 'Best practices',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/ruby/best-practices/index',
        },
        items: [
          'develop/ruby/best-practices/error-handling',
          'develop/ruby/best-practices/testing-suite',
          'develop/ruby/best-practices/debugging',
          {
            type: 'category',
            label: 'Data handling',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/ruby/best-practices/data-handling/data-handling',
            },
            items: [
              'develop/ruby/best-practices/data-handling/data-conversion',
              'develop/ruby/best-practices/data-handling/data-encryption',
              'develop/ruby/best-practices/data-handling/external-storage',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Integrations',
        className: 'sidebar-integrations',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/ruby/integrations/index',
        },
        items: [
          'develop/ruby/integrations/rails-integration'
        ],
      },
    ],
};
const developRustCategory = {
    type: 'category',
    label: 'Rust SDK',
    collapsed: true,
    link: {
      type: 'doc',
      id: 'develop/rust/index',
    },
    items: [
      'develop/rust/quickstart',
      {
        type: 'category',
        label: 'Workflows',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/rust/workflows/index',
        },
        items: [
          'develop/rust/workflows/basics',
          'develop/rust/workflows/child-workflows',
          'develop/rust/workflows/continue-as-new',
          'develop/rust/workflows/message-passing',
          'develop/rust/workflows/cancellation',
          'develop/rust/workflows/timers',
          'develop/rust/workflows/timeouts',
        ],
      },
      {
        type: 'category',
        label: 'Activities',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/rust/activities/index',
        },
        items: [
          'develop/rust/activities/basics',
          'develop/rust/activities/execution',
          {
            type: 'category',
            label: 'Standalone Activities',
            collapsed: true,
            items: [
              'develop/rust/activities/standalone-activities-quickstart',
              'develop/rust/activities/standalone-activities',
            ],
          },
          'develop/rust/activities/timeouts',
        ],
      },
      {
        type: 'category',
        label: 'Workers',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/rust/workers/index',
        },
        items: [
          'develop/rust/workers/worker-process',
          {
            type: 'category',
            label: 'Serverless Workers',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/rust/workers/serverless-workers/index',
            },
            items: [
              'develop/rust/workers/serverless-workers/cloud-run',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Client',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/rust/client/index',
        },
        items: [
          'develop/rust/client/temporal-client'
        ],
      },
      {
        type: 'category',
        label: 'Nexus',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/rust/nexus/index',
        },
        items: [
          'develop/rust/nexus/feature-guide'
        ],
      },
      {
        type: 'category',
        label: 'Best practices',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/rust/best-practices/index',
        },
        items: [
          {
            type: 'category',
            label: 'Data handling',
            collapsed: true,
            items: ['develop/rust/best-practices/data-handling/external-storage'],
          },
        ],
      },
    ],
};
const developTypeScriptCategory = {
    type: 'category',
    label: 'TypeScript SDK',
    collapsed: true,
    link: {
      type: 'doc',
      id: 'develop/typescript/index',
    },
    items: [
      'develop/typescript/set-up-your-local-typescript',
      {
        type: 'category',
        label: 'Workflows',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/typescript/workflows/index',
        },
        items: [
          'develop/typescript/workflows/basics',
          'develop/typescript/workflows/child-workflows',
          'develop/typescript/workflows/continue-as-new',
          'develop/typescript/workflows/message-passing',
          'develop/typescript/workflows/cancellation',
          'develop/typescript/workflows/cancellation-scopes',
          'develop/typescript/workflows/timeouts',
          'develop/typescript/workflows/schedules',
          'develop/typescript/workflows/timers',
          'develop/typescript/workflows/versioning',
          'develop/typescript/workflows/workflow-streams',
        ],
      },
      {
        type: 'category',
        label: 'Activities',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/typescript/activities/index',
        },
        items: [
          'develop/typescript/activities/basics',
          'develop/typescript/activities/execution',
          {
            type: 'category',
            label: 'Standalone Activities',
            collapsed: true,
            items: [
              'develop/typescript/activities/standalone-activities-quickstart',
              'develop/typescript/activities/standalone-activities',
            ],
          },
          'develop/typescript/activities/timeouts',
          'develop/typescript/activities/asynchronous-activity',
          'develop/typescript/activities/benign-exceptions',
        ],
      },
      {
        type: 'category',
        label: 'Workers',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/typescript/workers/index',
        },
        items: [
          'develop/typescript/workers/run-worker-process',
          'develop/typescript/workers/interceptors',
          {
            type: 'category',
            label: 'Serverless Workers',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/typescript/workers/serverless-workers/index',
            },
            items: [
              'develop/typescript/workers/serverless-workers/aws-lambda',
              'develop/typescript/workers/serverless-workers/cloud-run',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Client',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/typescript/client/index',
        },
        items: [
          'develop/typescript/client/temporal-client',
          'develop/typescript/client/namespaces'
        ],
      },
      {
        type: 'category',
        label: 'Nexus',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/typescript/nexus/index',
        },
        items: [
          'develop/typescript/nexus/quickstart',
          'develop/typescript/nexus/feature-guide',
          'develop/typescript/nexus/standalone-operations',
        ],
      },
      {
        type: 'category',
        label: 'Platform',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/typescript/platform/index',
        },
        items: [
          'develop/typescript/platform/observability',
          'develop/typescript/platform/enriching-ui'
        ],
      },
      {
        type: 'category',
        label: 'Best practices',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/typescript/best-practices/index',
        },
        items: [
          'develop/typescript/best-practices/testing-suite',
          'develop/typescript/best-practices/debugging',
          'develop/typescript/best-practices/entity-pattern',
          {
            type: 'category',
            label: 'Data handling',
            collapsed: true,
            link: {
              type: 'doc',
              id: 'develop/typescript/best-practices/data-handling/data-handling',
            },
            items: [
              'develop/typescript/best-practices/data-handling/data-conversion',
              'develop/typescript/best-practices/data-handling/data-encryption',
              'develop/typescript/best-practices/data-handling/external-storage',
            ],
          },
        ],
      },
      {
        type: 'category',
        label: 'Integrations',
        className: 'sidebar-integrations',
        collapsed: true,
        link: {
          type: 'doc',
          id: 'develop/typescript/integrations/index',
        },
        items: [
          'develop/typescript/integrations/ai-sdk',
          'develop/typescript/integrations/google-adk-agents',
          'develop/typescript/integrations/langsmith',
          'develop/typescript/integrations/openai-agents',
          'develop/typescript/integrations/strands-agents',
        ],
      },
    ],
};

const developSdkCategoriesById = {
  dotnet: developDotnetCategory,
  go: developGoCategory,
  java: developJavaCategory,
  php: developPhpCategory,
  python: developPythonCategory,
  ruby: developRubyCategory,
  rust: developRustCategory,
  typescript: developTypeScriptCategory,
};

module.exports = {
  documentation: [
    'index',
    'quickstarts',
    {
      type: 'category',
      label: 'Evaluate',
      collapsed: true,
      link: {
        type: 'doc',
        id: 'evaluate/index',
      },
      items: [
        'evaluate/why-temporal',
        'evaluate/understanding-temporal',
        {
          type: 'category',
          label: 'Features',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'evaluate/features/index',
          },
          items: [
            'evaluate/features/core-primitives',
            'evaluate/features/timeouts-and-retries',
            'evaluate/features/child-workflows',
            'evaluate/features/nexus',
            'evaluate/features/workflow-message-passing',
            'evaluate/features/cancellation-and-termination',
            'evaluate/features/observability',
            'evaluate/features/data-encryption',
            'evaluate/features/schedules',
            'evaluate/features/job-queue',
            'evaluate/features/serverless-workers/index',
          ],
        },
        {
          type: 'category',
          label: 'Temporal Cloud',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'evaluate/cloud/index',
          },
          items: [
            'evaluate/cloud/security',
            'evaluate/cloud/regions',
            'evaluate/cloud/limits',
            'evaluate/cloud/pricing',
            'evaluate/cloud/actions',
            'evaluate/cloud/support',
          ],
        },
        {
          type: 'category',
          label: 'Product release stages',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'evaluate/product-release-stages',
          },
          items: [
            {
              type: 'link',
              label: 'Changelog',
              href: 'https://temporal.io/change-log',
            },
          ],
        },
        'security',
        'evaluate/use-cases-design-patterns',
      ],
    },
    {
      type: 'category',
      label: 'Develop',
      collapsed: true,
      link: {
        type: 'doc',
        id: 'develop/index',
      },
      items: [
        ...SDKS.map(({ id }) => developSdkCategoriesById[id]),
        'develop/environment-configuration',
        {
          type: 'category',
          label: 'Worker performance',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'develop/worker-performance/index',
          },
          items: [
            'develop/worker-performance/metrics',
            'develop/worker-performance/configuration',
            'develop/worker-performance/runtime-tuning',
            'develop/worker-performance/workflow-cache',
            'develop/worker-performance/task-queues',
            'develop/worker-tuning-reference',
          ],
        },
        'develop/safe-deployments',
        'develop/plugins-guide',
        'develop/task-queue-priority-fairness',
      ],
    },
    {
      type: 'category',
      label: 'Temporal Cloud',
      collapsed: true,
      link: {
        type: 'doc',
        id: 'cloud/index',
      },
      items: [
        {
          type: 'category',
          label: 'Get started with Cloud',
          collapsed: false,
          link: {
            type: 'doc',
            id: 'cloud/get-started/index',
          },
          items: [
            'cloud/get-started/namespaces',
            'cloud/get-started/api-keys',
            'cloud/get-started/certificates'
          ],
        },
        {
          type: 'category',
          label: 'Account access',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'cloud/manage-access/index',
          },
          items: [
            'cloud/manage-access/roles-and-permissions',
            'cloud/manage-access/users',
            'cloud/manage-access/user-groups',
            'cloud/manage-access/service-accounts',
            'cloud/manage-access/custom-roles',
            'cloud/manage-access/saml',
            'cloud/manage-access/scim',
            'cloud/manage-access/permissions-reference',
          ],
        },
        {
          type: 'category',
          label: 'Audit Logging',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'cloud/audit-logs',
          },
          items: [
            'cloud/audit-logs-aws',
            'cloud/audit-logs-gcp', // pre-release
          ],
        },
        {
          type: 'category',
          label: 'Billing and Usage',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'cloud/billing-and-usage/index',
          },
          items: [
            'cloud/billing-and-usage/billing',
            'cloud/billing-and-usage/marketplace',
            'cloud/billing-and-usage/billing-api',
            'cloud/billing-and-usage/actions-usage',
          ],
        },
        {
          type: 'category',
          label: 'CLI (tcld)',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'cloud/tcld/index',
          },
          items: [
            'cloud/tcld/account',
            'cloud/tcld/apikey',
            'cloud/tcld/connectivity-rule',
            'cloud/tcld/feature',
            'cloud/tcld/generate-certificates',
            'cloud/tcld/login',
            'cloud/tcld/logout',
            'cloud/tcld/migration',
            'cloud/tcld/namespace',
            'cloud/tcld/nexus',
            'cloud/tcld/request',
            'cloud/tcld/service-account',
            'cloud/tcld/user',
            'cloud/tcld/user-group',
            'cloud/tcld/version',
          ],
        },
        {
          type: 'category',
          label: 'Connectivity',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'cloud/connectivity/index',
          },
          items: [
            'cloud/connectivity/aws-connectivity',
            'cloud/connectivity/gcp-connectivity',
            'cloud/connectivity/azure-connectivity',
            'cloud/connectivity/ip-addresses',
          ],
        },
        {
          type: 'category',
          label: 'Export',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'cloud/export',
          },
          items: [
            'cloud/aws-export-s3',
            'cloud/gcp-export-gcs',
            'cloud/azure-export-blob-storage'
          ],
        },
        {
          type: 'category',
          label: 'High Availability',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'cloud/high-availability/index',
          },
          items: [
            'cloud/high-availability/enable',
            'cloud/high-availability/architecture-patterns',
            'cloud/high-availability/monitoring',
            {
              type: 'category',
              label: 'Failovers',
              collapsed: true,
              link: {
                type: 'doc',
                id: 'cloud/high-availability/failovers/failovers',
              },
              items: [
                'cloud/high-availability/failovers/manage-failovers',
              ],
            },
            'cloud/high-availability/ha-connectivity',
          ],
        },
        {
          type: 'category',
          label: 'Migrate',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'cloud/migrate/index',
          },
          items: [
            'cloud/migrate/automated',
            'cloud/migrate/manual',
            'cloud/migrate/between-regions-or-cloud-providers',
            'cloud/migrate/estimate-actions',
          ],
        },
        {
          type: 'category',
          label: 'Monitor',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'cloud/monitor/index',
          },
          items: [
            {
              type: 'category',
              label: 'Set up Cloud metrics',
              collapsed: true,
              link: {
                type: 'doc',
                id: 'cloud/metrics/openmetrics/index',
              },
              items: [
                'cloud/metrics/openmetrics/metrics-integrations',
                'cloud/metrics/openmetrics/api-reference',
                'cloud/metrics/openmetrics/metrics-reference',
                'cloud/metrics/openmetrics/faq',
              ],
            },
            'cloud/metrics/sdk-metrics-setup',
            'cloud/worker-health',
            'cloud/service-health',
            'cloud/notifications',
          ],
        },
        {
          type: 'category',
          label: 'Temporal Nexus',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'cloud/nexus/index',
          },
          items: [
            'cloud/nexus/security',
            'cloud/nexus/observability',
            'cloud/nexus/latency-availability',
            'cloud/nexus/limits',
            'cloud/nexus/pricing',
          ],
        },
        'cloud/capacity-modes',
        'cloud/operation-api',
        'cloud/deprecation-policy',
        'cloud/rpo-rto',
        'cloud/projects',
        'cloud/payload-encryption-validation',
        'cloud/terraform-provider',
        'cloud/slo',
      ],
    },
    {
      type: 'category',
      label: 'Deploy to production',
      collapsed: true,
      link: {
        type: 'doc',
        id: 'production-deployment/index',
      },
      items: [
        {
          type: 'category',
          label: 'Self-host',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'production-deployment/self-hosted-guide/index',
          },
          items: [
            'production-deployment/self-hosted-guide/deployment',
            'production-deployment/self-hosted-guide/small-deployment',
            'production-deployment/self-hosted-guide/embedded-server',
            'production-deployment/self-hosted-guide/checklist',
            'production-deployment/self-hosted-guide/defaults',
            'production-deployment/self-hosted-guide/namespaces',
            'production-deployment/self-hosted-guide/security',
            'production-deployment/self-hosted-guide/monitoring',
            {
              type: 'category',
              label: 'Visibility',
              collapsed: true,
              link: {
                type: 'doc',
                id: 'production-deployment/self-hosted-guide/visibility/index',
              },
              items: [
                'production-deployment/self-hosted-guide/visibility/mysql',
                'production-deployment/self-hosted-guide/visibility/postgresql',
                'production-deployment/self-hosted-guide/visibility/sqlite',
                'production-deployment/self-hosted-guide/visibility/legacy-standard',
                'production-deployment/self-hosted-guide/visibility/elasticsearch',
                'production-deployment/self-hosted-guide/visibility/dual-visibility',
                'production-deployment/self-hosted-guide/visibility/migrate',
                'production-deployment/self-hosted-guide/visibility/custom-search-attributes',
              ],
            },
            'production-deployment/self-hosted-guide/upgrade-server',
            'production-deployment/self-hosted-guide/archival',
            'production-deployment/self-hosted-guide/multi-cluster-replication',
            'production-deployment/self-hosted-guide/nexus',
            'production-deployment/self-hosted-guide/server-frontend-api-reference',
          ],
        },
        {
          type: 'category',
          label: 'Worker deployments',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'production-deployment/worker-deployments/index',
          },
          items: [
            {
              type: 'category',
              label: 'Worker Versioning',
              collapsed: true,
              link: {
                type: 'doc',
                id: 'production-deployment/worker-deployments/worker-versioning/index',
              },
              items: [
                'production-deployment/worker-deployments/worker-versioning/configure-worker',
                'production-deployment/worker-deployments/worker-versioning/roll-out-and-pin',
                'production-deployment/worker-deployments/worker-versioning/upgrade-on-continue-as-new',
                'production-deployment/worker-deployments/worker-versioning/sunset-and-gc',
                'production-deployment/worker-deployments/recover-pinned-workflows',
                'production-deployment/worker-deployments/unversioned-to-versioned-migration',
              ],
            },
            'production-deployment/worker-deployments/kubernetes-controller',
            'production-deployment/worker-deployments/deploy-workers-to-aws-eks',
            {
              type: 'category',
              label: 'Serverless Workers',
              collapsed: true,
              link: {
                type: 'doc',
                id: 'production-deployment/worker-deployments/serverless-workers/index',
              },
              items: [
                {
                  type: 'category',
                  label: 'AWS Lambda',
                  collapsed: true,
                  link: {
                    type: 'doc',
                    id: 'production-deployment/worker-deployments/serverless-workers/aws-lambda/index',
                  },
                  items: [
                    'production-deployment/worker-deployments/serverless-workers/aws-lambda/local-development',
                    'production-deployment/worker-deployments/serverless-workers/aws-lambda/self-hosted-setup',
                    'production-deployment/worker-deployments/serverless-workers/aws-lambda/high-availability',
                  ],
                },
                'production-deployment/worker-deployments/serverless-workers/modal',
                {
                  type: 'category',
                  label: 'Amazon Bedrock AgentCore',
                  collapsed: true,
                  link: {
                    type: 'doc',
                    id: 'production-deployment/worker-deployments/serverless-workers/agentcore',
                  },
                  items: [
                    'production-deployment/worker-deployments/serverless-workers/agentcore-self-hosted-setup',
                  ],
                },
                {
                  type: 'category',
                  label: 'GCP Cloud Run',
                  collapsed: true,
                  link: {
                    type: 'doc',
                    id: 'production-deployment/worker-deployments/serverless-workers/cloud-run/index',
                  },
                  items: [
                    'production-deployment/worker-deployments/serverless-workers/cloud-run/self-hosted-setup',
                    'production-deployment/worker-deployments/serverless-workers/cloud-run/high-availability',
                  ],
                },
              ],
            },
          ],
        },
        'production-deployment/data-encryption',
        {
          type: 'category',
          label: 'Temporal Proxy',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'production-deployment/temporal-proxy/index',
          },
          items: [
            'production-deployment/temporal-proxy/configure',
            'production-deployment/temporal-proxy/encrypt-payloads',
            'production-deployment/temporal-proxy/compress-payloads',
            'production-deployment/temporal-proxy/codec-server',
            'production-deployment/temporal-proxy/deploy-kubernetes',
            'production-deployment/temporal-proxy/sizing-and-performance',
          ],
        },
      ],
    },
    {
      type: 'category',
      label: 'CLI (temporal)',
      collapsed: true,
      link: {
        type: 'doc',
        id: 'cli/index',
      },
      items: [
        'cli/setup-cli',
        'cli/cloud',
        'cli/cli-basics',
        {
          type: 'category',
          label: 'Command reference',
          collapsed: true,
          link: { type: 'doc', id: 'cli/command-reference/index' },
          items: [
            'cli/command-reference/activity',
            'cli/command-reference/batch',
            {
              type: 'category',
              label: 'cloud',
              collapsed: true,
              link: { type: 'doc', id: 'cli/command-reference/cloud/index' },
              items: [
                'cli/command-reference/cloud/account',
                'cli/command-reference/cloud/apikey',
                'cli/command-reference/cloud/async-operation',
                'cli/command-reference/cloud/connectivity',
                'cli/command-reference/cloud/custom-role',
                'cli/command-reference/cloud/login',
                'cli/command-reference/cloud/logout',
                'cli/command-reference/cloud/namespace',
                'cli/command-reference/cloud/nexus',
                'cli/command-reference/cloud/project',
                'cli/command-reference/cloud/region',
                'cli/command-reference/cloud/service-account',
                'cli/command-reference/cloud/user',
                'cli/command-reference/cloud/user-group',
                'cli/command-reference/cloud/whoami',
              ],
            },
            'cli/command-reference/config',
            'cli/command-reference/env',
            'cli/command-reference/nexus',
            'cli/command-reference/operator',
            'cli/command-reference/schedule',
            'cli/command-reference/server',
            'cli/command-reference/task-queue',
            'cli/command-reference/worker',
            'cli/command-reference/workflow',
          ],
        },
      ],
    },
    {
      type: 'category',
      label: 'Design Patterns',
      collapsed: true,
      link: { type: 'doc', id: 'design-patterns/index' },
      items: [
        {
          type: 'category',
          label: "Task Orchestration",
          collapsed: true,
          link: { type: 'doc', id: 'design-patterns/task-orchestration-patterns' },
          items: [
            'design-patterns/child-workflows',
            'design-patterns/parallel-execution',
            'design-patterns/pick-first',
          ],
        },
        {
          type: 'category',
          label: "Workflow Messaging",
          collapsed: true,
          link: { type: 'doc', id: 'design-patterns/workflow-messaging-patterns' },
          items: [
            'design-patterns/signal-with-start',
            'design-patterns/request-response-via-updates',
            'design-patterns/event-accumulator',
          ],
        },
        {
          type: 'category',
          label: "Entity & Lifecycle",
          collapsed: true,
          link: { type: 'doc', id: 'design-patterns/entity-lifecycle-patterns' },
          items: [
            'design-patterns/entity-workflow',
            'design-patterns/continue-as-new',
            'design-patterns/updatable-timer',
          ],
        },
        {
          type: 'category',
          label: "External Interaction",
          collapsed: true,
          link: { type: 'doc', id: 'design-patterns/external-interaction-patterns' },
          items: [
            'design-patterns/polling',
            'design-patterns/long-running-activity',
            'design-patterns/delayed-start',
            'design-patterns/delayed-callback',
            'design-patterns/approval',
          ],
        },
        {
          type: 'category',
          label: "Distributed Transaction",
          collapsed: true,
          link: { type: 'doc', id: 'design-patterns/distributed-transaction-patterns' },
          items: [
            'design-patterns/saga-pattern',
            'design-patterns/early-return',
          ],
        },
        {
          type: 'category',
          label: "Error Handling & Retry",
          collapsed: true,
          link: { type: 'doc', id: 'design-patterns/error-handling-patterns' },
          items: [
            'design-patterns/fixed-count-retries',
            'design-patterns/fixed-wall-time-retries',
            'design-patterns/non-retryable-errors',
            'design-patterns/delayed-retry',
            'design-patterns/fast-slow-retries',
            'design-patterns/retry-metrics',
            'design-patterns/resumable-activity',
          ],
        },
        {
          type: 'category',
          label: "Batch Processing",
          collapsed: true,
          link: { type: 'doc', id: 'design-patterns/batch-processing-patterns' },
          items: [
            'design-patterns/fanout-child-workflows',
            'design-patterns/batch-iterator',
            'design-patterns/sliding-window',
            'design-patterns/mapreduce-tree',
          ],
        },
        {
          type: 'category',
          label: "QoS & Throughput",
          collapsed: true,
          link: { type: 'doc', id: 'design-patterns/qos-throughput-patterns' },
          items: [
            'design-patterns/downstream-rate-limiting',
            'design-patterns/priority-task-queues',
            'design-patterns/fairness',
          ],
        },
        {
          type: 'category',
          label: "Performance & Latency",
          collapsed: true,
          link: { type: 'doc', id: 'design-patterns/performance-latency-patterns' },
          items: [
            'design-patterns/local-activities',
            'design-patterns/early-return-local-activities',
            'design-patterns/eager-workflow-start',
          ],
        },
        {
          type: 'category',
          label: "Worker Configuration",
          collapsed: true,
          link: { type: 'doc', id: 'design-patterns/worker-configuration-patterns' },
          items: [
            'design-patterns/worker-specific-taskqueue',
            'design-patterns/activity-dependency-injection',
          ],
        },
      ],
    },
    {
      type: 'category',
      label: 'Guides',
      collapsed: true,
      link: {
        type: 'doc',
        id: 'guides/index',
      },
      items: [
        'guides/durable-agent-on-agentcore',
        'guides/entity-pattern-loyalty-points',
        'guides/recover-without-restart',
        'guides/route-specialized-workloads',
        'guides/worker-execution-affinity',
        'guides/temporary-rate-limit-increases',
        'guides/reliable-document-approvals',
        'guides/rate-limit-downstream-apis',
        'guides/durable-gaming-sessions',
        'guides/lock-shared-resources',
        'guides/celery-to-standalone-activity',
      ],
    },
    {
      type: 'category',
      label: 'Durable AI',
      collapsed: true,
      link: { type: 'doc', id: 'ai/index' },
      items: [
        { type: 'link', label: 'AI Cookbook', href: '/ai/cookbook' },
        'ai/featured/memory-state-stripe',
        'ai/featured/agent-gateway-nexus',
        'ai/featured/mcp-gateway-code-mode',
        'ai/featured/long-term-memory-agentcore',
      ],
    },
    {
      type: 'category',
      label: 'References',
      collapsed: true,
      link: {
        type: 'doc',
        id: 'references/index',
      },
      items: [
        'references/api-reference',
        'references/service-metrics',
        'references/sdk-metrics',
        'references/client-environment-configuration',
        'references/service-configuration',
        'references/dynamic-configuration',
        'references/web-ui-configuration',
        'references/web-ui-environment-variables',
        'references/server-options',
        'references/commands',
        'references/workflow-task-errors',
        'references/events',
        'references/failures',
        'references/operation-list',
      ],
    },
    {
      type: 'category',
      label: 'Troubleshooting',
      collapsed: true,
      link: {
        type: 'doc',
        id: 'troubleshooting/index',
      },
      items: [
        'troubleshooting/activity-heartbeat-timeouts',
        'troubleshooting/blob-size-limit-error',
        'troubleshooting/deadline-exceeded-error',
        'troubleshooting/last-connection-error',
        'troubleshooting/performance-bottlenecks',
        'troubleshooting/schedule-missed-actions',
        'troubleshooting/request-failures',
        'troubleshooting/worker-capacity',
        'troubleshooting/execution-failures',
        {
          type: 'category',
          label: 'Serverless Workers',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'troubleshooting/serverless-workers/index',
          },
          items: [
            'troubleshooting/serverless-workers/aws',
            'troubleshooting/serverless-workers/modal',
            'troubleshooting/serverless-workers/cloud-run',
          ],
        },
      ],
    },
    {
      type: 'category',
      label: 'Best practices',
      collapsed: true,
      link: {
        type: 'doc',
        id: 'best-practices/index',
      },
      items: [
        'best-practices/managing-namespace',
        'best-practices/multi-tenant-patterns',
        'best-practices/managing-aps-limits',
        'best-practices/cost-optimization',
        'best-practices/cost-governance',
        'best-practices/cloud-access-control',
        'best-practices/security-controls',
        'best-practices/worker',
        'best-practices/worker-alerting',
        'best-practices/error-handling',
        'best-practices/pre-production-testing',
        'best-practices/knowledge-hub',
      ],
    },
    {
      type: 'category',
      label: 'Encyclopedia',
      // A/B experiment target: see src/experiments/experiments.js.
      className: 'docs-exp-sidebar-concepts',
      collapsed: true,
      link: {
        type: 'doc',
        id: 'encyclopedia/index',
      },
      items: [
        'encyclopedia/temporal',
        'encyclopedia/durable-execution',
        {
          type: 'category',
          label: 'Architecture',
          collapsed: true,
          items: [
            'encyclopedia/architecture/temporal-architecture',
            'encyclopedia/architecture/how-temporal-works',
            'encyclopedia/architecture/temporal-sdks',
          ],
        },
        'encyclopedia/temporal-client',
        {
          type: 'category',
          label: 'Workflows',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/workflow/workflow-overview',
          },
          items: [
            'encyclopedia/workflow/workflow-definition',
            {
              type: 'category',
              label: 'Workflow Execution',
              collapsed: true,
              link: {
                type: 'doc',
                id: 'encyclopedia/workflow/workflow-execution/workflow-execution',
              },
              items: [
                'encyclopedia/workflow/workflow-execution/workflowid-runid',
                'encyclopedia/workflow/workflow-execution/event',
                'encyclopedia/workflow/workflow-execution/continue-as-new',
                'encyclopedia/workflow/workflow-execution/limits',
                'encyclopedia/workflow/workflow-execution/timers-delays',
              ],
            },
            'encyclopedia/workflow/cancellation-and-termination',
            'encyclopedia/workflow/workflow-pause',
            'encyclopedia/workflow/dynamic-handler',
            'encyclopedia/workflow/workflow-schedule',
            'encyclopedia/workflow/cron-job',
            'encyclopedia/workflow/patching',
          ],
        },
        {
          type: 'category',
          label: 'Activities',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/activities/activities',
          },
          items: [
            'encyclopedia/activities/activity-definition',
            {
              type: 'category',
              label: 'Activity Execution',
              collapsed: false,
              link: {
                type: 'doc',
                id: 'encyclopedia/activities/activity-execution',
              },
              items: [
                'encyclopedia/activities/workflow-activity',
                'encyclopedia/activities/standalone-activity',
                'encyclopedia/activities/local-activity',
              ],
            },
            {
              type: 'category',
              label: 'Activity Operations',
              collapsed: true,
              link: {
                type: 'doc',
                id: 'encyclopedia/activities/activity-operations/index',
              },
              items: [
                'encyclopedia/activities/activity-operations/pause',
                'encyclopedia/activities/activity-operations/unpause',
                'encyclopedia/activities/activity-operations/reset',
                'encyclopedia/activities/activity-operations/update-options',
                'encyclopedia/activities/activity-operations/request-cancel',
                'encyclopedia/activities/activity-operations/terminate',
                'encyclopedia/activities/activity-operations/delete',
              ],
            },
          ],
        },
        {
          type: 'category',
          label: 'Failures and error handling',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/failures-and-error-handling',
          },
          items: [
            'encyclopedia/application-failures',
            'encyclopedia/detecting-activity-failures',
            'encyclopedia/detecting-workflow-failures',
            'encyclopedia/retry-policies',
          ],
        },
        {
          type: 'category',
          label: 'Workers',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/workers/workers',
          },
          items: [
            'encyclopedia/workers/tasks',
            'encyclopedia/workers/task-queues',
            'encyclopedia/workers/task-queue-naming',
            'encyclopedia/workers/task-routing-worker-sessions',
            'encyclopedia/workers/sticky-execution',
            'encyclopedia/workers/worker-shutdown',
            'encyclopedia/workers/worker-versioning',
            {
              type: 'category',
              label: 'Serverless Workers',
              collapsed: true,
              link: { type: 'doc', id: 'encyclopedia/workers/serverless-workers/serverless-workers' },
              items: [
                'encyclopedia/workers/serverless-workers/serverless-workers-aws-lambda',
                'encyclopedia/workers/serverless-workers/serverless-workers-modal',
                'encyclopedia/workers/serverless-workers/serverless-workers-agentcore',
                'encyclopedia/workers/serverless-workers/serverless-workers-cloud-run',
                'encyclopedia/workers/serverless-workers/serverless-workers-high-availability',
              ],
            },
          ],
        },
        {
          type: 'category',
          label: 'Event History',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/event-history/event-history',
          },
          items: [
            'encyclopedia/event-history/event-history-go',
            'encyclopedia/event-history/event-history-dotnet',
            'encyclopedia/event-history/event-history-java',
            'encyclopedia/event-history/event-history-python',
            'encyclopedia/event-history/event-history-typescript',
          ],
        },
        {
          type: 'category',
          label: 'Workflow Message Passing',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/workflow-message-passing/workflow-message-passing',
          },
          items: [
            'encyclopedia/workflow-message-passing/sending-messages',
            'encyclopedia/workflow-message-passing/handling-messages',
            'encyclopedia/workflow-message-passing/workflow-streams',
          ],
        },
        {
          type: 'category',
          label: 'Child Workflows',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/child-workflows/child-workflows',
          },
          items: ['encyclopedia/child-workflows/parent-close-policy'],
        },
        {
          type: 'category',
          label: 'Visibility',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/visibility/visibility',
          },
          items: [
            'encyclopedia/visibility/dual-visibility',
            'encyclopedia/visibility/list-filter',
            'encyclopedia/visibility/search-attribute',
          ],
        },
        'encyclopedia/principal-attribution',
        {
          type: 'category',
          label: 'Temporal Service',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/temporal-service/temporal-service',
          },
          items: [
            'encyclopedia/temporal-service/temporal-server',
            'encyclopedia/temporal-service/persistence',
            'encyclopedia/temporal-service/visibility',
            'encyclopedia/temporal-service/archival',
            'encyclopedia/temporal-service/temporal-service-configuration',
            'encyclopedia/temporal-service/multi-cluster-replication',
          ],
        },
        {
          type: 'category',
          label: 'Namespaces',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/namespaces/namespaces',
          },
          items: ['encyclopedia/namespaces/global-namespaces'],
        },
        {
          type: 'category',
          label: 'Temporal Nexus',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/nexus/nexus',
          },
          items: [
            'encyclopedia/nexus/choosing-a-nexus-approach',
            'encyclopedia/nexus/how-nexus-works',
            'encyclopedia/nexus/nexus-services',
            'encyclopedia/nexus/nexus-operations',
            'encyclopedia/nexus/nexus-endpoints',
            'encyclopedia/nexus/nexus-registry',
            'encyclopedia/nexus/nexus-patterns',
            'encyclopedia/nexus/nexus-security',
            'encyclopedia/nexus/nexus-execution-debugging',
            'encyclopedia/nexus/nexus-error-handling',
            'encyclopedia/nexus/nexus-metrics',
            // Pre-release features, kept at the bottom of the section.
            'encyclopedia/nexus/temporal-operation-handler',
            'encyclopedia/nexus/nexgen',
            'encyclopedia/nexus/standalone-nexus-operation',
            'encyclopedia/nexus/standalone-nexus-operation-callbacks',
            'encyclopedia/nexus/nexus-standalone-activity',
          ],
        },
        {
          type: 'category',
          label: 'Extensibility',
          collapsed: true,
          link: {
            type: 'doc',
            id: 'encyclopedia/extensibility',
          },
          items: [
            {
              type: 'category',
              label: 'Data Conversion',
              collapsed: true,
              link: {
                type: 'doc',
                id: 'encyclopedia/data-conversion/dataconversion',
              },
              items: [
                'encyclopedia/data-conversion/default-custom-data-converters',
                'encyclopedia/data-conversion/payload-converter',
                'encyclopedia/data-conversion/payload-codec',
                'encyclopedia/data-conversion/failure-converter',
                'encyclopedia/data-conversion/remote-data-encoding',
                'encyclopedia/data-conversion/codec-server',
                'encyclopedia/data-conversion/external-storage',
                'encyclopedia/data-conversion/key-management',
              ],
            },
            'encyclopedia/context-propagation',
            'encyclopedia/interceptors',
            'encyclopedia/plugins',
          ],
        },
        'web-ui',
      ],
    },
    {
      type: 'category',
      label: 'Interactive Demos',
      collapsed: true,
      items: [
        'demos/standalone-activities',
        'demos/serverless-workers',
        'demos/activity-retry-simulator',
        'demos/worker-tuning-simulator',
        'demos/priority-fairness-walkthrough',
      ],
    },
    'integrations',
    'glossary',
    'with-ai',
    // {
    //   type: "autogenerated",
    //   dirName: "./dev-guide", // '.' means the current docs folder
    // },
  ],
  tctl: [
    'tctl-v1/index',
    'tctl-v1/activity',
    'tctl-v1/admin',
    'tctl-v1/batch',
    'tctl-v1/cluster',
    'tctl-v1/dataconverter',
    'tctl-v1/namespace',
    'tctl-v1/schedule',
    'tctl-v1/taskqueue',
    'tctl-v1/workflow',
  ],
};

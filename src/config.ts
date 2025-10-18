import dotenv from 'dotenv';

dotenv.config();

export const config = {
  slack: {
    botToken: process.env.SLACK_BOT_TOKEN!,
    appToken: process.env.SLACK_APP_TOKEN!,
    signingSecret: process.env.SLACK_SIGNING_SECRET!,
  },
  anthropic: {
    apiKey: process.env.ANTHROPIC_API_KEY!,
  },
  claude: {
    useBedrock: process.env.CLAUDE_CODE_USE_BEDROCK === '1',
    useVertex: process.env.CLAUDE_CODE_USE_VERTEX === '1',
    model: process.env.CLAUDE_MODEL || 'claude-haiku-4-5-20251001',
  },
  baseDirectory: process.env.BASE_DIRECTORY || '',
  defaultWorkspace: process.env.DEFAULT_WORKSPACE || '',
  debug: process.env.DEBUG === 'true' || process.env.NODE_ENV === 'development',
};

export function validateConfig() {
  const required = [
    'SLACK_BOT_TOKEN',
    'SLACK_APP_TOKEN',
    'SLACK_SIGNING_SECRET',
  ];

  const missing = required.filter((key) => !process.env[key]);

  if (missing.length > 0) {
    throw new Error(`Missing required environment variables: ${missing.join(', ')}`);
  }

  // Validate Claude API configuration
  const hasAnthropicKey = !!process.env.ANTHROPIC_API_KEY;
  const useBedrock = process.env.CLAUDE_CODE_USE_BEDROCK === '1';
  const useVertex = process.env.CLAUDE_CODE_USE_VERTEX === '1';

  if (!hasAnthropicKey && !useBedrock && !useVertex) {
    throw new Error(
      'Missing Claude API configuration. Please set one of:\n' +
      '  - ANTHROPIC_API_KEY (for Anthropic API)\n' +
      '  - CLAUDE_CODE_USE_BEDROCK=1 (for AWS Bedrock)\n' +
      '  - CLAUDE_CODE_USE_VERTEX=1 (for Google Vertex AI)'
    );
  }
}
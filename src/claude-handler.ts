import { query, type SDKMessage } from '@anthropic-ai/claude-agent-sdk';
import { ConversationSession } from './types';
import { Logger } from './logger';
import { McpManager, McpServerConfig } from './mcp-manager';
import { config } from './config';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

export class ClaudeHandler {
  private sessions: Map<string, ConversationSession> = new Map();
  private logger = new Logger('ClaudeHandler');
  private mcpManager: McpManager;

  constructor(mcpManager: McpManager) {
    this.mcpManager = mcpManager;
  }

  getSessionKey(userId: string, channelId: string, threadTs?: string): string {
    return `${userId}-${channelId}-${threadTs || 'direct'}`;
  }

  getSession(userId: string, channelId: string, threadTs?: string): ConversationSession | undefined {
    return this.sessions.get(this.getSessionKey(userId, channelId, threadTs));
  }

  createSession(userId: string, channelId: string, threadTs?: string): ConversationSession {
    const session: ConversationSession = {
      userId,
      channelId,
      threadTs,
      isActive: true,
      lastActivity: new Date(),
    };
    this.sessions.set(this.getSessionKey(userId, channelId, threadTs), session);
    return session;
  }

  async *streamQuery(
    prompt: string,
    session?: ConversationSession,
    abortController?: AbortController,
    workingDirectory?: string,
    slackContext?: { channel: string; threadTs?: string; user: string },
    canUseTool?: (toolName: string, input: any) => Promise<{ behavior: 'allow' | 'deny' | 'ask'; message?: string }>
  ): AsyncGenerator<SDKMessage, void, unknown> {
    const options: any = {
      outputFormat: 'stream-json',
      permissionMode: slackContext ? 'default' : 'bypassPermissions',
      // Enable settings sources for CLAUDE.md and other project settings
      // Let project settings control the system prompt instead of hardcoding
      settingSources: ['project', 'local'],
      // Abort controller is now part of options
      abortController: abortController || new AbortController(),
      // Set the model to use
      model: config.claude.model,
    };

    // Add canUseTool callback if provided
    if (canUseTool) {
      options.canUseTool = canUseTool;
      this.logger.debug('Added canUseTool callback for permission handling', slackContext);
    }

    if (workingDirectory) {
      options.cwd = workingDirectory;
    }

    // Add MCP server configuration if available
    const mcpServers = this.mcpManager.getServerConfiguration();

    if (mcpServers && Object.keys(mcpServers).length > 0) {
      options.mcpServers = mcpServers;

      // Allow all MCP tools by default
      const defaultMcpTools = this.mcpManager.getDefaultAllowedTools();
      if (defaultMcpTools.length > 0) {
        options.allowedTools = defaultMcpTools;
      }

      this.logger.debug('Added MCP configuration to options', {
        serverCount: Object.keys(options.mcpServers).length,
        servers: Object.keys(options.mcpServers),
        allowedTools: defaultMcpTools,
      });
    }

    if (session?.sessionId) {
      options.resume = session.sessionId;
      this.logger.debug('Resuming session', { sessionId: session.sessionId });
    } else if (session?.parentSessionId) {
      // Fork from parent session - allows exploring alternatives without modifying original
      options.resume = session.parentSessionId;
      options.forkSession = true;
      this.logger.info('Forking session from parent', {
        parentSessionId: session.parentSessionId,
        threadTs: session.threadTs,
      });
    } else {
      this.logger.debug('Starting new Claude conversation');
    }

    this.logger.debug('Claude query options', options);

    try {
      for await (const message of query({
        prompt,
        options,
      })) {
        if (message.type === 'system' && message.subtype === 'init') {
          if (session) {
            session.sessionId = message.session_id;
            this.logger.info('Session initialized', {
              sessionId: message.session_id,
              model: (message as any).model,
              tools: (message as any).tools?.length || 0,
            });
          }
        }
        yield message;
      }
    } catch (error: any) {
      this.logger.error('Error in Claude query', error);

      // Enhance error message if it's a process exit error
      if (error.message?.includes('Claude Agent process exited') || error.message?.includes('Claude Code process exited')) {
        const enhancedError = new Error(
          `Claude Agent process failed to start. This could be due to:\n` +
          `1. Invalid or inaccessible working directory: ${workingDirectory || 'none'}\n` +
          `2. Missing ANTHROPIC_API_KEY environment variable\n` +
          `3. Network connectivity issues\n` +
          `4. Invalid MCP server configuration\n\n` +
          `Original error: ${error.message}\n\n` +
          `Tip: Set DEBUG=true in your environment to see detailed error logs.`
        );
        enhancedError.stack = error.stack;
        throw enhancedError;
      }

      throw error;
    }
  }

  cleanupInactiveSessions(maxAge: number = 30 * 60 * 1000) {
    const now = Date.now();
    let cleaned = 0;
    for (const [key, session] of this.sessions.entries()) {
      if (now - session.lastActivity.getTime() > maxAge) {
        this.sessions.delete(key);
        cleaned++;
      }
    }
    if (cleaned > 0) {
      this.logger.info(`Cleaned up ${cleaned} inactive sessions`);
    }
  }
}
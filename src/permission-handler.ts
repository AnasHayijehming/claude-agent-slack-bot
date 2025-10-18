import type { App as AppType } from '@slack/bolt';
import { Logger } from './logger';

interface PermissionResponse {
  behavior: 'allow' | 'deny';
  message?: string;
}

interface SlackContext {
  channel: string;
  threadTs?: string;
  user: string;
}

/**
 * Permission handler for Claude Agent SDK
 * Uses Slack interactive buttons for user approval
 */
export class PermissionHandler {
  private logger = new Logger('PermissionHandler');
  private pendingApprovals = new Map<string, {
    resolve: (approved: boolean) => void;
    reject: (error: Error) => void;
  }>();

  constructor(private app: AppType) {}

  /**
   * Prompt user for permission via Slack buttons
   */
  async promptUser(
    toolName: string,
    input: any,
    slackContext: SlackContext
  ): Promise<PermissionResponse> {
    const { channel, threadTs, user } = slackContext;

    // Generate unique approval ID
    const approvalId = `approval_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

    // Create approval message with buttons
    const blocks = [
      {
        type: "section",
        text: {
          type: "mrkdwn",
          text: `🔐 *Permission Request*\n\nClaude wants to use: \`${toolName}\`\n\n*Parameters:*\n\`\`\`json\n${JSON.stringify(input, null, 2).substring(0, 500)}\n\`\`\``
        }
      },
      {
        type: "actions",
        elements: [
          {
            type: "button",
            text: {
              type: "plain_text",
              text: "✅ Approve"
            },
            style: "primary",
            action_id: "approve_tool",
            value: approvalId
          },
          {
            type: "button",
            text: {
              type: "plain_text",
              text: "❌ Deny"
            },
            style: "danger",
            action_id: "deny_tool",
            value: approvalId
          }
        ]
      },
      {
        type: "context",
        elements: [
          {
            type: "mrkdwn",
            text: `Requested by: <@${user}> | Tool: ${toolName}`
          }
        ]
      }
    ];

    try {
      // Send approval request to Slack
      const result = await this.app.client.chat.postMessage({
        channel: channel,
        thread_ts: threadTs,
        blocks,
        text: `Permission request for ${toolName}` // Fallback text
      });

      this.logger.debug('Sent permission request', { approvalId, toolName, channel });

      // Wait for user response
      const approved = await this.waitForApproval(approvalId);

      // Update the message to show the result
      if (result.ts) {
        await this.app.client.chat.update({
          channel: result.channel!,
          ts: result.ts,
          blocks: [
            {
              type: "section",
              text: {
                type: "mrkdwn",
                text: `🔐 *Permission Request* - ${approved ? '✅ Approved' : '❌ Denied'}\n\nTool: \`${toolName}\`\n\n*Parameters:*\n\`\`\`json\n${JSON.stringify(input, null, 2).substring(0, 500)}\n\`\`\``
              }
            },
            {
              type: "context",
              elements: [
                {
                  type: "mrkdwn",
                  text: `${approved ? 'Approved' : 'Denied'} by user | Tool: ${toolName}`
                }
              ]
            }
          ],
          text: `Permission ${approved ? 'approved' : 'denied'} for ${toolName}`
        });
      }

      return {
        behavior: approved ? 'allow' : 'deny',
        message: approved ? 'Approved by user' : 'Denied by user'
      };
    } catch (error) {
      this.logger.error('Error prompting for permission', error);

      // Default to deny on error
      return {
        behavior: 'deny',
        message: 'Error occurred while requesting permission'
      };
    }
  }

  /**
   * Wait for user approval via button click
   */
  private async waitForApproval(approvalId: string): Promise<boolean> {
    return new Promise((resolve, reject) => {
      // Store the promise resolvers
      this.pendingApprovals.set(approvalId, { resolve, reject });

      // Set timeout (5 minutes)
      setTimeout(() => {
        if (this.pendingApprovals.has(approvalId)) {
          this.pendingApprovals.delete(approvalId);
          this.logger.warn('Permission request timed out', { approvalId });
          resolve(false); // Deny on timeout
        }
      }, 5 * 60 * 1000);
    });
  }

  /**
   * Called by Slack handler when user clicks approve/deny button
   */
  resolveApproval(approvalId: string, approved: boolean): void {
    const pending = this.pendingApprovals.get(approvalId);
    if (pending) {
      this.pendingApprovals.delete(approvalId);
      pending.resolve(approved);
      this.logger.debug('Resolved approval', { approvalId, approved });
    } else {
      this.logger.warn('No pending approval found', { approvalId });
    }
  }

  /**
   * Create canUseTool callback for Claude Agent SDK
   */
  createCanUseToolCallback(slackContext: SlackContext) {
    return async (toolName: string, input: any): Promise<{ behavior: 'allow' | 'deny' | 'ask'; message?: string }> => {
      // Auto-allow read-only operations
      const readOnlyTools = ['Read', 'Grep', 'Glob', 'WebFetch', 'WebSearch'];
      if (readOnlyTools.includes(toolName)) {
        return { behavior: 'allow' };
      }

      // Auto-deny dangerous bash commands
      if (toolName === 'Bash') {
        const dangerousPatterns = [
          'rm -rf /',
          'dd if=',
          'mkfs',
          '> /dev/',
          'format ',
          ':(){:|:&};:', // Fork bomb
        ];

        const command = input.command || '';
        if (dangerousPatterns.some(pattern => command.includes(pattern))) {
          this.logger.warn('Blocked dangerous command', { command });
          return {
            behavior: 'deny',
            message: 'Dangerous command blocked for safety'
          };
        }
      }

      // Ask for confirmation on write operations
      const writeTools = ['Write', 'Edit', 'MultiEdit', 'Bash', 'NotebookEdit'];
      if (writeTools.includes(toolName)) {
        const response = await this.promptUser(toolName, input, slackContext);
        return response;
      }

      // Allow MCP tools by default
      if (toolName.startsWith('mcp__')) {
        return { behavior: 'allow' };
      }

      // Default: allow
      return { behavior: 'allow' };
    };
  }
}

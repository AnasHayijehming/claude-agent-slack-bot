import pkg from '@slack/bolt';
const { App } = pkg;
import type { App as AppType } from '@slack/bolt';
import { ClaudeHandler } from './claude-handler';
import { SDKMessage } from '@anthropic-ai/claude-agent-sdk';
import { Logger } from './logger';
import { WorkingDirectoryManager } from './working-directory-manager';
import { FileHandler, ProcessedFile } from './file-handler';
import { McpManager } from './mcp-manager';
import { PermissionHandler } from './permission-handler';
import { ThaiContextAnalyzer } from './thai-context';
import { config } from './config';
import * as fs from 'fs';

interface MessageEvent {
  user: string;
  channel: string;
  thread_ts?: string;
  ts: string;
  text?: string;
  files?: Array<{
    id: string;
    name: string;
    mimetype: string;
    filetype: string;
    url_private: string;
    url_private_download: string;
    size: number;
  }>;
}

export class SlackHandler {
  private app: AppType;
  private claudeHandler: ClaudeHandler;
  private activeControllers: Map<string, AbortController> = new Map();
  private logger = new Logger('SlackHandler');
  private workingDirManager: WorkingDirectoryManager;
  private fileHandler: FileHandler;
  private mcpManager: McpManager;
  private permissionHandler: PermissionHandler;
  private originalMessages: Map<string, { channel: string; ts: string }> = new Map(); // sessionKey -> original message info
  private currentReactions: Map<string, string> = new Map(); // sessionKey -> current emoji
  private botUserId: string | null = null;

  constructor(app: AppType, claudeHandler: ClaudeHandler, mcpManager: McpManager) {
    this.app = app;
    this.claudeHandler = claudeHandler;
    this.mcpManager = mcpManager;
    this.workingDirManager = new WorkingDirectoryManager();
    this.fileHandler = new FileHandler();
    this.permissionHandler = new PermissionHandler(app);
  }

  async handleMessage(event: MessageEvent, say: any, isMention: boolean = false) {
    const { user, channel, thread_ts, ts, text, files } = event;

    // Check if text exists for further processing
    const messageText = text?.trim() || '';

    // Get session info early (used throughout)
    const sessionKey = this.claudeHandler.getSessionKey(user, channel, thread_ts || ts);
    let session = this.claudeHandler.getSession(user, channel, thread_ts || ts);

    // Check for stop command first
    if (messageText && ThaiContextAnalyzer.isStopCommand(messageText)) {
      if (session) {
        session.silentMode = true;
        this.logger.info('Silent mode activated', { sessionKey, by: user });
      }

      await say({
        text: '🤫 รับทราบครับ จะไม่ตอบในชุดข้อความนี้ (ถ้าต้องการให้ตอบอีก ให้ mention ฉันใหม่)',
        thread_ts: thread_ts || ts,
      });
      return;
    }

    // Check if session is in silent mode
    if (session?.silentMode && !isMention) {
      this.logger.debug('Ignoring message - session in silent mode', { sessionKey });
      return;
    }

    // If mentioned, clear silent mode
    if (isMention && session?.silentMode) {
      session.silentMode = false;
      this.logger.info('Silent mode deactivated by mention', { sessionKey });
    }

    // Check for simple messages that deserve quick response
    if (messageText && ThaiContextAnalyzer.isSimpleMessage(messageText)) {
      const quickResponse = ThaiContextAnalyzer.getQuickResponse(messageText);
      if (quickResponse) {
        await say({
          text: quickResponse,
          thread_ts: thread_ts || ts,
        });
        return;
      }
    }

    // Ignore acknowledgments and casual conversation (unless explicitly mentioned)
    if (!isMention && messageText) {
      if (ThaiContextAnalyzer.isAcknowledgment(messageText) ||
          ThaiContextAnalyzer.isCasualConversation(messageText)) {
        this.logger.debug('Ignoring casual/acknowledgment message', {
          text: messageText.substring(0, 50)
        });
        return;
      }
    }

    // Process any attached files
    let processedFiles: ProcessedFile[] = [];
    if (files && files.length > 0) {
      this.logger.info('Processing uploaded files', { count: files.length });
      processedFiles = await this.fileHandler.downloadAndProcessFiles(files);

      if (processedFiles.length > 0) {
        await say({
          text: `📎 Processing ${processedFiles.length} file(s): ${processedFiles.map(f => f.name).join(', ')}`,
          thread_ts: thread_ts || ts,
        });
      }
    }

    // If no text and no files, nothing to process
    if (!messageText && processedFiles.length === 0) return;

    this.logger.debug('Received message from Slack', {
      user,
      channel,
      thread_ts,
      ts,
      text: text ? text.substring(0, 100) + (text.length > 100 ? '...' : '') : '[no text]',
      fileCount: processedFiles.length,
    });

    // Check if this is a working directory command (only if there's text)
    const setDirPath = text ? this.workingDirManager.parseSetCommand(text) : null;
    if (setDirPath) {
      const isDM = channel.startsWith('D');
      const result = this.workingDirManager.setWorkingDirectory(
        channel,
        setDirPath,
        thread_ts,
        isDM ? user : undefined
      );

      if (result.success) {
        const context = thread_ts ? 'this thread' : (isDM ? 'this conversation' : 'this channel');
        await say({
          text: `✅ Working directory set for ${context}: \`${result.resolvedPath}\``,
          thread_ts: thread_ts || ts,
        });
      } else {
        await say({
          text: `❌ ${result.error}`,
          thread_ts: thread_ts || ts,
        });
      }
      return;
    }

    // Check if this is a get directory command (only if there's text)
    if (text && this.workingDirManager.isGetCommand(text)) {
      const isDM = channel.startsWith('D');
      const directory = this.workingDirManager.getWorkingDirectory(
        channel,
        thread_ts,
        isDM ? user : undefined
      );
      const context = thread_ts ? 'this thread' : (isDM ? 'this conversation' : 'this channel');

      await say({
        text: this.workingDirManager.formatDirectoryMessage(directory, context),
        thread_ts: thread_ts || ts,
      });
      return;
    }

    // Check if this is a test directory command (only if there's text)
    if (text && this.workingDirManager.isTestCommand(text)) {
      const isDM = channel.startsWith('D');
      const directory = this.workingDirManager.getWorkingDirectory(
        channel,
        thread_ts,
        isDM ? user : undefined
      );

      if (!directory) {
        await say({
          text: '⚠️ No working directory is configured to test. Please set one first using `cwd /path/to/directory`.',
          thread_ts: thread_ts || ts,
        });
        return;
      }

      const testResult = this.workingDirManager.testWorkingDirectory(directory);
      let responseMessage = testResult.message;

      if (testResult.details) {
        responseMessage += '\n\n```json\n' + JSON.stringify(testResult.details, null, 2) + '\n```';
      }

      await say({
        text: responseMessage,
        thread_ts: thread_ts || ts,
      });
      return;
    }

    // Check if this is an MCP info command (only if there's text)
    if (text && this.isMcpInfoCommand(text)) {
      await say({
        text: this.mcpManager.formatMcpInfo(),
        thread_ts: thread_ts || ts,
      });
      return;
    }

    // Check if this is an MCP reload command (only if there's text)
    if (text && this.isMcpReloadCommand(text)) {
      const reloaded = this.mcpManager.reloadConfiguration();
      if (reloaded) {
        await say({
          text: `✅ MCP configuration reloaded successfully.\n\n${this.mcpManager.formatMcpInfo()}`,
          thread_ts: thread_ts || ts,
        });
      } else {
        await say({
          text: `❌ Failed to reload MCP configuration. Check the mcp-servers.json file.`,
          thread_ts: thread_ts || ts,
        });
      }
      return;
    }

    // Check if we have a working directory set
    const isDM = channel.startsWith('D');
    const workingDirectory = this.workingDirManager.getWorkingDirectory(
      channel,
      thread_ts,
      isDM ? user : undefined
    );

    // Working directory is required only if no default workspace is configured
    if (!workingDirectory) {
      // Only show error if there's no default workspace configured
      if (!config.defaultWorkspace) {
        let errorMessage = `⚠️ No working directory set. `;

        if (!isDM && !this.workingDirManager.hasChannelWorkingDirectory(channel)) {
          // No channel default set
          errorMessage += `Please set a default working directory for this channel first using:\n`;
          if (config.baseDirectory) {
            errorMessage += `\`cwd project-name\` or \`cwd /absolute/path\`\n\n`;
            errorMessage += `Base directory: \`${config.baseDirectory}\``;
          } else {
            errorMessage += `\`cwd /path/to/directory\``;
          }
        } else if (thread_ts) {
          // In thread but no thread-specific directory
          errorMessage += `You can set a thread-specific working directory using:\n`;
          if (config.baseDirectory) {
            errorMessage += `\`@claudebot cwd project-name\` or \`@claudebot cwd /absolute/path\``;
          } else {
            errorMessage += `\`@claudebot cwd /path/to/directory\``;
          }
        } else {
          errorMessage += `Please set one first using:\n\`cwd /path/to/directory\``;
        }

        await say({
          text: errorMessage,
          thread_ts: thread_ts || ts,
        });
        return;
      }
    }

    // Store the original message info for status reactions
    const originalMessageTs = thread_ts || ts;
    this.originalMessages.set(sessionKey, { channel, ts: originalMessageTs });

    // Cancel any existing request for this conversation
    const existingController = this.activeControllers.get(sessionKey);
    if (existingController) {
      this.logger.debug('Cancelling existing request for session', { sessionKey });
      existingController.abort();
    }

    const abortController = new AbortController();
    this.activeControllers.set(sessionKey, abortController);

    // Determine if this is a thread-based fork scenario
    const shouldFork = thread_ts && !isDM;
    const channelSessionKey = shouldFork ? this.claudeHandler.getSessionKey(user, channel) : null;
    const channelSession = channelSessionKey ? this.claudeHandler.getSession(user, channel) : null;

    // Get or create session
    if (!session) {
      this.logger.debug('Creating new session', { sessionKey, shouldFork, hasChannelSession: !!channelSession });
      session = this.claudeHandler.createSession(user, channel, thread_ts || ts);

      // If we should fork and there's a channel session, mark this as a fork
      if (shouldFork && channelSession?.sessionId) {
        session.parentSessionId = channelSession.sessionId;
        this.logger.info('Creating forked session from channel conversation', {
          threadSession: session.sessionId,
          parentSession: channelSession.sessionId,
        });
      }
    } else {
      this.logger.debug('Using existing session', { sessionKey, sessionId: session.sessionId });
    }

    let currentMessages: string[] = [];
    let statusMessageTs: string | undefined;

    try {
      // Prepare the prompt with file attachments
      const finalPrompt = processedFiles.length > 0 
        ? await this.fileHandler.formatFilePrompt(processedFiles, text || '')
        : text || '';

      // Verify working directory exists and is accessible before calling Claude Agent
      try {
        if (workingDirectory) {
          const stats = fs.statSync(workingDirectory);
          if (!stats.isDirectory()) {
            throw new Error(`Path is not a directory: ${workingDirectory}`);
          }
        }
      } catch (error: any) {
        this.logger.error('Working directory validation failed', {
          workingDirectory,
          error: error.message
        });
        throw new Error(`Working directory is not accessible: ${workingDirectory}. ${error.message}`);
      }

      this.logger.info('Sending query to Claude Agent SDK', {
        prompt: finalPrompt.substring(0, 200) + (finalPrompt.length > 200 ? '...' : ''),
        sessionId: session.sessionId,
        workingDirectory,
        fileCount: processedFiles.length,
      });

      // Send initial status message
      const statusResult = await say({
        text: '🤔 *Thinking...*',
        thread_ts: thread_ts || ts,
      });
      statusMessageTs = statusResult.ts;

      // Add thinking reaction to original message (but don't spam if already set)
      await this.updateMessageReaction(sessionKey, 'thinking_face');

      // Create Slack context for permission prompts
      const slackContext = {
        channel,
        threadTs: thread_ts,
        user
      };

      // Create canUseTool callback for permission handling
      const canUseTool = this.permissionHandler.createCanUseToolCallback(slackContext);

      for await (const message of this.claudeHandler.streamQuery(finalPrompt, session, abortController, workingDirectory, slackContext, canUseTool)) {
        if (abortController.signal.aborted) break;

        this.logger.debug('Received message from Claude SDK', {
          type: message.type,
          subtype: (message as any).subtype,
        });

        // Handle different message types according to SDK documentation
        if (message.type === 'system') {
          await this.handleSystemMessage(message, say, channel, thread_ts || ts, statusMessageTs);
        } else if (message.type === 'assistant') {
          await this.handleAssistantMessage(message, say, channel, thread_ts || ts, sessionKey, statusMessageTs, currentMessages);
        } else if (message.type === 'result') {
          await this.handleResultMessage(message, say, channel, thread_ts || ts, currentMessages);
        } else if (message.type === 'stream_event') {
          // Handle stream events (may include tool_call, tool_result, error as subtypes)
          await this.handleStreamEvent(message, say, channel, thread_ts || ts);
        } else {
          this.logger.debug('Unknown message type', { type: message.type, message });
        }
      }

      // Update status to completed
      if (statusMessageTs) {
        await this.app.client.chat.update({
          channel,
          ts: statusMessageTs,
          text: '✅ *Task completed*',
        });
      }

      // Update reaction to show completion
      await this.updateMessageReaction(sessionKey, 'white_check_mark');

      this.logger.info('Completed processing message', {
        sessionKey,
        messageCount: currentMessages.length,
      });

      // Clean up temporary files
      if (processedFiles.length > 0) {
        await this.fileHandler.cleanupTempFiles(processedFiles);
      }
    } catch (error: any) {
      if (error.name !== 'AbortError') {
        this.logger.error('Error handling message', error);
        
        // Update status to error
        if (statusMessageTs) {
          await this.app.client.chat.update({
            channel,
            ts: statusMessageTs,
            text: '❌ *Error occurred*',
          });
        }

        // Update reaction to show error
        await this.updateMessageReaction(sessionKey, 'x');
        
        await say({
          text: `Error: ${error.message || 'Something went wrong'}`,
          thread_ts: thread_ts || ts,
        });
      } else {
        this.logger.debug('Request was aborted', { sessionKey });
        
        // Update status to cancelled
        if (statusMessageTs) {
          await this.app.client.chat.update({
            channel,
            ts: statusMessageTs,
            text: '⏹️ *Cancelled*',
          });
        }

        // Update reaction to show cancellation
        await this.updateMessageReaction(sessionKey, 'stop_button');
      }

      // Clean up temporary files in case of error too
      if (processedFiles.length > 0) {
        await this.fileHandler.cleanupTempFiles(processedFiles);
      }
    } finally {
      this.activeControllers.delete(sessionKey);

      // Clean up session tracking after some time
      if (session?.sessionId) {
        setTimeout(() => {
          this.originalMessages.delete(sessionKey);
          this.currentReactions.delete(sessionKey);
        }, 5 * 60 * 1000); // 5 minutes
      }
    }
  }

  /**
   * Handle system messages (init, completion, subagent lifecycle)
   */
  private async handleSystemMessage(message: any, say: any, channel: string, threadTs: string, statusMessageTs?: string): Promise<void> {
    const subtype = message.subtype;

    if (subtype === 'init') {
      this.logger.info('Session initialized', {
        sessionId: message.session_id,
        model: message.model,
        tools: message.tools?.length || 0,
      });
    } else if (subtype === 'subagent_start') {
      // Notify when a subagent starts
      await say({
        text: `🤖 *Starting specialized agent:* ${message.agent_name}`,
        thread_ts: threadTs,
      });
      this.logger.info('Subagent started', { agentName: message.agent_name });
    } else if (subtype === 'subagent_end') {
      // Notify when a subagent completes
      await say({
        text: `✅ *Completed agent:* ${message.agent_name}`,
        thread_ts: threadTs,
      });
      this.logger.info('Subagent completed', { agentName: message.agent_name });
    } else if (subtype === 'completion') {
      this.logger.info('Task completion event received');
    }
  }

  /**
   * Handle assistant messages (text and tool use)
   */
  private async handleAssistantMessage(
    message: any,
    say: any,
    channel: string,
    threadTs: string,
    sessionKey: string,
    statusMessageTs: string | undefined,
    currentMessages: string[]
  ): Promise<void> {
    // Check if this is a tool use message
    const hasToolUse = message.message.content?.some((part: any) => part.type === 'tool_use');

    if (hasToolUse) {
      // Update status to show working
      if (statusMessageTs) {
        await this.app.client.chat.update({
          channel,
          ts: statusMessageTs,
          text: '⚙️ *Working...*',
        });
      }

      // Update reaction to show working
      await this.updateMessageReaction(sessionKey, 'gear');

      // Format and send tool use messages
      const toolContent = this.formatToolUse(message.message.content);
      if (toolContent) {
        await say({
          text: toolContent,
          thread_ts: threadTs,
        });
      }
    } else {
      // Handle regular text content
      const content = this.extractTextContent(message);
      if (content) {
        currentMessages.push(content);

        // Send each new piece of content as a separate message
        const formatted = this.formatMessage(content, false);
        await say({
          text: formatted,
          thread_ts: threadTs,
        });
      }
    }
  }

  /**
   * Handle result messages (success/failure)
   */
  private async handleResultMessage(message: any, say: any, channel: string, threadTs: string, currentMessages: string[]): Promise<void> {
    this.logger.info('Received result from Claude SDK', {
      subtype: message.subtype,
      hasResult: message.subtype === 'success' && !!message.result,
      totalCost: message.total_cost_usd,
      duration: message.duration_ms,
    });

    if (message.subtype === 'success' && message.result) {
      const finalResult = message.result;
      if (finalResult && !currentMessages.includes(finalResult)) {
        const formatted = this.formatMessage(finalResult, true);
        await say({
          text: formatted,
          thread_ts: threadTs,
        });
      }
    } else if (message.subtype === 'error') {
      // Handle error results
      await say({
        text: `❌ *Error:* ${message.error || 'Unknown error occurred'}`,
        thread_ts: threadTs,
      });
    }
  }

  /**
   * Handle stream events (tool execution, errors, etc.)
   */
  private async handleStreamEvent(message: any, say: any, channel: string, threadTs: string): Promise<void> {
    const eventType = message.event_type || message.subtype;

    this.logger.debug('Stream event received', { eventType, message });

    // Handle specific stream event types if needed
    if (eventType === 'tool_execution') {
      // Could show tool execution progress here
    } else if (eventType === 'error') {
      await say({
        text: `⚠️ *Warning:* ${message.message || 'An issue occurred'}`,
        thread_ts: threadTs,
      });
    }
  }

  private extractTextContent(message: SDKMessage): string | null {
    if (message.type === 'assistant' && message.message.content) {
      const textParts = message.message.content
        .filter((part: any) => part.type === 'text')
        .map((part: any) => part.text);
      return textParts.join('');
    }
    return null;
  }

  private formatToolUse(content: any[]): string {
    const parts: string[] = [];
    
    for (const part of content) {
      if (part.type === 'text') {
        parts.push(part.text);
      } else if (part.type === 'tool_use') {
        const toolName = part.name;
        const input = part.input;
        
        switch (toolName) {
          case 'Edit':
          case 'MultiEdit':
            parts.push(this.formatEditTool(toolName, input));
            break;
          case 'Write':
            parts.push(this.formatWriteTool(input));
            break;
          case 'Read':
            parts.push(this.formatReadTool(input));
            break;
          case 'Bash':
            parts.push(this.formatBashTool(input));
            break;
          case 'TodoWrite':
            // TodoWrite is handled internally by Claude Agent SDK for task planning
            // Don't show it in Slack to avoid duplicate/confusing output
            break;
          default:
            parts.push(this.formatGenericTool(toolName, input));
        }
      }
    }
    
    return parts.join('\n\n');
  }

  private formatEditTool(toolName: string, input: any): string {
    const filePath = input.file_path;
    const edits = toolName === 'MultiEdit' ? input.edits : [{ old_string: input.old_string, new_string: input.new_string }];
    
    let result = `📝 *Editing \`${filePath}\`*\n`;
    
    for (const edit of edits) {
      result += '\n```diff\n';
      result += `- ${this.truncateString(edit.old_string, 200)}\n`;
      result += `+ ${this.truncateString(edit.new_string, 200)}\n`;
      result += '```';
    }
    
    return result;
  }

  private formatWriteTool(input: any): string {
    const filePath = input.file_path;
    const preview = this.truncateString(input.content, 300);
    
    return `📄 *Creating \`${filePath}\`*\n\`\`\`\n${preview}\n\`\`\``;
  }

  private formatReadTool(input: any): string {
    return `👁️ *Reading \`${input.file_path}\`*`;
  }

  private formatBashTool(input: any): string {
    return `🖥️ *Running command:*\n\`\`\`bash\n${input.command}\n\`\`\``;
  }

  private formatGenericTool(toolName: string, input: any): string {
    return `🔧 *Using ${toolName}*`;
  }

  private truncateString(str: string, maxLength: number): string {
    if (!str) return '';
    if (str.length <= maxLength) return str;
    return str.substring(0, maxLength) + '...';
  }


  private async updateMessageReaction(sessionKey: string, emoji: string): Promise<void> {
    const originalMessage = this.originalMessages.get(sessionKey);
    if (!originalMessage) {
      return;
    }

    // Check if we're already showing this emoji
    const currentEmoji = this.currentReactions.get(sessionKey);
    if (currentEmoji === emoji) {
      this.logger.debug('Reaction already set, skipping', { sessionKey, emoji });
      return;
    }

    try {
      // Remove the current reaction if it exists
      if (currentEmoji) {
        try {
          await this.app.client.reactions.remove({
            channel: originalMessage.channel,
            timestamp: originalMessage.ts,
            name: currentEmoji,
          });
          this.logger.debug('Removed previous reaction', { sessionKey, emoji: currentEmoji });
        } catch (error) {
          this.logger.debug('Failed to remove previous reaction (might not exist)', { 
            sessionKey, 
            emoji: currentEmoji,
            error: (error as any).message 
          });
        }
      }

      // Add the new reaction
      await this.app.client.reactions.add({
        channel: originalMessage.channel,
        timestamp: originalMessage.ts,
        name: emoji,
      });

      // Track the current reaction
      this.currentReactions.set(sessionKey, emoji);

      this.logger.debug('Updated message reaction', { 
        sessionKey, 
        emoji, 
        previousEmoji: currentEmoji,
        channel: originalMessage.channel, 
        ts: originalMessage.ts 
      });
    } catch (error) {
      this.logger.warn('Failed to update message reaction', error);
    }
  }


  private isMcpInfoCommand(text: string): boolean {
    return /^(mcp|servers?)(\s+(info|list|status))?(\?)?$/i.test(text.trim());
  }

  private isMcpReloadCommand(text: string): boolean {
    return /^(mcp|servers?)\s+(reload|refresh)$/i.test(text.trim());
  }

  private async getBotUserId(): Promise<string> {
    if (!this.botUserId) {
      try {
        const response = await this.app.client.auth.test();
        this.botUserId = response.user_id as string;
      } catch (error) {
        this.logger.error('Failed to get bot user ID', error);
        this.botUserId = '';
      }
    }
    return this.botUserId;
  }

  private async handleChannelJoin(channelId: string, say: any): Promise<void> {
    try {
      // Get channel info
      const channelInfo = await this.app.client.conversations.info({
        channel: channelId,
      });

      const channelName = (channelInfo.channel as any)?.name || 'this channel';

      let welcomeMessage = `👋 Hi! I'm Claude Code, your AI coding assistant.\n\n`;

      // If there's a default workspace, mention it
      if (config.defaultWorkspace) {
        welcomeMessage += `I'm ready to help! I'm using the default workspace: \`${config.defaultWorkspace}\`\n\n`;
        welcomeMessage += `You can override this for #${channelName} by setting a channel-specific working directory:\n`;
      } else {
        welcomeMessage += `To get started, I need to know the default working directory for #${channelName}.\n\n`;
      }

      if (config.baseDirectory) {
        welcomeMessage += `You can use:\n`;
        welcomeMessage += `• \`cwd project-name\` (relative to base directory: \`${config.baseDirectory}\`)\n`;
        welcomeMessage += `• \`cwd /absolute/path/to/project\` (absolute path)\n\n`;
      } else {
        welcomeMessage += `Please set it using:\n`;
        welcomeMessage += `• \`cwd /path/to/project\` or \`set directory /path/to/project\`\n\n`;
      }

      if (!config.defaultWorkspace) {
        welcomeMessage += `This will be the default working directory for this channel. `;
      }
      welcomeMessage += `You can always override it for specific threads by mentioning me with a different \`cwd\` command.\n\n`;
      welcomeMessage += `Once set, you can ask me to help with code reviews, file analysis, debugging, and more!`;

      await say({
        text: welcomeMessage,
      });

      this.logger.info('Sent welcome message to channel', { channelId, channelName });
    } catch (error) {
      this.logger.error('Failed to handle channel join', error);
    }
  }

  private formatMessage(text: string, isFinal: boolean): string {
    // Convert markdown code blocks to Slack format
    let formatted = text
      .replace(/```(\w+)?\n([\s\S]*?)```/g, (_, lang, code) => {
        return '```' + code + '```';
      })
      .replace(/`([^`]+)`/g, '`$1`')
      .replace(/\*\*([^*]+)\*\*/g, '*$1*')
      .replace(/__([^_]+)__/g, '_$1_');

    return formatted;
  }

  setupEventHandlers() {
    // Handle direct messages (always respond in DMs)
    this.app.message(async ({ message, say }) => {
      if (message.subtype === undefined && 'user' in message) {
        this.logger.info('Handling direct message event');
        await this.handleMessage(message as MessageEvent, say, true); // DMs treated as mentions
      }
    });

    // Handle app mentions (explicit mentions)
    this.app.event('app_mention', async ({ event, say }) => {
      this.logger.info('Handling app mention event');
      const text = event.text.replace(/<@[^>]+>/g, '').trim();
      await this.handleMessage({
        ...event,
        text,
      } as MessageEvent, say, true); // isMention = true
    });

    // Handle file uploads in threads (only if bot is mentioned)
    this.app.event('message', async ({ event, say }) => {
      // Only handle file uploads that are not from bots and have files
      if (event.subtype === 'file_share' && 'user' in event && event.files) {
        const botUserId = await this.getBotUserId();
        const isMentioned = event.text?.includes(`<@${botUserId}>`) || false;

        // Only respond if mentioned or in DM
        const isDM = event.channel_type === 'im';
        if (isMentioned || isDM) {
          this.logger.info('Handling file upload event', { isMentioned, isDM });
          await this.handleMessage(event as MessageEvent, say, isMentioned || isDM);
        } else {
          this.logger.debug('Ignoring file upload - bot not mentioned', {
            channel: event.channel
          });
        }
      }
    });

    // Handle bot being added to channels
    this.app.event('member_joined_channel', async ({ event, say }) => {
      // Check if the bot was added to the channel
      if (event.user === await this.getBotUserId()) {
        this.logger.info('Bot added to channel', { channel: event.channel });
        await this.handleChannelJoin(event.channel, say);
      }
    });

    // Handle permission approval button clicks
    this.app.action('approve_tool', async ({ ack, body, respond }) => {
      await ack();
      const approvalId = (body as any).actions[0].value;
      this.logger.info('Tool approval granted', { approvalId });

      this.permissionHandler.resolveApproval(approvalId, true);

      await respond({
        response_type: 'ephemeral',
        text: '✅ Tool execution approved'
      });
    });

    // Handle permission denial button clicks
    this.app.action('deny_tool', async ({ ack, body, respond }) => {
      await ack();
      const approvalId = (body as any).actions[0].value;
      this.logger.info('Tool approval denied', { approvalId });

      this.permissionHandler.resolveApproval(approvalId, false);

      await respond({
        response_type: 'ephemeral',
        text: '❌ Tool execution denied'
      });
    });

    // Cleanup inactive sessions periodically
    setInterval(() => {
      this.logger.debug('Running session cleanup');
      this.claudeHandler.cleanupInactiveSessions();
    }, 5 * 60 * 1000); // Every 5 minutes
  }
}
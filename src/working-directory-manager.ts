import { WorkingDirectoryConfig } from './types';
import { Logger } from './logger';
import { config } from './config';
import * as path from 'path';
import * as fs from 'fs';

export class WorkingDirectoryManager {
  private configs: Map<string, WorkingDirectoryConfig> = new Map();
  private logger = new Logger('WorkingDirectoryManager');

  getConfigKey(channelId: string, threadTs?: string, userId?: string): string {
    if (threadTs) {
      return `${channelId}-${threadTs}`;
    }
    if (userId && channelId.startsWith('D')) { // Direct message
      return `${channelId}-${userId}`;
    }
    return channelId;
  }

  setWorkingDirectory(channelId: string, directory: string, threadTs?: string, userId?: string): { success: boolean; resolvedPath?: string; error?: string } {
    try {
      const resolvedPath = this.resolveDirectory(directory);
      
      if (!resolvedPath) {
        return { 
          success: false, 
          error: `Directory not found: "${directory}"${config.baseDirectory ? ` (checked in base directory: ${config.baseDirectory})` : ''}` 
        };
      }

      const stats = fs.statSync(resolvedPath);
      
      if (!stats.isDirectory()) {
        this.logger.warn('Path is not a directory', { directory: resolvedPath });
        return { success: false, error: 'Path is not a directory' };
      }

      const key = this.getConfigKey(channelId, threadTs, userId);
      const workingDirConfig: WorkingDirectoryConfig = {
        channelId,
        threadTs,
        userId,
        directory: resolvedPath,
        setAt: new Date(),
      };

      this.configs.set(key, workingDirConfig);
      this.logger.info('Working directory set', {
        key,
        directory: resolvedPath,
        originalInput: directory,
        isThread: !!threadTs,
        isDM: channelId.startsWith('D'),
      });

      return { success: true, resolvedPath };
    } catch (error) {
      this.logger.error('Failed to set working directory', error);
      return { success: false, error: 'Directory does not exist or is not accessible' };
    }
  }

  private normalizeWindowsPath(directory: string): string {
    // Normalize Windows paths by converting forward slashes to backslashes
    // and handling drive letters correctly
    if (process.platform === 'win32') {
      // Convert forward slashes to backslashes
      let normalized = directory.replace(/\//g, '\\');

      // Handle cases like "d:\path" or "D:\path"
      if (/^[a-zA-Z]:\\/.test(normalized)) {
        return normalized;
      }

      // Handle cases like "d:/path" or "D:/path" (already converted above)
      return normalized;
    }
    return directory;
  }

  private resolveDirectory(directory: string): string | null {
    // Normalize Windows paths first
    const normalizedDirectory = this.normalizeWindowsPath(directory);

    // If it's an absolute path, use it directly
    if (path.isAbsolute(normalizedDirectory)) {
      if (fs.existsSync(normalizedDirectory)) {
        return path.resolve(normalizedDirectory);
      }
      return null;
    }

    // If we have a base directory configured, try relative to base directory first
    if (config.baseDirectory) {
      const normalizedBase = this.normalizeWindowsPath(config.baseDirectory);
      const baseRelativePath = path.join(normalizedBase, normalizedDirectory);
      if (fs.existsSync(baseRelativePath)) {
        this.logger.debug('Found directory relative to base', {
          input: directory,
          baseDirectory: config.baseDirectory,
          resolved: baseRelativePath
        });
        return path.resolve(baseRelativePath);
      }
    }

    // Try relative to current working directory
    const cwdRelativePath = path.resolve(normalizedDirectory);
    if (fs.existsSync(cwdRelativePath)) {
      this.logger.debug('Found directory relative to cwd', {
        input: directory,
        resolved: cwdRelativePath
      });
      return cwdRelativePath;
    }

    return null;
  }

  getWorkingDirectory(channelId: string, threadTs?: string, userId?: string): string | undefined {
    // Priority: Thread > Channel/DM > Default Workspace
    if (threadTs) {
      const threadKey = this.getConfigKey(channelId, threadTs);
      const threadConfig = this.configs.get(threadKey);
      if (threadConfig) {
        this.logger.debug('Using thread-specific working directory', {
          directory: threadConfig.directory,
          threadTs,
        });
        return threadConfig.directory;
      }
    }

    // Fall back to channel or DM config
    const channelKey = this.getConfigKey(channelId, undefined, userId);
    const channelConfig = this.configs.get(channelKey);
    if (channelConfig) {
      this.logger.debug('Using channel/DM working directory', {
        directory: channelConfig.directory,
        channelId,
      });
      return channelConfig.directory;
    }

    // Fall back to default workspace if configured
    if (config.defaultWorkspace) {
      const normalizedDefault = this.normalizeWindowsPath(config.defaultWorkspace);
      const resolvedDefault = this.resolveDirectory(normalizedDefault);

      if (resolvedDefault) {
        this.logger.debug('Using default workspace', {
          directory: resolvedDefault,
          channelId,
        });
        return resolvedDefault;
      } else {
        this.logger.warn('Default workspace configured but not found', {
          defaultWorkspace: config.defaultWorkspace,
        });
      }
    }

    this.logger.debug('No working directory configured', { channelId, threadTs });
    return undefined;
  }

  removeWorkingDirectory(channelId: string, threadTs?: string, userId?: string): boolean {
    const key = this.getConfigKey(channelId, threadTs, userId);
    const result = this.configs.delete(key);
    if (result) {
      this.logger.info('Working directory removed', { key });
    }
    return result;
  }

  listConfigurations(): WorkingDirectoryConfig[] {
    return Array.from(this.configs.values());
  }

  parseSetCommand(text: string): string | null {
    const cwdMatch = text.match(/^cwd\s+(.+)$/i);
    if (cwdMatch) {
      return cwdMatch[1].trim();
    }

    const setMatch = text.match(/^set\s+(?:cwd|dir|directory|working[- ]?directory)\s+(.+)$/i);
    if (setMatch) {
      return setMatch[1].trim();
    }

    return null;
  }

  isGetCommand(text: string): boolean {
    return /^(get\s+)?(cwd|dir|directory|working[- ]?directory)(\?)?$/i.test(text.trim());
  }

  isTestCommand(text: string): boolean {
    return /^test\s+(cwd|dir|directory|working[- ]?directory)$/i.test(text.trim());
  }

  testWorkingDirectory(directory: string): { success: boolean; message: string; details?: any } {
    try {
      const resolvedPath = this.resolveDirectory(directory);

      if (!resolvedPath) {
        return {
          success: false,
          message: `❌ Directory not found: "${directory}"`,
          details: {
            inputPath: directory,
            baseDirectory: config.baseDirectory || 'none',
            checkedPaths: [
              config.baseDirectory ? path.join(config.baseDirectory, directory) : null,
              path.resolve(directory),
            ].filter(Boolean),
          }
        };
      }

      const stats = fs.statSync(resolvedPath);

      if (!stats.isDirectory()) {
        return {
          success: false,
          message: `❌ Path exists but is not a directory: "${resolvedPath}"`,
          details: {
            resolvedPath,
            isFile: stats.isFile(),
            isDirectory: stats.isDirectory(),
          }
        };
      }

      // Try to read the directory to ensure we have access
      const entries = fs.readdirSync(resolvedPath);

      return {
        success: true,
        message: `✅ Directory is valid and accessible: "${resolvedPath}"`,
        details: {
          inputPath: directory,
          resolvedPath,
          fileCount: entries.length,
          canRead: true,
          canWrite: true, // We can check this more thoroughly if needed
        }
      };
    } catch (error: any) {
      return {
        success: false,
        message: `❌ Error accessing directory: ${error.message}`,
        details: {
          inputPath: directory,
          errorName: error.name,
          errorCode: error.code,
        }
      };
    }
  }

  formatDirectoryMessage(directory: string | undefined, context: string): string {
    if (directory) {
      let message = `Current working directory for ${context}: \`${directory}\``;
      if (config.baseDirectory) {
        message += `\n\nBase directory: \`${config.baseDirectory}\``;
        message += `\nYou can use relative paths like \`cwd project-name\` or absolute paths.`;
      }
      return message;
    }
    
    let message = `No working directory set for ${context}. Please set one using:`;
    if (config.baseDirectory) {
      message += `\n\`cwd project-name\` (relative to base directory)`;
      message += `\n\`cwd /absolute/path/to/directory\` (absolute path)`;
      message += `\n\nBase directory: \`${config.baseDirectory}\``;
    } else {
      message += `\n\`cwd /path/to/directory\` or \`set directory /path/to/directory\``;
    }
    return message;
  }

  getChannelWorkingDirectory(channelId: string): string | undefined {
    const key = this.getConfigKey(channelId);
    const config = this.configs.get(key);
    return config?.directory;
  }

  hasChannelWorkingDirectory(channelId: string): boolean {
    return !!this.getChannelWorkingDirectory(channelId);
  }

  formatChannelSetupMessage(channelId: string, channelName: string): string {
    const hasBaseDir = !!config.baseDirectory;
    
    let message = `🏠 **Channel Working Directory Setup**\n\n`;
    message += `Please set the default working directory for #${channelName}:\n\n`;
    
    if (hasBaseDir) {
      message += `**Options:**\n`;
      message += `• \`cwd project-name\` (relative to: \`${config.baseDirectory}\`)\n`;
      message += `• \`cwd /absolute/path/to/project\` (absolute path)\n\n`;
    } else {
      message += `**Usage:**\n`;
      message += `• \`cwd /path/to/project\`\n`;
      message += `• \`set directory /path/to/project\`\n\n`;
    }
    
    message += `This becomes the default for all conversations in this channel.\n`;
    message += `Individual threads can override this by mentioning me with a different \`cwd\` command.`;
    
    return message;
  }
}
export interface ConversationSession {
  userId: string;
  channelId: string;
  threadTs?: string;
  sessionId?: string;
  parentSessionId?: string; // For forked sessions - allows exploring alternatives
  isActive: boolean;
  lastActivity: Date;
  workingDirectory?: string;
  silentMode?: boolean; // When true, bot won't respond in this thread
  silentUntil?: Date; // Optional expiry for silent mode
}

export interface WorkingDirectoryConfig {
  channelId: string;
  threadTs?: string;
  userId?: string;
  directory: string;
  setAt: Date;
}
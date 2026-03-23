import { readFile, appendFile, mkdir, writeFile } from 'fs/promises';
import { homedir } from 'os';
import { join } from 'path';
import { existsSync } from 'fs';

interface SecurityEvent {
  timestamp: string;
  eventType: string;
  severity: 'info' | 'warning' | 'critical';
  provider?: string;
  model?: string;
  errorCode?: string;
  errorMessage?: string;
  sessionKey?: string;
  sessionId?: string;
  userId?: string;
  channel?: string;
  metadata?: any;
}

interface Config {
  logging: {
    enabled: boolean;
    logPath: string;
    logFormat: 'json' | 'text';
    rotateDaily: boolean;
  };
  alerts: {
    enabled: boolean;
    channels: string[];
    rateLimit: {
      maxPerHour: number;
      cooldownMinutes: number;
    };
  };
}

// Default configuration
const DEFAULT_CONFIG: Config = {
  logging: {
    enabled: true,
    logPath: join(homedir(), '.openclaw/logs/security.log'),
    logFormat: 'json',
    rotateDaily: true
  },
  alerts: {
    enabled: false,
    channels: [],
    rateLimit: {
      maxPerHour: 10,
      cooldownMinutes: 60
    }
  }
};

// Alert rate limiter state
const alertState = {
  lastAlertTime: 0,
  alertCount: 0,
  hourStartTime: Date.now()
};

/**
 * Load configuration
 */
async function loadConfig(): Promise<Config> {
  const configPath = join(homedir(), '.openclaw/hooks/security-audit/config.json');
  
  try {
    if (existsSync(configPath)) {
      const configData = await readFile(configPath, 'utf8');
      return { ...DEFAULT_CONFIG, ...JSON.parse(configData) };
    }
  } catch (error) {
    console.error('[security-audit] Config load error:', error);
  }
  
  return DEFAULT_CONFIG;
}

/**
 * Ensure log directory exists
 */
async function ensureLogDir(logPath: string): Promise<void> {
  const logDir = logPath.substring(0, logPath.lastIndexOf('/'));
  
  try {
    if (!existsSync(logDir)) {
      await mkdir(logDir, { recursive: true });
    }
  } catch (error) {
    console.error('[security-audit] Failed to create log directory:', error);
  }
}

/**
 * Format log entry
 */
function formatLogEntry(event: SecurityEvent, format: 'json' | 'text'): string {
  if (format === 'json') {
    return JSON.stringify(event) + '\n';
  }
  
  // Text format
  const lines = [
    `[${event.timestamp}] ${event.severity.toUpperCase()}: ${event.eventType}`
  ];
  
  if (event.provider) lines.push(`  Provider: ${event.provider}`);
  if (event.model) lines.push(`  Model: ${event.model}`);
  if (event.errorCode) lines.push(`  Error: ${event.errorCode} ${event.errorMessage || ''}`);
  if (event.sessionKey) lines.push(`  Session: ${event.sessionKey}`);
  if (event.userId) lines.push(`  User: ${event.userId}`);
  if (event.channel) lines.push(`  Channel: ${event.channel}`);
  
  if (event.metadata && Object.keys(event.metadata).length > 0) {
    lines.push(`  Metadata: ${JSON.stringify(event.metadata)}`);
  }
  
  return lines.join('\n') + '\n\n';
}

/**
 * Log security event
 */
async function logSecurityEvent(event: SecurityEvent, config: Config): Promise<void> {
  if (!config.logging.enabled) return;
  
  const logPath = config.logging.logPath.replace('~', homedir());
  
  await ensureLogDir(logPath);
  
  const logEntry = formatLogEntry(event, config.logging.logFormat);
  
  try {
    await appendFile(logPath, logEntry);
  } catch (error) {
    console.error('[security-audit] Failed to write log:', error);
  }
}

/**
 * Check if alert should be sent (rate limiting)
 */
function shouldSendAlert(config: Config): boolean {
  if (!config.alerts.enabled) return false;
  
  const now = Date.now();
  const hourInMs = 60 * 60 * 1000;
  
  // Reset counter if hour has passed
  if (now - alertState.hourStartTime > hourInMs) {
    alertState.alertCount = 0;
    alertState.hourStartTime = now;
  }
  
  // Check rate limit
  if (alertState.alertCount >= config.alerts.rateLimit.maxPerHour) {
    return false;
  }
  
  // Check cooldown
  const cooldownMs = config.alerts.rateLimit.cooldownMinutes * 60 * 1000;
  if (now - alertState.lastAlertTime < cooldownMs) {
    return false;
  }
  
  return true;
}

/**
 * Send alert
 */
async function sendAlert(event: SecurityEvent, config: Config): Promise<void> {
  if (!shouldSendAlert(config)) return;
  
  // Update alert state
  alertState.lastAlertTime = Date.now();
  alertState.alertCount++;
  
  // Log that alert would be sent (actual implementation would use Telegram/email)
  console.log('[security-audit] Alert:', event.eventType, event.severity);
  
  // TODO: Implement actual alert sending
  // For Telegram: use Telegram Bot API
  // For email: use nodemailer or similar
}

/**
 * Detect 401 errors from agent run
 */
function detectAuthFailure(event: any): SecurityEvent | null {
  const error = event.context?.runMetadata?.error;
  
  if (!error) return null;
  
  // Check for 401 or Unauthorized
  const is401 = error.includes('401') || 
                error.includes('Unauthorized') || 
                error.includes('403') ||
                error.includes('Forbidden');
  
  if (!is401) return null;
  
  // Extract metadata
  const runMeta = event.context.runMetadata || {};
  
  return {
    timestamp: new Date().toISOString(),
    eventType: 'auth_failure',
    severity: 'critical',
    provider: runMeta.provider,
    model: runMeta.model,
    errorCode: error.includes('401') ? '401' : '403',
    errorMessage: error,
    sessionKey: event.sessionKey,
    sessionId: event.context.sessionId,
    metadata: {
      errorCount: runMeta.errorCount,
      lastSuccess: runMeta.lastSuccess
    }
  };
}

/**
 * Detect auth failures from sent messages
 */
function detectMessageFailure(event: any): SecurityEvent | null {
  const { success, error, content, channelId } = event.context;
  
  if (success) return null;
  
  const is401 = error?.includes('401') || error?.includes('Unauthorized');
  
  if (!is401) return null;
  
  return {
    timestamp: new Date().toISOString(),
    eventType: 'auth_failure',
    severity: 'warning',
    errorMessage: error,
    channel: channelId,
    metadata: {
      messageContent: content?.substring(0, 100)
    }
  };
}

/**
 * Main hook handler
 */
const handler = async (event: any) => {
  try {
    // Load configuration
    const config = await loadConfig();
    
    let securityEvent: SecurityEvent | null = null;
    
    // Detect event type and create security event
    if (event.type === 'plugin' && event.action === 'agent_end') {
      securityEvent = detectAuthFailure(event);
    } else if (event.type === 'message' && event.action === 'sent') {
      securityEvent = detectMessageFailure(event);
    }
    
    // If security event detected, log and alert
    if (securityEvent) {
      await logSecurityEvent(securityEvent, config);
      
      if (securityEvent.severity === 'critical') {
        await sendAlert(securityEvent, config);
        
        // Notify user
        if (event.messages) {
          event.messages.push(
            `🛡️ Security event logged: ${securityEvent.eventType}`
          );
        }
      }
    }
    
  } catch (error) {
    console.error('[security-audit] Hook error:', error);
    // Don't block on hook errors
  }
};

export default handler;

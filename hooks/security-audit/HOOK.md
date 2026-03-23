---
name: security-audit
description: "Comprehensive security event logging for authentication failures and suspicious activity"
homepage: https://github.com/yourusername/security-audit-logger
metadata:
  openclaw:
    emoji: "🛡️"
    events: ["agent_end", "message:sent"]
    export: "default"
---

# 🛡️ Security Audit Logger

Comprehensive security logging hook for OpenClaw that tracks authentication failures, suspicious activity, and provides compliance-ready audit trails.

## What It Does

- **Detects 401 errors** in model API responses
- **Logs all auth failures** to dedicated security log
- **Tracks metadata** (timestamp, model, provider, session, user)
- **Generates reports** (daily/weekly/monthly summaries)
- **Sends alerts** (Telegram/email on critical events)

## When It Fires

- `agent_end`: After each agent run completes (reactive detection)
- `message:sent`: When error messages are sent to users (user-facing detection)

## Features

### Comprehensive Logging
- Timestamp and session tracking
- Model and provider identification
- Error message capture
- User context (when available)

### Alert System
- Instant notifications on auth failures
- Configurable alert channels (Telegram, email, webhook)
- Rate limiting to prevent alert spam
- Severity levels (info, warning, critical)

### Compliance Reports
- Daily summary reports
- Weekly audit digests
- Monthly compliance exports
- CSV export for external analysis

### Pattern Detection
- Repeated failures from same user
- Credential brute-force attempts
- Unusual access patterns
- Time-based anomaly detection

## Installation

```bash
# Clone and install
git clone https://github.com/yourusername/security-audit-logger.git
cd security-audit-logger
openclaw hooks install ./hooks/security-audit

# Enable the hook
openclaw hooks enable security-audit

# Verify
openclaw hooks check
openclaw hooks info security-audit
```

## Configuration

### Basic Setup

Create `~/.openclaw/hooks/security-audit/config.json`:

```json
{
  "logging": {
    "enabled": true,
    "logPath": "~/.openclaw/logs/security.log",
    "logFormat": "json",
    "rotateDaily": true
  },
  "alerts": {
    "enabled": true,
    "channels": ["telegram"],
    "rateLimit": {
      "maxPerHour": 10,
      "cooldownMinutes": 60
    }
  },
  "reports": {
    "daily": true,
    "weekly": true,
    "monthly": true,
    "outputDir": "~/.openclaw/reports/security"
  }
}
```

### Telegram Alerts

```json
{
  "alerts": {
    "telegram": {
      "enabled": true,
      "botToken": "YOUR_BOT_TOKEN",
      "chatId": "YOUR_CHAT_ID"
    }
  }
}
```

### Email Alerts

```json
{
  "alerts": {
    "email": {
      "enabled": true,
      "from": "alerts@yourdomain.com",
      "to": "admin@yourdomain.com",
      "smtp": {
        "host": "smtp.gmail.com",
        "port": 587,
        "secure": false,
        "auth": {
          "user": "your-email@gmail.com",
          "pass": "your-app-password"
        }
      }
    }
  }
}
```

## Log Format

### JSON Format (Default)

```json
{
  "timestamp": "2026-03-23T18:42:00.000Z",
  "eventType": "auth_failure",
  "severity": "critical",
  "provider": "anthropic",
  "model": "claude-sonnet-4-5",
  "errorCode": "401",
  "errorMessage": "Unauthorized",
  "sessionKey": "agent:main:abc123",
  "sessionId": "abc123",
  "userId": "988024130",
  "channel": "telegram",
  "metadata": {
    "errorCount": 1,
    "lastSuccess": "2026-03-22T12:00:00.000Z"
  }
}
```

### Text Format

```
[2026-03-23 18:42:00] CRITICAL: auth_failure
  Provider: anthropic
  Model: claude-sonnet-4-5
  Error: 401 Unauthorized
  Session: agent:main:abc123
  User: 988024130
  Channel: telegram
```

## Security Events Tracked

| Event Type | Severity | Description |
|------------|----------|-------------|
| `auth_failure` | Critical | API returned 401/403 |
| `token_expired` | Warning | Access token expiration detected |
| `invalid_credentials` | Critical | Malformed or missing credentials |
| `rate_limit_hit` | Warning | Provider rate limit exceeded |
| `suspicious_activity` | Warning | Multiple failures in short time |
| `credential_rotation` | Info | Automatic failover occurred |
| `manual_override` | Info | User manually changed credentials |

## Reports

### Daily Summary

Generated at 00:00 UTC:

```
Security Audit Report - 2026-03-23
===================================

Total Events: 3
  - auth_failure: 1 (Critical)
  - rate_limit_hit: 1 (Warning)
  - credential_rotation: 1 (Info)

By Provider:
  - anthropic: 2 events
  - openai: 1 event

By User:
  - 988024130: 3 events

Most Active Hour: 18:00-19:00 (2 events)

Recommendations:
  - Review anthropic credentials
  - Monitor rate limits
```

### Weekly Digest

Every Monday at 09:00:

```
Weekly Security Digest - Week 12, 2026
========================================

Total Events: 45
Critical: 2
Warnings: 15
Info: 28

Top Issues:
1. Rate limits (15 occurrences)
2. Token expirations (2 occurrences)

Trend: ↑ 20% increase from last week

Action Items:
- Upgrade API tier to avoid rate limits
- Set up credential rotation schedule
```

## Alert Examples

### Telegram

```
🚨 Security Alert

Type: auth_failure
Severity: CRITICAL
Provider: anthropic
Time: 2026-03-23 18:42 UTC

Error: 401 Unauthorized
Session: agent:main:abc123

Action: Automatic failover initiated
Status: ✓ Resolved
```

### Email

Subject: `[CRITICAL] Security Alert: auth_failure`

Body includes full event details + recent context + recommended actions.

## Troubleshooting

### Logs Not Appearing

```bash
# Check if hook is enabled
openclaw hooks list | grep security-audit

# Check log directory permissions
ls -la ~/.openclaw/logs/

# Enable debug logging
export OPENCLAW_HOOKS_DEBUG=1
```

### Alerts Not Sending

```bash
# Test Telegram config
curl -X POST "https://api.telegram.org/bot<TOKEN>/sendMessage" \
  -d "chat_id=<CHAT_ID>&text=Test"

# Check alert rate limit
tail -f ~/.openclaw/logs/security.log | grep rate_limit
```

### Reports Not Generating

```bash
# Check cron/scheduled tasks
crontab -l

# Manual report generation
node ~/.openclaw/hooks/security-audit/utils/generate-report.js
```

## Requirements

- OpenClaw >= 0.8.0
- Node.js >= 18
- (Optional) Telegram Bot for alerts
- (Optional) SMTP server for email alerts

## Development

### Running Tests

```bash
npm test
```

### Local Testing

```bash
# Install in development mode
openclaw hooks install --dev ./hooks/security-audit

# Trigger test event
openclaw agent --message "test auth failure" --wait
```

## Security Considerations

- Log files contain security-sensitive information
- Ensure restrictive permissions (600) on log files
- Rotate logs regularly to prevent disk fill
- Alert credentials (bot tokens, SMTP passwords) stored in config
- Consider encrypting config file for production

## Compliance

Suitable for:
- SOC 2 audit trails
- GDPR data access logging
- HIPAA authentication tracking
- Internal security policies

## License

MIT

## Support

- GitHub Issues: https://github.com/yourusername/security-audit-logger/issues
- OpenClaw Discord: https://discord.gg/clawd

## Changelog

### v1.0.0 (2026-03-23)
- Initial release
- 401/403 error detection
- Telegram/email alerts
- Daily/weekly/monthly reports
- JSON and text log formats

---

**Built with OpenClaw Hooks** • [Learn More](https://docs.openclaw.ai/automation/hooks)

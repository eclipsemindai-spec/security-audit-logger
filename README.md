# 🛡️ Security Audit Logger

Comprehensive security event logging for OpenClaw. Track authentication failures, suspicious activity, and maintain compliance-ready audit trails.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![OpenClaw](https://img.shields.io/badge/OpenClaw-Hook-blue)](https://openclaw.ai)

## Features

- 🔍 **401/403 Detection** - Catches authentication failures
- 📝 **Comprehensive Logging** - JSON or text format
- 🚨 **Alert System** - Telegram/email notifications
- 📊 **Compliance Reports** - Daily/weekly/monthly summaries
- 🔒 **Audit Trail** - Security-ready event tracking

## Quick Start

```bash
# Clone and install
git clone https://github.com/yourusername/security-audit-logger.git
cd security-audit-logger
openclaw hooks install ./hooks/security-audit

# Enable the hook
openclaw hooks enable security-audit

# Verify
openclaw hooks check
```

## How It Works

**Two detection points:**

1. **`agent_end`** - After each model call
   - Checks run metadata for errors
   - Detects 401/403 status codes
   - Logs full context (provider, model, session)

2. **`message:sent`** - When messages fail
   - Catches user-facing errors
   - Tracks channel and user context

**All events logged to:** `~/.openclaw/logs/security.log`

## Log Output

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
  "sessionKey": "agent:main:abc123"
}
```

### Text Format

```
[2026-03-23 18:42:00] CRITICAL: auth_failure
  Provider: anthropic
  Model: claude-sonnet-4-5
  Error: 401 Unauthorized
  Session: agent:main:abc123
```

## Configuration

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
  }
}
```

## Security Events Tracked

| Event | Severity | When |
|-------|----------|------|
| `auth_failure` | Critical | API 401/403 errors |
| `token_expired` | Warning | Token expiration |
| `invalid_credentials` | Critical | Malformed credentials |
| `rate_limit_hit` | Warning | Rate limit exceeded |

## Requirements

- OpenClaw >= 0.8.0
- Node.js >= 18

## Documentation

Full documentation in [hooks/security-audit/HOOK.md](hooks/security-audit/HOOK.md)

## License

MIT

## Contributing

Issues and PRs welcome!

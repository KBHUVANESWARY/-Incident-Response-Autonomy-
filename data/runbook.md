# Incident Response Runbook

## Severity Levels
- **CRITICAL**: Service down, > 10% error rate, or data loss.
- **HIGH**: Significant latency, > 5% error rate.
- **MEDIUM**: Minor latency, < 5% error rate.
- **LOW**: Non-customer facing issues.

## Escalation Rules
- If **CRITICAL**, page @oncall-db and @oncall-payments immediately.
- If **HIGH**, page @oncall-frontend.

## SOP: Database Connection Issues
1. Check active connection count in `database.log`.
2. If at 100% capacity, check for long-running queries.
3. If no long-running queries, increase pool size in config.
4. If pool size increase fails, implement rate limiting on `frontend`.

## SOP: Payment Failures
1. Check `payments.log` for error patterns.
2. Verify upstream dependencies (database, third-party gateways).
3. If database errors, follow Database SOP.

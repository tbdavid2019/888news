-- Scrub plaintext API keys and webhook secrets from historical audit_log rows.
-- Forward writes are redacted by redactAuditValue() in packages/backend/src/admin/auth.ts.
-- Idempotent: values already redacted ("[redacted]" or ending with "***") are left untouched.

UPDATE audit_log
SET
  before = CASE
    WHEN before IS NULL OR jsonb_typeof(before) <> 'object' THEN before
    ELSE (
      SELECT COALESCE(jsonb_object_agg(
        k,
        CASE
          WHEN k ~* '(apikey|api_key|token|secret|password|webhookurl|webhook_url)'
               AND jsonb_typeof(v) = 'string'
               AND v #>> '{}' <> ''
               AND v #>> '{}' <> 'disabled'
               AND v #>> '{}' <> '[redacted]'
               AND (v #>> '{}') NOT LIKE '***%'
            THEN to_jsonb('[redacted]'::text)
          ELSE v
        END
      ), '{}'::jsonb)
      FROM jsonb_each(before) AS t(k, v)
    )
  END,
  after = CASE
    WHEN after IS NULL OR jsonb_typeof(after) <> 'object' THEN after
    ELSE (
      SELECT COALESCE(jsonb_object_agg(
        k,
        CASE
          WHEN k ~* '(apikey|api_key|token|secret|password|webhookurl|webhook_url)'
               AND jsonb_typeof(v) = 'string'
               AND v #>> '{}' <> ''
               AND v #>> '{}' <> 'disabled'
               AND v #>> '{}' <> '[redacted]'
               AND (v #>> '{}') NOT LIKE '***%'
            THEN to_jsonb('[redacted]'::text)
          ELSE v
        END
      ), '{}'::jsonb)
      FROM jsonb_each(after) AS t(k, v)
    )
  END
WHERE subject IN ('settings:llm_config', 'settings:webhook_channels');

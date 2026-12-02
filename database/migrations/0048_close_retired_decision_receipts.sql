-- Close lingering unknown receipts and attempts left over from retired decision-engine services
-- (removed in 57ace9f) and remove their obsolete budget rows so daily ops alerts stop reporting them.
UPDATE receipts
SET status = 'failed',
    error = CASE
      WHEN error IS NULL OR error = '' THEN '已下线：决策引擎 (clef/jev/openai-decisions/gemini-decisions) 已停用，自动关闭历史未知回执'
      ELSE error || E'\n已下线：决策引擎 (clef/jev/openai-decisions/gemini-decisions) 已停用，自动关闭历史未知回执'
    END,
    updated_at = now()
WHERE status = 'unknown'
  AND service IN ('clef', 'jev', 'openai-decisions', 'gemini-decisions');

UPDATE receipt_attempts
SET status = 'failed',
    error = CASE
      WHEN error IS NULL OR error = '' THEN '已下线：决策引擎 (clef/jev/openai-decisions/gemini-decisions) 已停用，自动关闭历史未知回执'
      ELSE error || E'\n已下线：决策引擎 (clef/jev/openai-decisions/gemini-decisions) 已停用，自动关闭历史未知回执'
    END,
    finished_at = coalesce(finished_at, now())
WHERE status = 'unknown'
  AND service IN ('clef', 'jev', 'openai-decisions', 'gemini-decisions');

DELETE FROM budgets
WHERE service IN ('clef', 'jev', 'openai-decisions', 'gemini-decisions');

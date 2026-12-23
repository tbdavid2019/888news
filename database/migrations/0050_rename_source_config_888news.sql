-- Move legacy source metadata key config._aihot to config._888news.
UPDATE sources
SET config = (config - '_aihot') || jsonb_build_object('_888news', COALESCE(config->'_888news', config->'_aihot')),
    updated_at = now()
WHERE config ? '_aihot';

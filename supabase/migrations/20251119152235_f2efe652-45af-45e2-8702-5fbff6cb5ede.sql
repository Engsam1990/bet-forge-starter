-- Phase 1.1: Fix Schema Cache Issue
-- Reload PostgREST schema cache to fix "Could not find table" errors
NOTIFY pgrst, 'reload schema';

-- Phase 1.3: Clean Up Old Data
-- Delete games older than 24 hours
DELETE FROM games WHERE starts_at < NOW() - INTERVAL '24 hours';

-- Delete orphaned outcomes (outcomes without valid markets)
DELETE FROM outcomes WHERE market_id NOT IN (SELECT id FROM markets);

-- Delete orphaned markets (markets without valid games)
DELETE FROM markets WHERE game_id NOT IN (SELECT id FROM games);

-- Add index for better performance on starts_at queries
CREATE INDEX IF NOT EXISTS idx_games_starts_at ON games(starts_at);
CREATE INDEX IF NOT EXISTS idx_games_sport ON games(sport);

-- Add cleanup function that can be called periodically
CREATE OR REPLACE FUNCTION cleanup_old_games()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  -- Delete games older than 24 hours
  DELETE FROM games WHERE starts_at < NOW() - INTERVAL '24 hours';
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  
  -- Delete orphaned data
  DELETE FROM outcomes WHERE market_id NOT IN (SELECT id FROM markets);
  DELETE FROM markets WHERE game_id NOT IN (SELECT id FROM games);
  
  RETURN deleted_count;
END;
$$;
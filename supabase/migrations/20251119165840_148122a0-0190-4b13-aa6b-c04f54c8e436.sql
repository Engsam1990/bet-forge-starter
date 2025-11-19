-- Phase 2.1: Enable Realtime Updates for Outcomes Table
-- This allows real-time odds updates to flow to the frontend

-- Enable replica identity for complete row data during updates
ALTER TABLE outcomes REPLICA IDENTITY FULL;

-- Add the outcomes table to the realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE outcomes;

-- Verify realtime is enabled (this will show in logs)
SELECT 
  schemaname, 
  tablename,
  rowsecurity
FROM pg_tables 
WHERE tablename = 'outcomes';
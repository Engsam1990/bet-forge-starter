-- Fix security definer views by recreating them without SECURITY DEFINER
-- Analytics views don't need SECURITY DEFINER, they just need proper RLS policies

DROP VIEW IF EXISTS public.bet_analytics CASCADE;
DROP VIEW IF EXISTS public.popular_markets CASCADE;

-- Recreate bet_analytics view without SECURITY DEFINER
CREATE VIEW public.bet_analytics AS
SELECT 
  DATE_TRUNC('day', created_at) as date,
  COUNT(*) as total_bets,
  COUNT(*) FILTER (WHERE status = 'won') as won_bets,
  COUNT(*) FILTER (WHERE status = 'lost') as lost_bets,
  COUNT(*) FILTER (WHERE status = 'pending') as pending_bets,
  SUM(stake) as total_stake,
  SUM(CASE WHEN status = 'won' THEN potential_payout ELSE 0 END) as total_payout,
  SUM(CASE WHEN status = 'won' THEN potential_payout - stake ELSE -stake END) as net_profit
FROM public.bets
GROUP BY DATE_TRUNC('day', created_at)
ORDER BY date DESC;

-- Recreate popular_markets view without SECURITY DEFINER
CREATE VIEW public.popular_markets AS
SELECT 
  m.key as market_key,
  m.label as market_label,
  COUNT(DISTINCT bl.bet_id) as bet_count,
  AVG(o.odd) as avg_odds
FROM public.bet_legs bl
JOIN public.outcomes o ON bl.outcome_id = o.id
JOIN public.markets m ON o.market_id = m.id
GROUP BY m.key, m.label
ORDER BY bet_count DESC
LIMIT 20;

-- Add RLS policy for bet_analytics (admins only)
-- Since this is a view, we control access via the underlying table policies
-- No additional policy needed as bets table RLS will handle it
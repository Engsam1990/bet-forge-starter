-- Phase 3: Admin Role System & Enhanced Features

-- 1. Create role enum and user_roles table
CREATE TYPE public.app_role AS ENUM ('admin', 'moderator', 'user');

CREATE TABLE public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role app_role NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  UNIQUE (user_id, role)
);

-- Enable RLS on user_roles
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Create security definer function to check roles (prevents RLS recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role app_role)
RETURNS BOOLEAN
LANGUAGE SQL
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$$;

-- RLS Policies for user_roles
CREATE POLICY "Users can view their own roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

CREATE POLICY "Admins can view all roles"
ON public.user_roles FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

CREATE POLICY "Admins can manage all roles"
ON public.user_roles FOR ALL
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- 2. Create analytics view for admin dashboard
CREATE OR REPLACE VIEW public.bet_analytics AS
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

-- Grant access to analytics view for admins
GRANT SELECT ON public.bet_analytics TO authenticated;

-- 3. Create popular markets view
CREATE OR REPLACE VIEW public.popular_markets AS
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

GRANT SELECT ON public.popular_markets TO authenticated;

-- 4. Add indexes for better performance
CREATE INDEX IF NOT EXISTS idx_bets_status ON bets(status);
CREATE INDEX IF NOT EXISTS idx_bets_created_at ON bets(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_bets_user_id_status ON bets(user_id, status);
CREATE INDEX IF NOT EXISTS idx_markets_key ON markets(key);
CREATE INDEX IF NOT EXISTS idx_outcomes_market_id ON outcomes(market_id);

-- 5. Create function to get user statistics
CREATE OR REPLACE FUNCTION public.get_user_stats(user_id_param UUID)
RETURNS JSON
LANGUAGE PLPGSQL
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  result JSON;
BEGIN
  SELECT json_build_object(
    'total_bets', COUNT(*),
    'won_bets', COUNT(*) FILTER (WHERE status = 'won'),
    'lost_bets', COUNT(*) FILTER (WHERE status = 'lost'),
    'pending_bets', COUNT(*) FILTER (WHERE status = 'pending'),
    'total_wagered', COALESCE(SUM(stake), 0),
    'total_winnings', COALESCE(SUM(CASE WHEN status = 'won' THEN potential_payout ELSE 0 END), 0),
    'net_profit', COALESCE(SUM(CASE WHEN status = 'won' THEN potential_payout - stake ELSE -stake END), 0),
    'win_rate', CASE 
      WHEN COUNT(*) FILTER (WHERE status IN ('won', 'lost')) > 0 
      THEN ROUND((COUNT(*) FILTER (WHERE status = 'won')::DECIMAL / COUNT(*) FILTER (WHERE status IN ('won', 'lost'))) * 100, 2)
      ELSE 0 
    END,
    'biggest_win', COALESCE(MAX(CASE WHEN status = 'won' THEN potential_payout - stake END), 0),
    'avg_odds', COALESCE(AVG(odds), 0)
  ) INTO result
  FROM public.bets
  WHERE user_id = user_id_param;
  
  RETURN result;
END;
$$;
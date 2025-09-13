-- Create users table with balance
CREATE TABLE public.users (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,
  balance DECIMAL(18,2) NOT NULL DEFAULT 0.00,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create games table
CREATE TABLE public.games (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  provider_id TEXT,
  sport TEXT NOT NULL,
  league TEXT,
  home_team TEXT NOT NULL,
  away_team TEXT NOT NULL,
  starts_at TIMESTAMP WITH TIME ZONE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create markets table
CREATE TABLE public.markets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  game_id UUID NOT NULL REFERENCES public.games(id) ON DELETE CASCADE,
  key TEXT NOT NULL,
  label TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create outcomes table
CREATE TABLE public.outcomes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  market_id UUID NOT NULL REFERENCES public.markets(id) ON DELETE CASCADE,
  label TEXT NOT NULL,
  odd DECIMAL(10,2) NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create bets table
CREATE TABLE public.bets (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES public.users(id),
  stake DECIMAL(18,2) NOT NULL,
  odds DECIMAL(18,6) NOT NULL,
  potential_payout DECIMAL(18,2) NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.games ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.markets ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.outcomes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.bets ENABLE ROW LEVEL SECURITY;

-- Create policies for users
CREATE POLICY "Users can view their own profile" ON public.users FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update their own profile" ON public.users FOR UPDATE USING (auth.uid() = id);

-- Create policies for games (public read)
CREATE POLICY "Games are viewable by everyone" ON public.games FOR SELECT USING (true);
CREATE POLICY "Admins can manage games" ON public.games FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Create policies for markets (public read)
CREATE POLICY "Markets are viewable by everyone" ON public.markets FOR SELECT USING (true);
CREATE POLICY "Admins can manage markets" ON public.markets FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Create policies for outcomes (public read)
CREATE POLICY "Outcomes are viewable by everyone" ON public.outcomes FOR SELECT USING (true);
CREATE POLICY "Admins can manage outcomes" ON public.outcomes FOR ALL USING (auth.jwt() ->> 'role' = 'admin');

-- Create policies for bets
CREATE POLICY "Users can view their own bets" ON public.bets FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can create their own bets" ON public.bets FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create triggers for automatic timestamp updates
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON public.users FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_outcomes_updated_at BEFORE UPDATE ON public.outcomes FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Insert sample data
INSERT INTO public.users (id, email, balance) VALUES 
  ('11111111-1111-1111-1111-111111111111', 'demo@example.com', 1000.00);

-- Insert sample games with markets and outcomes
INSERT INTO public.games (id, sport, league, home_team, away_team, starts_at) VALUES 
  ('22222222-2222-2222-2222-222222222222', 'soccer', 'Premier League', 'Manchester United', 'Liverpool', now() + interval '2 hours'),
  ('33333333-3333-3333-3333-333333333333', 'basketball', 'NBA', 'Lakers', 'Warriors', now() + interval '4 hours');

-- Insert markets for first game
INSERT INTO public.markets (id, game_id, key, label) VALUES 
  ('44444444-4444-4444-4444-444444444444', '22222222-2222-2222-2222-222222222222', 'match_winner', 'Match Winner'),
  ('55555555-5555-5555-5555-555555555555', '22222222-2222-2222-2222-222222222222', 'total_goals', 'Total Goals');

-- Insert outcomes for match winner market
INSERT INTO public.outcomes (market_id, label, odd) VALUES 
  ('44444444-4444-4444-4444-444444444444', 'Manchester United', 2.10),
  ('44444444-4444-4444-4444-444444444444', 'Draw', 3.20),
  ('44444444-4444-4444-4444-444444444444', 'Liverpool', 1.85);

-- Insert outcomes for total goals market
INSERT INTO public.outcomes (market_id, label, odd) VALUES 
  ('55555555-5555-5555-5555-555555555555', 'Over 2.5', 1.75),
  ('55555555-5555-5555-5555-555555555555', 'Under 2.5', 2.05);

-- Create function for atomic bet placement
CREATE OR REPLACE FUNCTION public.place_bet(
  user_id_param UUID,
  stake_param DECIMAL(18,2),
  legs JSONB
) RETURNS JSONB AS $$
DECLARE
  user_record RECORD;
  combined_odds DECIMAL(18,6) := 1.0;
  potential_payout DECIMAL(18,2);
  new_balance DECIMAL(18,2);
  bet_id UUID;
  leg JSONB;
BEGIN
  -- Calculate combined odds
  FOR leg IN SELECT * FROM jsonb_array_elements(legs)
  LOOP
    combined_odds := combined_odds * (leg->>'odd')::DECIMAL(10,2);
  END LOOP;
  
  potential_payout := combined_odds * stake_param;
  
  -- Start transaction and lock user row
  SELECT * INTO user_record FROM public.users WHERE id = user_id_param FOR UPDATE;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  IF user_record.balance < stake_param THEN
    RAISE EXCEPTION 'Insufficient funds';
  END IF;
  
  -- Debit wallet
  new_balance := user_record.balance - stake_param;
  UPDATE public.users SET balance = new_balance WHERE id = user_id_param;
  
  -- Create bet record
  INSERT INTO public.bets (user_id, stake, odds, potential_payout, status)
  VALUES (user_id_param, stake_param, combined_odds, potential_payout, 'pending')
  RETURNING id INTO bet_id;
  
  RETURN jsonb_build_object(
    'bet_id', bet_id,
    'new_balance', new_balance,
    'combined_odds', combined_odds,
    'potential_payout', potential_payout
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
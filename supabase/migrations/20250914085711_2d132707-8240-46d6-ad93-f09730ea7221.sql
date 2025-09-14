-- Create bet_legs table to track individual selections within a bet
CREATE TABLE public.bet_legs (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  bet_id UUID NOT NULL,
  outcome_id UUID NOT NULL,
  outcome_label TEXT NOT NULL,
  market_label TEXT NOT NULL,
  game_info TEXT NOT NULL,
  odd NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable Row Level Security
ALTER TABLE public.bet_legs ENABLE ROW LEVEL SECURITY;

-- Create policies for bet_legs (users can only see legs for their own bets)
CREATE POLICY "Users can view legs for their own bets" 
ON public.bet_legs 
FOR SELECT 
USING (
  EXISTS (
    SELECT 1 FROM public.bets 
    WHERE bets.id = bet_legs.bet_id 
    AND bets.user_id = auth.uid()
  )
);

CREATE POLICY "Users can create legs for their own bets" 
ON public.bet_legs 
FOR INSERT 
WITH CHECK (
  EXISTS (
    SELECT 1 FROM public.bets 
    WHERE bets.id = bet_legs.bet_id 
    AND bets.user_id = auth.uid()
  )
);

-- Create idempotency_keys table for preventing duplicate bet placements
CREATE TABLE public.idempotency_keys (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  user_id UUID NOT NULL,
  bet_id UUID,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT (now() + interval '24 hours')
);

-- Enable Row Level Security
ALTER TABLE public.idempotency_keys ENABLE ROW LEVEL SECURITY;

-- Create policy for idempotency_keys
CREATE POLICY "Users can manage their own idempotency keys" 
ON public.idempotency_keys 
FOR ALL 
USING (auth.uid() = user_id);

-- Add indexes for better performance
CREATE INDEX idx_bet_legs_bet_id ON public.bet_legs(bet_id);
CREATE INDEX idx_bet_legs_outcome_id ON public.bet_legs(outcome_id);
CREATE INDEX idx_idempotency_keys_key ON public.idempotency_keys(key);
CREATE INDEX idx_idempotency_keys_user_id ON public.idempotency_keys(user_id);
CREATE INDEX idx_idempotency_keys_expires_at ON public.idempotency_keys(expires_at);

-- Update the place_bet function to support bet legs and idempotency
CREATE OR REPLACE FUNCTION public.place_bet_v2(
  user_id_param UUID, 
  stake_param NUMERIC, 
  legs JSONB,
  idempotency_key TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  user_record RECORD;
  combined_odds DECIMAL(18,6) := 1.0;
  potential_payout DECIMAL(18,2);
  new_balance DECIMAL(18,2);
  bet_id UUID;
  leg JSONB;
  outcome_record RECORD;
  existing_key_record RECORD;
  lock_acquired BOOLEAN;
BEGIN
  -- Validate input
  IF stake_param <= 0 THEN
    RAISE EXCEPTION 'Stake must be greater than 0';
  END IF;
  
  IF jsonb_array_length(legs) = 0 THEN
    RAISE EXCEPTION 'At least one bet leg is required';
  END IF;

  -- Check idempotency key if provided
  IF idempotency_key IS NOT NULL THEN
    SELECT * INTO existing_key_record 
    FROM public.idempotency_keys 
    WHERE key = idempotency_key AND user_id = user_id_param;
    
    IF FOUND THEN
      -- If key exists and has a bet_id, return the existing bet
      IF existing_key_record.bet_id IS NOT NULL THEN
        RETURN jsonb_build_object(
          'success', true,
          'bet_id', existing_key_record.bet_id,
          'message', 'Bet already processed with this idempotency key'
        );
      END IF;
    ELSE
      -- Create new idempotency key record
      INSERT INTO public.idempotency_keys (key, user_id)
      VALUES (idempotency_key, user_id_param);
    END IF;
  END IF;

  -- Acquire advisory lock for user's wallet
  SELECT pg_try_advisory_xact_lock(hashtext('user_wallet_' || user_id_param::text)) INTO lock_acquired;
  
  IF NOT lock_acquired THEN
    RAISE EXCEPTION 'Could not acquire lock for user wallet. Please try again.';
  END IF;

  -- Validate all outcomes exist and calculate combined odds
  FOR leg IN SELECT * FROM jsonb_array_elements(legs)
  LOOP
    -- Check if outcome exists and get current odd
    SELECT o.*, g.home_team, g.away_team, m.label as market_label
    INTO outcome_record
    FROM public.outcomes o
    JOIN public.markets m ON o.market_id = m.id
    JOIN public.games g ON m.game_id = g.id
    WHERE o.id = (leg->>'outcomeId')::UUID;
    
    IF NOT FOUND THEN
      RAISE EXCEPTION 'Outcome with id % not found', leg->>'outcomeId';
    END IF;
    
    -- Verify the provided odd matches current odd (within small tolerance for floating point)
    IF ABS(outcome_record.odd - (leg->>'odd')::DECIMAL) > 0.001 THEN
      RAISE EXCEPTION 'Odds have changed for outcome %. Current: %, Provided: %', 
        leg->>'outcomeId', outcome_record.odd, leg->>'odd';
    END IF;
    
    combined_odds := combined_odds * outcome_record.odd;
  END LOOP;
  
  potential_payout := combined_odds * stake_param;
  
  -- Get and lock user record
  SELECT * INTO user_record FROM public.users WHERE id = user_id_param FOR UPDATE;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  IF user_record.balance < stake_param THEN
    RAISE EXCEPTION 'Insufficient funds. Balance: %, Required: %', user_record.balance, stake_param;
  END IF;
  
  -- Debit wallet
  new_balance := user_record.balance - stake_param;
  UPDATE public.users SET balance = new_balance WHERE id = user_id_param;
  
  -- Create bet record
  INSERT INTO public.bets (user_id, stake, odds, potential_payout, status)
  VALUES (user_id_param, stake_param, combined_odds, potential_payout, 'pending')
  RETURNING id INTO bet_id;
  
  -- Create bet leg records
  FOR leg IN SELECT * FROM jsonb_array_elements(legs)
  LOOP
    SELECT o.*, g.home_team, g.away_team, m.label as market_label
    INTO outcome_record
    FROM public.outcomes o
    JOIN public.markets m ON o.market_id = m.id
    JOIN public.games g ON m.game_id = g.id
    WHERE o.id = (leg->>'outcomeId')::UUID;
    
    INSERT INTO public.bet_legs (
      bet_id, 
      outcome_id, 
      outcome_label, 
      market_label, 
      game_info, 
      odd
    ) VALUES (
      bet_id,
      outcome_record.id,
      outcome_record.label,
      outcome_record.market_label,
      outcome_record.home_team || ' vs ' || outcome_record.away_team,
      outcome_record.odd
    );
  END LOOP;
  
  -- Update idempotency key with bet_id if provided
  IF idempotency_key IS NOT NULL THEN
    UPDATE public.idempotency_keys 
    SET bet_id = bet_id 
    WHERE key = idempotency_key AND user_id = user_id_param;
  END IF;
  
  RETURN jsonb_build_object(
    'success', true,
    'bet_id', bet_id,
    'new_balance', new_balance,
    'combined_odds', combined_odds,
    'potential_payout', potential_payout,
    'legs_count', jsonb_array_length(legs)
  );
END;
$function$;

-- Function to clean up expired idempotency keys (can be called by a cron job)
CREATE OR REPLACE FUNCTION public.cleanup_expired_idempotency_keys()
RETURNS INTEGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM public.idempotency_keys WHERE expires_at < now();
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$function$;
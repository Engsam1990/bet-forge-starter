-- Settlement function for bets
CREATE OR REPLACE FUNCTION public.settle_bet(bet_id_param uuid, is_win boolean, idempotency_key text DEFAULT NULL::text)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  bet_record RECORD;
  user_record RECORD;
  new_balance DECIMAL(18,2);
  existing_key_record RECORD;
  lock_acquired BOOLEAN;
BEGIN
  -- Check idempotency key if provided
  IF idempotency_key IS NOT NULL THEN
    SELECT * INTO existing_key_record 
    FROM public.idempotency_keys 
    WHERE key = idempotency_key;
    
    IF FOUND THEN
      RETURN jsonb_build_object(
        'success', true,
        'message', 'Settlement already processed with this idempotency key'
      );
    ELSE
      -- Create new idempotency key record
      INSERT INTO public.idempotency_keys (key, user_id)
      VALUES (idempotency_key, (SELECT user_id FROM bets WHERE id = bet_id_param));
    END IF;
  END IF;

  -- Get bet record
  SELECT * INTO bet_record FROM public.bets WHERE id = bet_id_param;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Bet not found';
  END IF;
  
  -- Check if already settled
  IF bet_record.status != 'pending' THEN
    RETURN jsonb_build_object(
      'success', false,
      'message', 'Bet already settled with status: ' || bet_record.status
    );
  END IF;
  
  -- Acquire advisory lock for user's wallet
  SELECT pg_try_advisory_xact_lock(hashtext('user_wallet_' || bet_record.user_id::text)) INTO lock_acquired;
  
  IF NOT lock_acquired THEN
    RAISE EXCEPTION 'Could not acquire lock for user wallet. Please try again.';
  END IF;

  -- Get user record
  SELECT * INTO user_record FROM public.users WHERE id = bet_record.user_id FOR UPDATE;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'User not found';
  END IF;
  
  -- Update bet status
  IF is_win THEN
    -- Credit winnings to user balance
    new_balance := user_record.balance + bet_record.potential_payout;
    UPDATE public.users SET balance = new_balance WHERE id = bet_record.user_id;
    UPDATE public.bets SET status = 'won' WHERE id = bet_id_param;
    
    RETURN jsonb_build_object(
      'success', true,
      'status', 'won',
      'payout', bet_record.potential_payout,
      'new_balance', new_balance
    );
  ELSE
    UPDATE public.bets SET status = 'lost' WHERE id = bet_id_param;
    
    RETURN jsonb_build_object(
      'success', true,
      'status', 'lost',
      'new_balance', user_record.balance
    );
  END IF;
END;
$function$;

-- Function to update odds (triggers realtime updates)
CREATE OR REPLACE FUNCTION public.update_outcome_odds(outcome_id_param uuid, new_odd numeric)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = 'public'
AS $function$
DECLARE
  outcome_record RECORD;
BEGIN
  -- Check if outcome exists
  SELECT * INTO outcome_record FROM public.outcomes WHERE id = outcome_id_param;
  
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Outcome not found';
  END IF;
  
  -- Update the odd
  UPDATE public.outcomes 
  SET odd = new_odd, updated_at = now() 
  WHERE id = outcome_id_param;
  
  RETURN jsonb_build_object(
    'success', true,
    'outcome_id', outcome_id_param,
    'old_odd', outcome_record.odd,
    'new_odd', new_odd
  );
END;
$function$;
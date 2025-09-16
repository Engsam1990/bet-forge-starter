-- Clean database for fresh signup testing
-- Clear all user-related data
TRUNCATE TABLE public.bet_legs CASCADE;
TRUNCATE TABLE public.bets CASCADE;
TRUNCATE TABLE public.idempotency_keys CASCADE;
TRUNCATE TABLE public.users CASCADE;
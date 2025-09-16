-- Fix the RLS policy issue for trigger-based user creation
-- Drop the existing INSERT policy that's causing the conflict
DROP POLICY IF EXISTS "Users can create their own profile" ON public.users;

-- Create a new INSERT policy that works with both direct inserts and trigger inserts
CREATE POLICY "Users can create their own profile" 
ON public.users 
FOR INSERT 
WITH CHECK (
  -- Allow direct inserts where auth.uid() matches the id
  auth.uid() = id 
  OR 
  -- Allow inserts from the trigger function (when auth.uid() is null in trigger context)
  auth.uid() IS NULL
);

-- Update the trigger function to be more explicit about bypassing RLS
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER 
SET search_path = public
AS $$
BEGIN
  -- Insert into users table (bypasses RLS due to SECURITY DEFINER)
  INSERT INTO public.users (id, email, balance)
  VALUES (new.id, new.email, 100.00);
  RETURN new;
END;
$$;
-- 1. Drop and recreate has_role function with NULL validation
CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT CASE 
    WHEN _user_id IS NULL THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = _role
    )
  END
$$;

-- 2. Add RLS policies for edge_rate_limits table (only service role should access)
-- Since this table is managed by edge functions using service_role_key, 
-- we add a restrictive policy that blocks all authenticated users
CREATE POLICY "Service role only - no user access"
ON public.edge_rate_limits
FOR ALL
TO authenticated
USING (false)
WITH CHECK (false);

-- 3. Add admin UPDATE policy for subscriptions table
CREATE POLICY "Admins can update subscriptions"
ON public.subscriptions
FOR UPDATE
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));
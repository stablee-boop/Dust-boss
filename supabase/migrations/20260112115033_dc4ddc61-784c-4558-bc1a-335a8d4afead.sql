-- Add admin-only SELECT policy for settings (public access was removed)
CREATE POLICY "Admins can read settings"
ON public.settings
FOR SELECT
TO authenticated
USING (public.has_role(auth.uid(), 'admin'));

-- Create rate limit check function for edge functions
CREATE OR REPLACE FUNCTION public.check_and_update_rate_limit(
  _user_id UUID,
  _endpoint TEXT,
  _max_requests INT,
  _window_minutes INT
) RETURNS BOOLEAN AS $$
DECLARE
  current_window TIMESTAMPTZ;
  current_count INT;
BEGIN
  -- Calculate current window start (rounded down to nearest window)
  current_window := date_trunc('hour', NOW()) + 
    (FLOOR(EXTRACT(MINUTE FROM NOW()) / _window_minutes) * _window_minutes) * INTERVAL '1 minute';
  
  -- Try to insert or update the rate limit record
  INSERT INTO public.edge_rate_limits (user_id, endpoint, window_start, request_count, last_request_at)
  VALUES (_user_id, _endpoint, current_window, 1, NOW())
  ON CONFLICT (user_id, endpoint, window_start)
  DO UPDATE SET 
    request_count = edge_rate_limits.request_count + 1,
    last_request_at = NOW()
  RETURNING request_count INTO current_count;
  
  -- Return false if over limit
  IF current_count > _max_requests THEN
    RETURN FALSE;
  END IF;
  
  RETURN TRUE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;

-- Grant execute to authenticated users
GRANT EXECUTE ON FUNCTION public.check_and_update_rate_limit(UUID, TEXT, INT, INT) TO authenticated;

-- Clean up old rate limit records periodically (older than 24 hours)
CREATE OR REPLACE FUNCTION public.cleanup_old_rate_limits()
RETURNS void AS $$
DELETE FROM public.edge_rate_limits
WHERE window_start < NOW() - INTERVAL '24 hours';
$$ LANGUAGE sql SECURITY DEFINER SET search_path = public;
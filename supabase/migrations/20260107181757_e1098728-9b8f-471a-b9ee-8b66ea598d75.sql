-- Add payment_status to subscriptions for tracking pending payments
ALTER TABLE public.subscriptions 
ADD COLUMN IF NOT EXISTS payment_status text DEFAULT 'pending';

-- Add transaction_id for tracking
ALTER TABLE public.subscriptions 
ADD COLUMN IF NOT EXISTS transaction_id text;

-- Create payment_transactions table for tracking payment attempts
CREATE TABLE IF NOT EXISTS public.payment_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  phone_number TEXT NOT NULL,
  amount INTEGER NOT NULL,
  payment_method TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending',
  transaction_ref TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  completed_at TIMESTAMP WITH TIME ZONE,
  error_message TEXT
);

-- Enable RLS on payment_transactions
ALTER TABLE public.payment_transactions ENABLE ROW LEVEL SECURITY;

-- Policy: Users can view their own transactions
CREATE POLICY "Users can view own transactions" 
ON public.payment_transactions 
FOR SELECT 
USING (auth.uid() = user_id);

-- Policy: Users can create their own transactions
CREATE POLICY "Users can create own transactions" 
ON public.payment_transactions 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Policy: Users can update their own transactions
CREATE POLICY "Users can update own transactions" 
ON public.payment_transactions 
FOR UPDATE 
USING (auth.uid() = user_id);

-- Create settings table for admin configurations
CREATE TABLE IF NOT EXISTS public.settings (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  key TEXT NOT NULL UNIQUE,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.settings ENABLE ROW LEVEL SECURITY;

-- Anyone can read settings
CREATE POLICY "Anyone can view settings" 
ON public.settings 
FOR SELECT 
USING (true);

-- Insert default settings
INSERT INTO public.settings (key, value, description)
VALUES 
  ('receiving_phone', '0626941821', 'Namba ya kupokea malipo'),
  ('trial_duration', '10', 'Muda wa trial kwa sekunde')
ON CONFLICT (key) DO NOTHING;
-- Create function to update timestamps if not exists
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trending_channels table for admin to manually set trending channels
CREATE TABLE public.trending_channels (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  channel_id UUID NOT NULL REFERENCES public.channels(id) ON DELETE CASCADE,
  display_order INTEGER NOT NULL DEFAULT 0,
  viewers_display TEXT NOT NULL DEFAULT '1.0K',
  is_live BOOLEAN NOT NULL DEFAULT true,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(channel_id)
);

-- Enable Row Level Security
ALTER TABLE public.trending_channels ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Anyone can view trending channels" 
ON public.trending_channels 
FOR SELECT 
USING (true);

CREATE POLICY "Admins can insert trending channels" 
ON public.trending_channels 
FOR INSERT 
WITH CHECK (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can update trending channels" 
ON public.trending_channels 
FOR UPDATE 
USING (has_role(auth.uid(), 'admin'::app_role));

CREATE POLICY "Admins can delete trending channels" 
ON public.trending_channels 
FOR DELETE 
USING (has_role(auth.uid(), 'admin'::app_role));

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_trending_channels_updated_at
BEFORE UPDATE ON public.trending_channels
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
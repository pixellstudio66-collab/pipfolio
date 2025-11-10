-- Create strategies table for Strategy Vault
CREATE TABLE public.strategies (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  content TEXT,
  type TEXT NOT NULL CHECK (type IN ('image', 'pdf', 'note')),
  file_url TEXT,
  thumbnail_url TEXT,
  tags TEXT[] DEFAULT '{}',
  category TEXT,
  is_favorite BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.strategies ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view own strategies"
ON public.strategies
FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create own strategies"
ON public.strategies
FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own strategies"
ON public.strategies
FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own strategies"
ON public.strategies
FOR DELETE
USING (auth.uid() = user_id);

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_strategies_updated_at
BEFORE UPDATE ON public.strategies
FOR EACH ROW
EXECUTE FUNCTION public.handle_updated_at();

-- Create storage bucket for strategy files
INSERT INTO storage.buckets (id, name, public) 
VALUES ('strategy-files', 'strategy-files', false);

-- Create storage policies
CREATE POLICY "Users can view own strategy files"
ON storage.objects
FOR SELECT
USING (bucket_id = 'strategy-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can upload own strategy files"
ON storage.objects
FOR INSERT
WITH CHECK (bucket_id = 'strategy-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can update own strategy files"
ON storage.objects
FOR UPDATE
USING (bucket_id = 'strategy-files' AND auth.uid()::text = (storage.foldername(name))[1]);

CREATE POLICY "Users can delete own strategy files"
ON storage.objects
FOR DELETE
USING (bucket_id = 'strategy-files' AND auth.uid()::text = (storage.foldername(name))[1]);
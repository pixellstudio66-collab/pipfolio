-- Create the update_updated_at_column function if it doesn't exist
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create strategy_folders table for organizing strategies
CREATE TABLE public.strategy_folders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  color TEXT DEFAULT '#6366f1',
  parent_folder_id UUID REFERENCES public.strategy_folders(id) ON DELETE SET NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.strategy_folders ENABLE ROW LEVEL SECURITY;

-- Create policies for strategy_folders
CREATE POLICY "Users can view their own folders" 
ON public.strategy_folders 
FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own folders" 
ON public.strategy_folders 
FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own folders" 
ON public.strategy_folders 
FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own folders" 
ON public.strategy_folders 
FOR DELETE 
USING (auth.uid() = user_id);

-- Add folder_id to strategies table
ALTER TABLE public.strategies 
ADD COLUMN folder_id UUID REFERENCES public.strategy_folders(id) ON DELETE SET NULL;

-- Create trigger for automatic timestamp updates on folders
CREATE TRIGGER update_strategy_folders_updated_at
BEFORE UPDATE ON public.strategy_folders
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();
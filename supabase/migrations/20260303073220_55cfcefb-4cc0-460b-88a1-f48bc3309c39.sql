
-- Create table for saving chart workspace layouts
CREATE TABLE public.chart_layouts (
  id uuid NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id uuid NOT NULL,
  name text NOT NULL DEFAULT 'Default',
  layout text NOT NULL DEFAULT '2h',
  panels text[] NOT NULL DEFAULT '{FX:EURUSD,TVC:GOLD}'::text[],
  chart_theme text NOT NULL DEFAULT 'dark',
  chart_interval text NOT NULL DEFAULT '60',
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamp with time zone NOT NULL DEFAULT now(),
  updated_at timestamp with time zone NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.chart_layouts ENABLE ROW LEVEL SECURITY;

-- RLS policies
CREATE POLICY "Users can view own chart layouts"
  ON public.chart_layouts FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own chart layouts"
  ON public.chart_layouts FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own chart layouts"
  ON public.chart_layouts FOR UPDATE
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own chart layouts"
  ON public.chart_layouts FOR DELETE
  USING (auth.uid() = user_id);

-- Trigger for updated_at
CREATE TRIGGER update_chart_layouts_updated_at
  BEFORE UPDATE ON public.chart_layouts
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

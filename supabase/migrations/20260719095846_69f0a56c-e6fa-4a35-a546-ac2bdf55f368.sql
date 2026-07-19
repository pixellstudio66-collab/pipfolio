
CREATE TABLE public.behavioral_checkins (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES auth.users ON DELETE CASCADE,
  checkin_date DATE NOT NULL DEFAULT CURRENT_DATE,
  sleep_hours NUMERIC(3,1),
  mood INTEGER CHECK (mood BETWEEN 1 AND 10),
  stress INTEGER CHECK (stress BETWEEN 1 AND 10),
  energy INTEGER CHECK (energy BETWEEN 1 AND 10),
  focus INTEGER CHECK (focus BETWEEN 1 AND 10),
  confidence INTEGER CHECK (confidence BETWEEN 1 AND 10),
  notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  UNIQUE (user_id, checkin_date)
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.behavioral_checkins TO authenticated;
GRANT ALL ON public.behavioral_checkins TO service_role;

ALTER TABLE public.behavioral_checkins ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users manage own checkins" ON public.behavioral_checkins
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE TRIGGER behavioral_checkins_updated_at
  BEFORE UPDATE ON public.behavioral_checkins
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

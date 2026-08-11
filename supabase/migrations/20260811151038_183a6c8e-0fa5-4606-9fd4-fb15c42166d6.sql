CREATE TABLE public.share_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  resource_type text NOT NULL CHECK (resource_type IN ('trade','calendar','equity','analytics','dashboard','journal','strategy','progress')),
  resource_id uuid,
  token text NOT NULL UNIQUE DEFAULT encode(gen_random_bytes(16), 'hex'),
  title text,
  settings jsonb NOT NULL DEFAULT '{}'::jsonb,
  visibility text NOT NULL DEFAULT 'link' CHECK (visibility IN ('private','link','public')),
  permission text NOT NULL DEFAULT 'viewer' CHECK (permission IN ('viewer','commenter','editor')),
  password_hash text,
  expires_at timestamptz,
  revoked boolean NOT NULL DEFAULT false,
  views_count integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE, DELETE ON public.share_links TO authenticated;
GRANT SELECT ON public.share_links TO anon;
GRANT ALL ON public.share_links TO service_role;

ALTER TABLE public.share_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Owners manage their share links"
  ON public.share_links FOR ALL TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Anyone can read active shared links"
  ON public.share_links FOR SELECT TO anon, authenticated
  USING (
    revoked = false
    AND visibility IN ('link','public')
    AND (expires_at IS NULL OR expires_at > now())
  );

CREATE INDEX idx_share_links_user ON public.share_links(user_id);
CREATE INDEX idx_share_links_token ON public.share_links(token);

CREATE TRIGGER share_links_updated_at
  BEFORE UPDATE ON public.share_links
  FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE FUNCTION public.increment_share_view(_token text)
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  UPDATE public.share_links
  SET views_count = views_count + 1
  WHERE token = _token
    AND revoked = false
    AND visibility IN ('link','public')
    AND (expires_at IS NULL OR expires_at > now());
$$;

GRANT EXECUTE ON FUNCTION public.increment_share_view(text) TO anon, authenticated;

-- Create gallery_items table
CREATE TABLE public.gallery_items (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  description TEXT,
  file_url TEXT NOT NULL,
  thumbnail_url TEXT,
  media_type TEXT NOT NULL CHECK (media_type IN ('image', 'video')),
  tags TEXT[] DEFAULT '{}'::TEXT[],
  is_private BOOLEAN DEFAULT false,
  views_count INTEGER DEFAULT 0,
  likes_count INTEGER DEFAULT 0,
  comments_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create gallery_likes table
CREATE TABLE public.gallery_likes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  gallery_item_id UUID NOT NULL REFERENCES public.gallery_items(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  UNIQUE(gallery_item_id, user_id)
);

-- Create gallery_comments table
CREATE TABLE public.gallery_comments (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  gallery_item_id UUID NOT NULL REFERENCES public.gallery_items(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  content TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS on all tables
ALTER TABLE public.gallery_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_likes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.gallery_comments ENABLE ROW LEVEL SECURITY;

-- RLS policies for gallery_items
CREATE POLICY "Users can view own items" ON public.gallery_items FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view public items" ON public.gallery_items FOR SELECT USING (is_private = false);
CREATE POLICY "Users can insert own items" ON public.gallery_items FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own items" ON public.gallery_items FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own items" ON public.gallery_items FOR DELETE USING (auth.uid() = user_id);

-- RLS policies for gallery_likes
CREATE POLICY "Users can view likes" ON public.gallery_likes FOR SELECT USING (true);
CREATE POLICY "Users can insert own likes" ON public.gallery_likes FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can delete own likes" ON public.gallery_likes FOR DELETE USING (auth.uid() = user_id);

-- RLS policies for gallery_comments
CREATE POLICY "Users can view comments" ON public.gallery_comments FOR SELECT USING (true);
CREATE POLICY "Users can insert own comments" ON public.gallery_comments FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own comments" ON public.gallery_comments FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own comments" ON public.gallery_comments FOR DELETE USING (auth.uid() = user_id);

-- Create trigger for updated_at on gallery_items
CREATE TRIGGER update_gallery_items_updated_at
  BEFORE UPDATE ON public.gallery_items
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Create trigger for updated_at on gallery_comments
CREATE TRIGGER update_gallery_comments_updated_at
  BEFORE UPDATE ON public.gallery_comments
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- Create storage bucket for gallery media
INSERT INTO storage.buckets (id, name, public) VALUES ('gallery-media', 'gallery-media', false);

-- Storage policies for gallery-media bucket
CREATE POLICY "Users can upload own gallery media" ON storage.objects FOR INSERT WITH CHECK (
  bucket_id = 'gallery-media' AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can view own gallery media" ON storage.objects FOR SELECT USING (
  bucket_id = 'gallery-media' AND auth.uid()::text = (storage.foldername(name))[1]
);

CREATE POLICY "Users can delete own gallery media" ON storage.objects FOR DELETE USING (
  bucket_id = 'gallery-media' AND auth.uid()::text = (storage.foldername(name))[1]
);

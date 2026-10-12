CREATE TABLE public.community_profiles (
 id uuid PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE,
 username text NOT NULL CHECK (username ~ '^[a-z0-9_]{3,24}$'),
 display_name text NOT NULL DEFAULT '' CHECK (length(display_name) <= 60),
 bio text NOT NULL DEFAULT '' CHECK (length(bio) <= 240),
 avatar_path text,
 created_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(username)
);
GRANT SELECT, INSERT, UPDATE ON public.community_profiles TO authenticated;
GRANT ALL ON public.community_profiles TO service_role;
ALTER TABLE public.community_profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read community profiles" ON public.community_profiles FOR SELECT TO authenticated USING (true);
CREATE POLICY "Create own community profile" ON public.community_profiles FOR INSERT TO authenticated WITH CHECK (id = auth.uid() AND (avatar_path IS NULL OR split_part(avatar_path, '/', 1) = auth.uid()::text));
CREATE POLICY "Edit own community profile" ON public.community_profiles FOR UPDATE TO authenticated USING (id = auth.uid()) WITH CHECK (id = auth.uid() AND (avatar_path IS NULL OR split_part(avatar_path, '/', 1) = auth.uid()::text));
CREATE TABLE public.profile_follows (
 follower_id uuid NOT NULL REFERENCES public.community_profiles(id) ON DELETE CASCADE,
 following_id uuid NOT NULL REFERENCES public.community_profiles(id) ON DELETE CASCADE,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(follower_id, following_id),
 CHECK(follower_id <> following_id)
);
GRANT SELECT, INSERT, DELETE ON public.profile_follows TO authenticated;
GRANT ALL ON public.profile_follows TO service_role;
ALTER TABLE public.profile_follows ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Members read follows" ON public.profile_follows FOR SELECT TO authenticated USING (true);
CREATE POLICY "Follow as self" ON public.profile_follows FOR INSERT TO authenticated WITH CHECK (follower_id = auth.uid());
CREATE POLICY "Unfollow as self" ON public.profile_follows FOR DELETE TO authenticated USING (follower_id = auth.uid());
CREATE TABLE public.friend_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 sender_id uuid NOT NULL REFERENCES public.community_profiles(id) ON DELETE CASCADE,
 recipient_id uuid NOT NULL REFERENCES public.community_profiles(id) ON DELETE CASCADE,
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','accepted','declined')),
 created_at timestamptz NOT NULL DEFAULT now(),
 CHECK(sender_id <> recipient_id)
);
CREATE UNIQUE INDEX friend_requests_pair ON public.friend_requests(least(sender_id,recipient_id),greatest(sender_id,recipient_id));
GRANT SELECT, INSERT, DELETE ON public.friend_requests TO authenticated;
GRANT UPDATE(status) ON public.friend_requests TO authenticated;
GRANT ALL ON public.friend_requests TO service_role;
ALTER TABLE public.friend_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Read own friendships" ON public.friend_requests FOR SELECT TO authenticated USING (auth.uid() IN (sender_id,recipient_id));
CREATE POLICY "Send invitation" ON public.friend_requests FOR INSERT TO authenticated WITH CHECK(sender_id = auth.uid() AND status = 'pending');
CREATE POLICY "Respond to invitation" ON public.friend_requests FOR UPDATE TO authenticated USING(recipient_id = auth.uid() AND status = 'pending') WITH CHECK(recipient_id = auth.uid() AND status IN ('accepted','declined'));
CREATE POLICY "Remove own friendship" ON public.friend_requests FOR DELETE TO authenticated USING(auth.uid() IN (sender_id,recipient_id));
CREATE POLICY "Read member avatars" ON storage.objects FOR SELECT TO authenticated USING(bucket_id = 'profile-avatars');
CREATE POLICY "Upload own avatar" ON storage.objects FOR INSERT TO authenticated WITH CHECK(bucket_id = 'profile-avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
CREATE POLICY "Delete own avatar" ON storage.objects FOR DELETE TO authenticated USING(bucket_id = 'profile-avatars' AND (storage.foldername(name))[1] = auth.uid()::text);
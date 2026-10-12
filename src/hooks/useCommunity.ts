import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/hooks/useAuth';
import { toast } from 'sonner';

export function useCommunity() {
  const { user } = useAuth();
  const client = useQueryClient();
  const query = useQuery({
    queryKey: ['community', user?.id], enabled: !!user,
    queryFn: async () => {
      const [profiles, follows, requests] = await Promise.all([
        supabase.from('community_profiles').select('*').order('username').limit(200),
        supabase.from('profile_follows').select('*'),
        supabase.from('friend_requests').select('*'),
      ]);
      if (profiles.error) throw profiles.error;
      if (follows.error) throw follows.error;
      if (requests.error) throw requests.error;
      const members = await Promise.all((profiles.data ?? []).map(async profile => {
        if (!profile.avatar_path) return { ...profile, avatarUrl: null };
        const { data } = await supabase.storage.from('profile-avatars').createSignedUrl(profile.avatar_path, 3600);
        return { ...profile, avatarUrl: data?.signedUrl ?? null };
      }));
      return { members, follows: follows.data ?? [], requests: requests.data ?? [] };
    }, staleTime: 30_000,
  });
  const mutation = useMutation({
    mutationFn: async (action: () => Promise<void>) => action(),
    onSuccess: () => client.invalidateQueries({ queryKey: ['community'] }),
    onError: (error: Error) => toast.error(error.message || 'Could not save. Please try again.'),
  });
  const saveProfile = async (values: { username: string; display_name: string; bio: string }, file?: File) => {
    if (!user) throw new Error('Sign in to edit your profile.');
    let avatar_path = query.data?.members.find(p => p.id === user.id)?.avatar_path ?? null;
    let uploaded: string | null = null;
    if (file) {
      if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024) {
        throw new Error('Choose a PNG, JPEG or WebP image under 5 MB.');
      }
      const path = `${user.id}/${crypto.randomUUID()}.${file.type.split('/')[1]}`;
      const { error } = await supabase.storage.from('profile-avatars').upload(path, file, { contentType: file.type });
      if (error) throw error;
      uploaded = path;
      avatar_path = path;
    }
    const { error } = await supabase.from('community_profiles').upsert({ id: user.id, ...values, avatar_path });
    if (error) {
      if (uploaded) await supabase.storage.from('profile-avatars').remove([uploaded]);
      throw new Error(error.code === '23505' ? 'That username is already taken.' : error.message);
    }
    const oldPath = query.data?.members.find(p => p.id === user.id)?.avatar_path;
    if (uploaded && oldPath) await supabase.storage.from('profile-avatars').remove([oldPath]);
    toast.success('Profile saved');
  };
  return { user, ...query, mutation, saveProfile };
}
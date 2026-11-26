import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Camera, Check, Copy, Loader2, Search, UserPlus, Users, X, Pencil, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { PageHeader } from '@/components/PageHeader';
import { ShareModal } from '@/components/sharing/ShareModal';
import { useCommunity } from '@/hooks/useCommunity';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

export default function Profile() {
  const { username: routeUsername } = useParams();
  const { user, data, isLoading, error, refetch, mutation, saveProfile } = useCommunity();
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState('');
  const [name, setName] = useState('');
  const [bio, setBio] = useState('');
  const [file, setFile] = useState<File>();
  const [preview, setPreview] = useState<string>();
  const [search, setSearch] = useState('');
  const me = data?.members.find(p => p.id === user?.id);
  const profile = routeUsername ? data?.members.find(p => p.username === routeUsername) : me;
  const own = !routeUsername || profile?.id === user?.id;
  useEffect(() => { setUsername(me?.username ?? ''); setName(me?.display_name ?? ''); setBio(me?.bio ?? ''); }, [me?.username, me?.display_name, me?.bio]);
  useEffect(() => { if (!file) { setPreview(undefined); return; } const url = URL.createObjectURL(file); setPreview(url); return () => URL.revokeObjectURL(url); }, [file]);
  const run = (action: () => Promise<void>) => mutation.mutate(action);
  const follow = (id: string) => run(async () => {
    if (!user || !me) throw new Error('Save your profile before following people.');
    const existing = data?.follows.some(f => f.follower_id === user.id && f.following_id === id);
    const result = existing ? await supabase.from('profile_follows').delete().eq('follower_id', user.id).eq('following_id', id)
      : await supabase.from('profile_follows').insert({ follower_id: user.id, following_id: id });
    if (result.error) throw result.error;
  });
  const invite = (id: string) => run(async () => {
    if (!user || !me) throw new Error('Save your profile before inviting friends.');
    const old = data?.requests.find(r => r.status === 'declined' && [r.sender_id, r.recipient_id].includes(id));
    if (old) { const del = await supabase.from('friend_requests').delete().eq('id', old.id); if (del.error) throw del.error; }
    const { error } = await supabase.from('friend_requests').insert({ sender_id: user.id, recipient_id: id });
    if (error) throw error;
    toast.success('Friend invitation sent');
  });
  const respond = (id: string, status: 'accepted' | 'declined') => run(async () => {
    const { error } = await supabase.from('friend_requests').update({ status }).eq('id', id);
    if (error) throw error;
  });
  const copyInvite = async () => {
    try { await navigator.clipboard.writeText(`${window.location.origin}/profile${me ? `/${me.username}` : ''}`); toast.success('Profile link copied'); }
    catch { toast.error('Could not copy the link.'); }
  };
  if (isLoading) return <div className="py-24 flex justify-center"><Loader2 className="h-6 w-6 animate-spin text-primary" aria-label="Loading profile" /></div>;
  if (error) return <div className="py-16 space-y-4"><p className="text-destructive">Your profile could not load.</p><Button onClick={() => refetch()}>Try again</Button></div>;
  if (routeUsername && !profile) return <div className="py-16"><h1 className="text-2xl font-bold">Profile not found</h1><Button asChild variant="link"><Link to="/profile">My profile</Link></Button></div>;
  const display = profile?.display_name || profile?.username || 'Your profile';
  const followers = data?.follows.filter(f => f.following_id === profile?.id).length ?? 0;
  const following = data?.follows.filter(f => f.follower_id === profile?.id).length ?? 0;
  const incoming = data?.requests.filter(r => r.recipient_id === user?.id && r.status === 'pending') ?? [];
  const friends = data?.requests.filter(r => r.status === 'accepted') ?? [];
  return <div className="space-y-7 pb-8">
    <PageHeader title="Profile" subtitle="Your trading identity" icon={Users} primaryAction={own ? <Button size="sm" variant="outline" onClick={() => setEditing(!editing)}><Pencil className="h-4 w-4 mr-2" />Edit profile</Button> : undefined} />
    <section className="profile-banner flex flex-wrap items-center gap-6 py-8 px-2 border-b border-border">
      <Avatar className="h-24 w-24 border-2 border-primary/30"><AvatarImage src={own && preview ? preview : profile?.avatarUrl ?? undefined} /><AvatarFallback className="bg-primary/10 text-primary text-3xl font-bold">{display.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar>
      <div className="flex-1 min-w-0"><h1 className="text-3xl font-bold break-words">{display}</h1><p className="text-primary font-semibold mt-1">{profile ? `@${profile.username}` : 'Choose your username'}</p>{profile?.bio && <p className="mt-3 text-sm max-w-xl break-words">{profile.bio}</p>}<div className="flex gap-5 mt-4 text-sm"><span><strong>{followers}</strong> followers</span><span><strong>{following}</strong> following</span>{own && <span><strong>{friends.length}</strong> friends</span>}</div></div>
      {own ? <div className="flex gap-2"><Button variant="outline" size="icon" aria-label="Copy profile link" title="Copy profile link" onClick={copyInvite}><Copy className="h-4 w-4" /></Button><ShareModal resourceType="journal" defaultTitle="My trading journal" trigger={<Button variant="outline"><Share2 className="h-4 w-4 mr-2" />Share journal</Button>} /></div> : profile && <Button disabled={mutation.isPending || !me} onClick={() => follow(profile.id)}>{data?.follows.some(f => f.follower_id === user?.id && f.following_id === profile.id) ? 'Following' : 'Follow'}</Button>}
    </section>
    {own && (editing || !me) && <Card className="p-6 space-y-5 max-w-2xl">
      <h2 className="text-xl font-bold">Edit profile</h2>
      <div className="flex items-center gap-4"><Button variant="outline" asChild><label className="cursor-pointer"><Camera className="h-4 w-4 mr-2" />Upload photo<input aria-label="Profile photo" type="file" className="sr-only" accept="image/png,image/jpeg,image/webp" onChange={e => setFile(e.target.files?.[0])} /></label></Button>{file && <span className="text-sm text-muted-foreground truncate">{file.name}</span>}</div>
      <div className="grid sm:grid-cols-2 gap-4"><div className="space-y-2"><Label htmlFor="username">Username</Label><Input id="username" value={username} maxLength={24} onChange={e => setUsername(e.target.value.toLowerCase())} placeholder="your_username" /><p className="text-xs text-muted-foreground">3–24 letters, numbers or underscores</p></div><div className="space-y-2"><Label htmlFor="display-name">Display name</Label><Input id="display-name" maxLength={60} value={name} onChange={e => setName(e.target.value)} /></div></div>
      <div className="space-y-2"><Label htmlFor="bio">Bio</Label><Textarea id="bio" maxLength={240} value={bio} onChange={e => setBio(e.target.value)} /></div>
      <div className="flex gap-2"><Button disabled={mutation.isPending || !/^[a-z0-9_]{3,24}$/.test(username)} onClick={() => run(async () => { await saveProfile({ username, display_name: name.trim(), bio: bio.trim() }, file); setEditing(false); setFile(undefined); })}>{mutation.isPending && <Loader2 className="h-4 w-4 animate-spin mr-2" />}Save profile</Button>{me && <Button variant="ghost" onClick={() => { setEditing(false); setFile(undefined); setUsername(me.username); setName(me.display_name); setBio(me.bio); }}>Cancel</Button>}</div>
    </Card>}
    {own && incoming.length > 0 && <section className="space-y-3"><h2 className="text-xl font-bold">Friend invitations</h2>{incoming.map(request => { const sender = data?.members.find(p => p.id === request.sender_id); return <Card key={request.id} className="p-4 flex items-center gap-3"><Link to={`/profile/${sender?.username}`} className="font-semibold flex-1">@{sender?.username}</Link><Button size="icon" aria-label="Accept invitation" disabled={mutation.isPending} onClick={() => respond(request.id, 'accepted')}><Check className="h-4 w-4" /></Button><Button size="icon" variant="outline" aria-label="Decline invitation" disabled={mutation.isPending} onClick={() => respond(request.id, 'declined')}><X className="h-4 w-4" /></Button></Card>; })}</section>}
    {own && <section className="space-y-4"><div className="flex items-center justify-between gap-4 flex-wrap"><h2 className="text-xl font-bold">People</h2><div className="relative"><Search className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" /><Input aria-label="Search people" placeholder="Search usernames" className="pl-9" value={search} onChange={e => setSearch(e.target.value)} /></div></div>
      <div className="grid sm:grid-cols-2 xl:grid-cols-3 gap-4">{data?.members.filter(p => p.id !== user?.id && `${p.username} ${p.display_name}`.toLowerCase().includes(search.toLowerCase())).map(member => {
        const isFollowing = data.follows.some(f => f.follower_id === user?.id && f.following_id === member.id);
        const request = data.requests.find(r => r.sender_id === member.id || r.recipient_id === member.id);
        return <Card key={member.id} className="p-5 space-y-4"><Link to={`/profile/${member.username}`} className="flex items-center gap-3"><Avatar><AvatarImage src={member.avatarUrl ?? undefined} /><AvatarFallback>{member.username.slice(0, 2).toUpperCase()}</AvatarFallback></Avatar><div className="min-w-0"><p className="font-bold truncate">{member.display_name || member.username}</p><p className="text-sm text-primary truncate">@{member.username}</p></div></Link><div className="flex gap-2"><Button size="sm" variant={isFollowing ? 'secondary' : 'default'} disabled={!me || mutation.isPending} onClick={() => follow(member.id)}>{isFollowing ? 'Following' : 'Follow'}</Button>{request ? request.status === 'pending' && request.sender_id === user?.id ? <Button size="sm" variant="outline" disabled={mutation.isPending} onClick={() => run(async () => { const { error } = await supabase.from('friend_requests').delete().eq('id', request.id); if (error) throw error; })}>Cancel invitation</Button> : (request.status === 'declined' ? <Button variant="outline" size="sm" disabled={mutation.isPending} onClick={() => invite(member.id)}><UserPlus className="h-3.5 w-3.5 mr-2" />Invite again</Button> : <span className="text-xs text-muted-foreground self-center">{request.status === 'accepted' ? 'Friends' : 'Invitation received'}</span>) : <Button variant="outline" size="sm" disabled={!me || mutation.isPending} onClick={() => invite(member.id)}><UserPlus className="h-3.5 w-3.5 mr-2" />Invite</Button>}</div></Card>;
      })}</div>{data?.members.filter(p => p.id !== user?.id).length === 0 && <p className="text-muted-foreground text-sm py-8">No other profiles yet.</p>}
    </section>}
  </div>;
}
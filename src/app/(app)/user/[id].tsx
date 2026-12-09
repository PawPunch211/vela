import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Button, Card, Header, Screen, Text } from '@/components';
import { ModerationSheet } from '@/features/community/ModerationSheet';
import { PostCard } from '@/features/community/PostCard';
import { usePosts } from '@/features/community/usePosts';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import type { Profile } from '@/lib/types';
import { colors, fonts } from '@/theme';

type Stats = { followers: number; following: number; posts: number } | null;

export default function UserProfile() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const myId = session!.user.id;
  const [profile, setProfile] = useState<Profile | null>(null);
  const [stats, setStats] = useState<Stats>(null);
  const [follow, setFollow] = useState<'none' | 'pending' | 'accepted'>('none');
  const [menu, setMenu] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { posts, liked, load } = usePosts(myId);

  const loadAll = useCallback(async () => {
    const [{ data: p }, { data: s }, { data: f }] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', id).maybeSingle(),
      supabase.rpc('profile_stats', { p_user: id }),
      supabase.from('follows').select('status').eq('follower_id', myId).eq('following_id', id).maybeSingle(),
    ]);
    setProfile(p as Profile | null);
    setStats(s as Stats);
    setFollow((f?.status as 'pending' | 'accepted') ?? 'none');
    setLoaded(true);
    load({ userId: id });
  }, [id, myId, load]);

  useFocusEffect(useCallback(() => {
    if (id === myId) router.replace('/profile');
    else loadAll();
  }, [id, myId, loadAll]));

  if (!profile) {
    return (
      <Screen>
        <Header />
        {loaded ? <Text center>Dit profiel is niet beschikbaar.</Text> : <ActivityIndicator color={colors.chocolate} />}
      </Screen>
    );
  }

  const toggleFollow = async () => {
    if (follow === 'none') await supabase.from('follows').insert({ follower_id: myId, following_id: id });
    else await supabase.from('follows').delete().eq('follower_id', myId).eq('following_id', id);
    loadAll();
  };

  const name = profile.display_name || profile.username || '';
  const canSee = !profile.is_private || follow === 'accepted';

  return (
    <Screen>
      <Header
        right={
          <Pressable onPress={() => setMenu(true)} hitSlop={12} accessibilityRole="button" accessibilityLabel="Melden of blokkeren">
            <Ionicons name="ellipsis-horizontal" size={22} color={colors.chocolate} />
          </Pressable>
        }
      />
      <View style={styles.head}>
        <View style={styles.avatar}><Text style={{ fontFamily: fonts.serif, fontSize: 36 }}>{name.charAt(0).toUpperCase()}</Text></View>
        <Text variant="h1">{name}</Text>
        <Text variant="small">@{profile.username}{profile.is_private ? ' · privé' : ''}</Text>
        {profile.bio ? <Text center style={{ marginTop: 6 }}>{profile.bio}</Text> : null}
        {stats ? (
          <View style={styles.stats}>
            <Stat n={stats.posts} label="posts" />
            <Stat n={stats.followers} label="volgers" />
            <Stat n={stats.following} label="volgend" />
          </View>
        ) : null}
        <Button
          title={follow === 'accepted' ? 'Volgend' : follow === 'pending' ? 'Verzoek verstuurd' : profile.is_private ? 'Volgverzoek sturen' : 'Volgen'}
          variant={follow === 'none' ? 'primary' : 'ghost'}
          onPress={toggleFollow}
          style={{ alignSelf: 'stretch', marginTop: 8 }}
        />
      </View>

      {canSee ? (
        <View style={{ gap: 20, marginTop: 24 }}>
          {posts.map((p) => <PostCard key={p.id} post={p} liked={liked.has(p.id)} myId={myId} onChanged={loadAll} />)}
          {posts.length === 0 ? <Text variant="small" center>Nog geen posts.</Text> : null}
        </View>
      ) : (
        <Card tone="sand" style={{ marginTop: 24, alignItems: 'center', gap: 8 }}>
          <Ionicons name="lock-closed-outline" size={24} color={colors.chocolate} />
          <Text center>Dit profiel is privé. Volg {name} om de posts te zien.</Text>
        </Card>
      )}

      <ModerationSheet
        visible={menu}
        onClose={() => setMenu(false)}
        target={{ type: 'user', id: profile.id, userId: profile.id, username: profile.username }}
        onBlocked={() => router.back()}
      />
    </Screen>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <View style={{ alignItems: 'center', flex: 1 }}>
      <Text variant="h2">{n}</Text>
      <Text variant="small">{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  head: { alignItems: 'center', gap: 4, marginTop: 8 },
  avatar: { width: 84, height: 84, borderRadius: 42, backgroundColor: colors.champagne, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  stats: { flexDirection: 'row', alignSelf: 'stretch', marginTop: 16, marginBottom: 8 },
});

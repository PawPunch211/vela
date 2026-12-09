import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Button, Chip, EmptyState, Header, Screen, Text } from '@/components';
import { PostCard } from '@/features/community/PostCard';
import { usePosts } from '@/features/community/usePosts';
import { useAuth } from '@/lib/auth';
import { colors, shadow } from '@/theme';

export default function Community() {
  const { session } = useAuth();
  const myId = session!.user.id;
  const [tab, setTab] = useState<'all' | 'following'>('all');
  const { posts, liked, loading, load } = usePosts(myId);

  const reload = useCallback(() => load({ following: tab === 'following' }), [load, tab]);
  useFocusEffect(useCallback(() => { reload(); }, [reload]));

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <Header title="Community" />
        <Text variant="display">Inspiratie</Text>
        <View style={{ flexDirection: 'row', gap: 8, marginTop: 16, marginBottom: 16 }}>
          <Chip label="Ontdek" selected={tab === 'all'} onPress={() => setTab('all')} />
          <Chip label="Volgend" selected={tab === 'following'} onPress={() => setTab('following')} />
        </View>
        {loading ? (
          <ActivityIndicator color={colors.chocolate} style={{ marginTop: 40 }} />
        ) : posts.length === 0 ? (
          <EmptyState
            icon="images-outline"
            title={tab === 'following' ? 'Nog niemand gevolgd' : 'Nog geen posts'}
            text={tab === 'following' ? 'Volg mensen via hun profiel om hun outfits hier te zien.' : 'Deel als eerste een outfit!'}
          >
            <Button title="Outfit delen" onPress={() => router.push('/community/new')} />
          </EmptyState>
        ) : (
          <View style={{ gap: 20 }}>
            {posts.map((p) => <PostCard key={p.id} post={p} liked={liked.has(p.id)} myId={myId} onChanged={reload} />)}
          </View>
        )}
      </Screen>
      <Pressable onPress={() => router.push('/community/new')} style={styles.fab} accessibilityRole="button" accessibilityLabel="Outfit delen">
        <Ionicons name="add" size={28} color={colors.ivory} />
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  fab: { position: 'absolute', right: 20, bottom: 32, width: 56, height: 56, borderRadius: 28, backgroundColor: colors.chocolate, alignItems: 'center', justifyContent: 'center', ...shadow },
});

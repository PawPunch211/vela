import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { StorageImage, Text } from '@/components';
import { confirm } from '@/lib/confirm';
import { supabase } from '@/lib/supabase';
import type { Post } from '@/lib/types';
import { colors, fonts, radius, shadow } from '@/theme';
import { ModerationSheet } from './ModerationSheet';

type Props = { post: Post; liked: boolean; myId: string; onChanged: () => void };

export function PostCard({ post, liked: initialLiked, myId, onChanged }: Props) {
  const [liked, setLiked] = useState(initialLiked);
  const [count, setCount] = useState(post.like_count);
  const [menu, setMenu] = useState(false);
  const mine = post.user_id === myId;

  const toggleLike = async () => {
    const next = !liked;
    setLiked(next);
    setCount((c) => c + (next ? 1 : -1));
    const { error } = next
      ? await supabase.from('likes').insert({ post_id: post.id })
      : await supabase.from('likes').delete().eq('post_id', post.id).eq('user_id', myId);
    if (error) {
      setLiked(!next);
      setCount((c) => c + (next ? -1 : 1));
    }
  };

  const remove = async () => {
    if (!(await confirm('Post verwijderen?', 'Je post wordt verwijderd.', 'Verwijderen', true))) return;
    await supabase.from('posts').delete().eq('id', post.id);
    await supabase.storage.from('posts').remove([post.image_path]);
    onChanged();
  };

  const name = post.author?.display_name || post.author?.username || '';

  return (
    <View style={styles.card}>
      <View style={styles.head}>
        <Pressable style={styles.author} onPress={() => router.push({ pathname: '/user/[id]', params: { id: post.user_id } })} accessibilityRole="link">
          <View style={styles.avatar}><Text style={{ fontFamily: fonts.serif, fontSize: 18 }}>{name.charAt(0).toUpperCase()}</Text></View>
          <View>
            <Text style={{ fontFamily: fonts.sansSemiBold }}>{name}</Text>
            <Text variant="small" style={{ fontSize: 11 }}>@{post.author?.username}</Text>
          </View>
        </Pressable>
        <Pressable onPress={mine ? remove : () => setMenu(true)} hitSlop={12} accessibilityRole="button" accessibilityLabel={mine ? 'Verwijderen' : 'Melden of blokkeren'}>
          <Ionicons name={mine ? 'trash-outline' : 'ellipsis-horizontal'} size={20} color={colors.taupe} />
        </Pressable>
      </View>
      <StorageImage bucket="posts" path={post.image_path} style={styles.image} />
      <View style={styles.footer}>
        <Pressable onPress={toggleLike} style={styles.like} hitSlop={8} accessibilityRole="button" accessibilityLabel={liked ? 'Vind ik niet meer leuk' : 'Vind ik leuk'}>
          <Ionicons name={liked ? 'heart' : 'heart-outline'} size={24} color={liked ? colors.danger : colors.chocolate} />
          <Text style={{ fontFamily: fonts.sansSemiBold }}>{count}</Text>
        </Pressable>
        {post.outfit_id ? (
          <Pressable onPress={() => router.push({ pathname: '/outfit/[id]', params: { id: post.outfit_id! } })} hitSlop={8}>
            <Text style={{ fontFamily: fonts.sansSemiBold, textDecorationLine: 'underline' }}>Bekijk outfit</Text>
          </Pressable>
        ) : null}
      </View>
      {post.caption ? <Text style={{ paddingHorizontal: 16, paddingBottom: 16 }}>{post.caption}</Text> : null}
      <ModerationSheet
        visible={menu}
        onClose={() => setMenu(false)}
        target={{ type: 'post', id: post.id, userId: post.user_id, username: post.author?.username }}
        onBlocked={onChanged}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, backgroundColor: colors.white, overflow: 'hidden', ...shadow },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 12 },
  author: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  avatar: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.champagne, alignItems: 'center', justifyContent: 'center' },
  image: { width: '100%', aspectRatio: 0.8 },
  footer: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: 14 },
  like: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});

import { useCallback, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { POST_SELECT, type Post } from '@/lib/types';

/** Loads posts (RLS already hides private/blocked/hidden ones) plus which ones I liked. */
export function usePosts(myId: string) {
  const [posts, setPosts] = useState<Post[]>([]);
  const [liked, setLiked] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);

  const load = useCallback(async (filter: { following?: boolean; userId?: string } = {}) => {
    setLoading(true);
    let q = supabase.from('posts').select(POST_SELECT).eq('is_hidden', false).order('created_at', { ascending: false }).limit(50);
    if (filter.userId) q = q.eq('user_id', filter.userId);
    if (filter.following) {
      const { data: f } = await supabase.from('follows').select('following_id').eq('follower_id', myId).eq('status', 'accepted');
      const ids = (f ?? []).map((r) => r.following_id as string);
      if (!ids.length) {
        setPosts([]);
        setLoading(false);
        return;
      }
      q = q.in('user_id', ids);
    }
    const { data } = await q;
    const list = (data as Post[]) ?? [];
    setPosts(list);
    if (list.length) {
      const { data: l } = await supabase.from('likes').select('post_id').eq('user_id', myId).in('post_id', list.map((p) => p.id));
      setLiked(new Set((l ?? []).map((r) => r.post_id as string)));
    }
    setLoading(false);
  }, [myId]);

  return { posts, liked, loading, load };
}

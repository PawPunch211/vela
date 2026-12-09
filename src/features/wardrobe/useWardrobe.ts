import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { supabase } from '@/lib/supabase';
import type { WardrobeItem } from '@/lib/types';

/** Loads the signed-in user's wardrobe (RLS only returns their own items). Reloads on focus. */
export function useWardrobe() {
  const [items, setItems] = useState<WardrobeItem[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data } = await supabase.from('wardrobe_items').select('*').order('created_at', { ascending: false });
    setItems((data as WardrobeItem[]) ?? []);
    setLoading(false);
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );

  return { items, loading, reload: load };
}

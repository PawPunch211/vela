import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { View } from 'react-native';
import { Button, Chip, EmptyState, Header, Screen, Text } from '@/components';
import { OutfitCard } from '@/features/outfits/OutfitCard';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { OUTFIT_SELECT, type Outfit } from '@/lib/types';

export default function Outfits() {
  const { session } = useAuth();
  const [savedOnly, setSavedOnly] = useState(true);
  const [outfits, setOutfits] = useState<Outfit[]>([]);

  const load = useCallback(async () => {
    let q = supabase.from('outfits').select(OUTFIT_SELECT).eq('user_id', session!.user.id).order('created_at', { ascending: false }).limit(60);
    if (savedOnly) q = q.eq('saved', true);
    const { data } = await q;
    setOutfits((data as Outfit[]) ?? []);
  }, [session, savedOnly]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  return (
    <Screen>
      <Header title="Outfits" />
      <Text variant="display">Mijn outfits</Text>
      <View style={{ flexDirection: 'row', gap: 8, marginVertical: 16 }}>
        <Chip label="Bewaard" selected={savedOnly} onPress={() => setSavedOnly(true)} />
        <Chip label="Alles" selected={!savedOnly} onPress={() => setSavedOnly(false)} />
      </View>
      {outfits.length === 0 ? (
        <EmptyState icon="bookmark-outline" title={savedOnly ? 'Nog niets bewaard' : 'Nog geen outfits'} text="Tik op het bladwijzer-icoon bij een outfit om hem te bewaren.">
          <Button title="Naar Style Studio" onPress={() => router.push('/create')} />
        </EmptyState>
      ) : (
        <View style={{ gap: 16 }}>
          {outfits.map((o) => <OutfitCard key={o.id} outfit={o} onPress={() => router.push({ pathname: '/outfit/[id]', params: { id: o.id } })} />)}
        </View>
      )}
    </Screen>
  );
}

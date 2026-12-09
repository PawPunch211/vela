import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Button, Header, ProductCard, Screen, StorageImage, Text } from '@/components';
import { CATEGORY_LABELS } from '@/constants/wardrobe';
import { useAuth } from '@/lib/auth';
import { confirm } from '@/lib/confirm';
import { supabase } from '@/lib/supabase';
import { OUTFIT_SELECT, type Outfit } from '@/lib/types';
import { colors, radius, shadow } from '@/theme';

export default function OutfitDetail() {
  const { id, challenge } = useLocalSearchParams<{ id: string; challenge?: string }>();
  const { session } = useAuth();
  const [outfit, setOutfit] = useState<Outfit | null>(null);
  const [loaded, setLoaded] = useState(false);

  const load = useCallback(async () => {
    const { data } = await supabase.from('outfits').select(OUTFIT_SELECT).eq('id', id).maybeSingle();
    setOutfit(data as Outfit | null);
    setLoaded(true);
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!outfit) {
    return (
      <Screen>
        <Header />
        {loaded ? <Text center>Deze outfit bestaat niet (meer).</Text> : <ActivityIndicator color={colors.chocolate} />}
      </Screen>
    );
  }

  const mine = outfit.user_id === session?.user.id;
  const items = [...(outfit.outfit_items ?? [])].sort((a, b) => a.position - b.position);
  const own = items.filter((i) => i.wardrobe_item);
  const products = items.filter((i) => i.product);

  const toggleSave = async () => {
    await supabase.from('outfits').update({ saved: !outfit.saved }).eq('id', outfit.id);
    load();
  };

  const wearToday = async () => {
    await supabase.from('wear_logs').insert(own.map((i) => ({ item_id: i.wardrobe_item!.id })));
    await confirm('Genoteerd', 'Alle items uit je kast in deze outfit staan op "vandaag gedragen".');
  };

  const remove = async () => {
    if (!(await confirm('Outfit verwijderen?', 'Deze outfit wordt verwijderd.', 'Verwijderen', true))) return;
    await supabase.from('outfits').delete().eq('id', outfit.id);
    router.back();
  };

  return (
    <Screen>
      <Header
        right={mine ? (
          <Pressable onPress={toggleSave} hitSlop={10} accessibilityRole="button" accessibilityLabel={outfit.saved ? 'Niet meer bewaren' : 'Bewaren'}>
            <Ionicons name={outfit.saved ? 'bookmark' : 'bookmark-outline'} size={24} color={colors.chocolate} />
          </Pressable>
        ) : undefined}
      />
      <Text variant="label">{[outfit.style, outfit.occasion].filter(Boolean).join(' · ') || 'Outfit'}</Text>
      <Text variant="display" style={{ marginTop: 6 }}>{outfit.title}</Text>
      {outfit.description ? <Text color={colors.muted} style={{ marginTop: 10 }}>{outfit.description}</Text> : null}

      {own.length ? (
        <>
          <Text variant="h2" style={styles.section}>Uit je kast</Text>
          <View style={{ gap: 12 }}>
            {own.map((i) => (
              <Pressable
                key={i.id}
                onPress={() => mine && router.push({ pathname: '/wardrobe/[id]', params: { id: i.wardrobe_item!.id } })}
                style={styles.ownRow}
              >
                <StorageImage bucket="wardrobe" path={i.wardrobe_item!.image_path} style={styles.ownImage} />
                <View style={{ flex: 1, gap: 4 }}>
                  <Text variant="label">{i.wardrobe_item!.category ? CATEGORY_LABELS[i.wardrobe_item!.category] : i.slot}</Text>
                  <Text style={{ fontSize: 16 }}>{i.wardrobe_item!.name ?? 'Kledingstuk'}</Text>
                  {i.note ? <Text variant="small">{i.note}</Text> : null}
                </View>
              </Pressable>
            ))}
          </View>
        </>
      ) : null}

      {products.length ? (
        <>
          <Text variant="h2" style={styles.section}>Maak de look compleet</Text>
          <View style={styles.productGrid}>
            {products.map((i) => (
              <View key={i.id} style={{ width: '48%', gap: 6 }}>
                <ProductCard product={i.product!} />
                {i.note ? <Text variant="small">{i.note}</Text> : null}
              </View>
            ))}
          </View>
          <Text variant="small" style={{ marginTop: 10 }}>Links naar webshops kunnen affiliatelinks zijn. Prijzen kunnen wijzigen.</Text>
        </>
      ) : null}

      {mine ? (
        <View style={{ gap: 12, marginTop: 32 }}>
          {own.length ? <Button title="Ik draag dit vandaag" onPress={wearToday} /> : null}
          <Button
            title={challenge ? 'Doe mee aan de challenge' : 'Deel in de community'}
            variant={challenge ? 'primary' : 'secondary'}
            onPress={() => router.push({ pathname: '/community/new', params: challenge ? { outfit: outfit.id, challenge } : { outfit: outfit.id } })}
          />
          <Button title="Verwijderen" variant="danger" onPress={remove} />
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 32, marginBottom: 14 },
  ownRow: { flexDirection: 'row', gap: 14, alignItems: 'center', padding: 10, borderRadius: radius.md, backgroundColor: colors.white, ...shadow },
  ownImage: { width: 76, height: 92, borderRadius: radius.sm },
  productGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, justifyContent: 'space-between' },
});

import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { Button, Card, Chip, Screen, StorageImage, Text } from '@/components';
import { BUDGETS, OCCASIONS, STYLES } from '@/constants/options';
import { OutfitCard } from '@/features/outfits/OutfitCard';
import { useWardrobe } from '@/features/wardrobe/useWardrobe';
import { useAuth } from '@/lib/auth';
import { pickImage, uploadImage } from '@/lib/storage';
import { callFunction, supabase } from '@/lib/supabase';
import { OUTFIT_SELECT, type Budget, type Outfit } from '@/lib/types';
import { colors, fonts, radius } from '@/theme';

export default function StyleStudio() {
  const params = useLocalSearchParams<{ item?: string; style?: string; challenge?: string }>();
  const { session, styleProfile } = useAuth();
  const { items, reload } = useWardrobe();
  const [itemId, setItemId] = useState<string | null>(params.item ?? null);
  const [style, setStyle] = useState<string | null>(params.style ?? styleProfile?.styles[0] ?? null);
  const [occasion, setOccasion] = useState<string | null>(null);
  const [budget, setBudget] = useState<Budget>(styleProfile?.budget ?? 'medium');
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [outfits, setOutfits] = useState<Outfit[]>([]);
  const [noProducts, setNoProducts] = useState(false);

  // The tab stays mounted, so follow new params (e.g. "Style dit item") during render.
  const paramKey = `${params.item ?? ''}|${params.style ?? ''}`;
  const [seenParams, setSeenParams] = useState(paramKey);
  if (paramKey !== seenParams) {
    setSeenParams(paramKey);
    if (params.item) setItemId(params.item);
    if (params.style) setStyle(params.style);
  }

  const uploadNew = async () => {
    setError(null);
    try {
      const uri = await pickImage('library');
      if (!uri || !session) return;
      setBusy('Foto uploaden…');
      const path = await uploadImage('wardrobe', session.user.id, uri);
      const { data, error: err } = await supabase.from('wardrobe_items').insert({ image_path: path }).select('id').single();
      if (err) throw new Error(err.message);
      setBusy('De AI bekijkt je kledingstuk…');
      await callFunction('analyze-clothing', { item_id: data.id }).catch(() => {});
      await reload();
      setItemId(data.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  const generate = async () => {
    setError(null);
    setOutfits([]);
    setBusy('Je stylist stelt 3 outfits samen…');
    try {
      const res = await callFunction<{ outfit_ids: string[]; products_available: boolean }>('style-studio', {
        mode: 'studio', item_id: itemId ?? undefined, style, occasion, budget,
      });
      const { data } = await supabase.from('outfits').select(OUTFIT_SELECT).in('id', res.outfit_ids);
      setOutfits((data as Outfit[]) ?? []);
      setNoProducts(!res.products_available);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(null);
    }
  };

  return (
    <Screen>
      <View style={{ marginTop: 16, gap: 6 }}>
        <Text variant="label">Create</Text>
        <Text variant="display">Style Studio</Text>
        {params.challenge ? (
          <Card tone="champagne"><Text variant="small">Challenge: maak een look en deel hem om mee te doen.</Text></Card>
        ) : null}
        <Text color={colors.muted}>Kies een item, stijl, gelegenheid en budget. Wij maken 3 complete looks met jouw kleding en nieuwe items.</Text>
      </View>

      <Text variant="h3" style={styles.step}>1. Rond welk item? <Text variant="small">(optioneel)</Text></Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
        <Pressable onPress={uploadNew} style={[styles.thumb, styles.upload]} accessibilityRole="button" accessibilityLabel="Nieuwe foto uploaden">
          <Ionicons name="camera-outline" size={24} color={colors.chocolate} />
          <Text variant="small" style={{ fontSize: 11 }}>Upload</Text>
        </Pressable>
        {items.map((i) => (
          <Pressable
            key={i.id}
            onPress={() => setItemId(itemId === i.id ? null : i.id)}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: itemId === i.id }}
            accessibilityLabel={i.name ?? 'Kledingstuk'}
            style={[styles.thumb, itemId === i.id && styles.thumbSelected]}
          >
            <StorageImage bucket="wardrobe" path={i.image_path} style={StyleSheet.absoluteFill} />
          </Pressable>
        ))}
      </ScrollView>

      <Text variant="h3" style={styles.step}>2. Stijl</Text>
      <View style={styles.wrap}>
        {STYLES.map((s) => <Chip key={s} label={s} selected={style === s} onPress={() => setStyle(style === s ? null : s)} />)}
      </View>

      <Text variant="h3" style={styles.step}>3. Gelegenheid</Text>
      <View style={styles.wrap}>
        {OCCASIONS.map((o) => <Chip key={o} label={o} selected={occasion === o} onPress={() => setOccasion(occasion === o ? null : o)} />)}
      </View>

      <Text variant="h3" style={styles.step}>4. Budget voor nieuwe items</Text>
      <View style={styles.wrap}>
        {BUDGETS.map((b) => <Chip key={b.value} label={`${b.hint} ${b.label}`} selected={budget === b.value} onPress={() => setBudget(b.value)} />)}
      </View>

      {error ? <Text color={colors.danger} style={{ marginTop: 20 }}>{error}</Text> : null}
      <Button
        title={busy ?? 'Maak 3 outfits'}
        onPress={generate}
        loading={!!busy && !busy.includes('…')}
        disabled={!!busy}
        icon={busy ? undefined : <Ionicons name="sparkles" size={16} color={colors.ivory} />}
        style={{ marginTop: 28 }}
      />
      {busy ? (
        <Animated.View entering={FadeIn} style={styles.busy}>
          <Text variant="small" center>{busy} Dit duurt meestal 20–40 seconden.</Text>
        </Animated.View>
      ) : null}

      {outfits.length ? (
        <View style={{ marginTop: 32, gap: 16 }}>
          <Text variant="h2">Jouw looks</Text>
          {noProducts ? (
            <Card tone="sand">
              <Text variant="small">Er zijn nog geen webshopproducten gekoppeld, dus deze outfits komen helemaal uit je eigen kast.</Text>
            </Card>
          ) : null}
          {outfits.map((o, i) => (
            <Animated.View key={o.id} entering={FadeInUp.delay(i * 120)}>
              <OutfitCard outfit={o} onPress={() => router.push({ pathname: '/outfit/[id]', params: params.challenge ? { id: o.id, challenge: params.challenge } : { id: o.id } })} />
            </Animated.View>
          ))}
        </View>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  step: { marginTop: 28, marginBottom: 12, fontFamily: fonts.serifSemiBold },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: 76, height: 92, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.sand },
  thumbSelected: { borderWidth: 3, borderColor: colors.chocolate },
  upload: { alignItems: 'center', justifyContent: 'center', gap: 4, borderWidth: 1, borderColor: colors.taupe, borderStyle: 'dashed' },
  busy: { marginTop: 12 },
});

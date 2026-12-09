import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Button, Card, Chip, Header, Input, Screen, StorageImage, Text } from '@/components';
import { STYLES } from '@/constants/options';
import { CATEGORIES, CATEGORY_LABELS } from '@/constants/wardrobe';
import { toggle } from '@/features/style-profile/form';
import { confirm } from '@/lib/confirm';
import { callFunction, supabase } from '@/lib/supabase';
import type { WardrobeItem } from '@/lib/types';
import { colors, fonts, radius } from '@/theme';

export default function ItemDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const [item, setItem] = useState<WardrobeItem | null>(null);
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<Partial<WardrobeItem>>({});
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase.from('wardrobe_items').select('*').eq('id', id).maybeSingle();
    setItem(data as WardrobeItem | null);
    return data as WardrobeItem | null;
  }, [id]);

  // Poll while the AI is still analysing.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let tries = 0;
    const tick = async () => {
      const current = await load();
      if (current?.ai_status === 'pending' && tries++ < 20) timer = setTimeout(tick, 2500);
    };
    tick();
    return () => clearTimeout(timer);
  }, [load]);

  if (!item) {
    return (
      <Screen>
        <Header />
        <ActivityIndicator color={colors.chocolate} style={{ marginTop: 48 }} />
      </Screen>
    );
  }

  const wornToday = async () => {
    setBusy(true);
    await supabase.from('wear_logs').insert({ item_id: item.id });
    await load();
    setBusy(false);
    setMessage('Genoteerd: vandaag gedragen ✓');
  };

  const toggleFavorite = async () => {
    await supabase.from('wardrobe_items').update({ favorite: !item.favorite }).eq('id', item.id);
    load();
  };

  const startEdit = () => {
    setDraft({ name: item.name, category: item.category, colors: item.colors, material: item.material, brand: item.brand, styles: item.styles });
    setEditing(true);
  };

  const saveEdit = async () => {
    setBusy(true);
    await supabase.from('wardrobe_items').update({
      name: draft.name?.trim() || null,
      category: draft.category,
      colors: draft.colors,
      material: draft.material?.trim() || null,
      brand: draft.brand?.trim() || null,
      styles: draft.styles,
    }).eq('id', item.id);
    await load();
    setBusy(false);
    setEditing(false);
  };

  const retryAi = async () => {
    setMessage(null);
    setItem({ ...item, ai_status: 'pending' });
    try {
      await callFunction('analyze-clothing', { item_id: item.id });
    } catch (e) {
      setMessage((e as Error).message);
    }
    load();
  };

  const remove = async () => {
    if (!(await confirm('Item verwijderen?', 'Dit item verdwijnt uit je kledingkast en uit je outfits.', 'Verwijderen', true))) return;
    await supabase.from('wardrobe_items').delete().eq('id', item.id);
    await supabase.storage.from('wardrobe').remove([item.image_path]);
    router.back();
  };

  return (
    <Screen>
      <Header
        right={
          <Pressable onPress={toggleFavorite} hitSlop={10} accessibilityRole="button" accessibilityLabel="Favoriet">
            <Ionicons name={item.favorite ? 'heart' : 'heart-outline'} size={24} color={colors.chocolate} />
          </Pressable>
        }
      />
      <StorageImage bucket="wardrobe" path={item.image_path} style={styles.image} />

      {item.ai_status === 'pending' ? (
        <View style={styles.aiRow}>
          <ActivityIndicator color={colors.chocolate} />
          <Text variant="small">De AI bekijkt je kledingstuk…</Text>
        </View>
      ) : null}
      {item.ai_status === 'failed' ? (
        <Card tone="sand" style={{ marginTop: 16, gap: 10 }}>
          <Text>Herkennen is niet gelukt. Je kunt het opnieuw proberen of de gegevens zelf invullen.</Text>
          <Button title="Opnieuw herkennen" variant="secondary" onPress={retryAi} />
        </Card>
      ) : null}
      {item.ai_status === 'skipped' ? (
        <Text variant="small" style={{ marginTop: 12 }}>De AI zag geen kledingstuk op deze foto. Vul de gegevens zelf in.</Text>
      ) : null}

      {editing ? (
        <View style={{ gap: 16, marginTop: 20 }}>
          <Input label="Naam" value={draft.name ?? ''} onChangeText={(name) => setDraft({ ...draft, name })} />
          <Text variant="label">Categorie</Text>
          <View style={styles.wrap}>
            {CATEGORIES.map((c) => <Chip key={c} label={CATEGORY_LABELS[c]} selected={draft.category === c} onPress={() => setDraft({ ...draft, category: c })} />)}
          </View>
          <Input label="Kleuren (komma's ertussen)" value={(draft.colors ?? []).join(', ')} onChangeText={(t) => setDraft({ ...draft, colors: t.split(',').map((s) => s.trim()).filter(Boolean) })} />
          <Input label="Materiaal" value={draft.material ?? ''} onChangeText={(material) => setDraft({ ...draft, material })} />
          <Input label="Merk" value={draft.brand ?? ''} onChangeText={(brand) => setDraft({ ...draft, brand })} />
          <Text variant="label">Stijl</Text>
          <View style={styles.wrap}>
            {STYLES.map((s) => <Chip key={s} label={s} selected={(draft.styles ?? []).includes(s)} onPress={() => setDraft({ ...draft, styles: toggle(draft.styles ?? [], s) })} />)}
          </View>
          <Button title="Opslaan" onPress={saveEdit} loading={busy} />
          <Button title="Annuleren" variant="ghost" onPress={() => setEditing(false)} />
        </View>
      ) : (
        <>
          <View style={{ marginTop: 20, gap: 4 }}>
            {item.category ? <Text variant="label">{CATEGORY_LABELS[item.category]}{item.subcategory ? ` · ${item.subcategory}` : ''}</Text> : null}
            <Text variant="h1">{item.name ?? 'Nieuw item'}</Text>
            {item.brand ? <Text color={colors.muted}>{item.brand}</Text> : null}
          </View>

          <View style={styles.stats}>
            <Stat value={String(item.times_worn)} label="keer gedragen" />
            <Stat value={item.last_worn_at ? new Date(item.last_worn_at).toLocaleDateString('nl-NL', { day: 'numeric', month: 'short' }) : '—'} label="laatst gedragen" />
          </View>

          <View style={{ gap: 12 }}>
            <Detail label="Kleuren" values={item.colors} />
            <Detail label="Materiaal" values={item.material ? [item.material] : []} />
            <Detail label="Stijl" values={item.styles} />
            <Detail label="Seizoen" values={item.seasons} />
          </View>

          {message ? <Text style={{ marginTop: 16, fontFamily: fonts.sansMedium }}>{message}</Text> : null}
          <View style={{ gap: 12, marginTop: 24 }}>
            <Button title="Vandaag gedragen" onPress={wornToday} loading={busy} />
            <Button title="Style dit item" variant="secondary" onPress={() => router.push({ pathname: '/create', params: { item: item.id } })} />
            <Button title="Gegevens aanpassen" variant="ghost" onPress={startEdit} />
            <Button title="Verwijderen" variant="danger" onPress={remove} />
          </View>
        </>
      )}
    </Screen>
  );
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <View style={styles.stat}>
      <Text variant="h2">{value}</Text>
      <Text variant="small">{label}</Text>
    </View>
  );
}

function Detail({ label, values }: { label: string; values: string[] }) {
  if (!values.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text variant="label">{label}</Text>
      <View style={styles.wrap}>{values.map((v) => <Chip key={v} label={v} />)}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', aspectRatio: 0.9, borderRadius: radius.lg },
  aiRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginTop: 16 },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stats: { flexDirection: 'row', gap: 12, marginVertical: 20 },
  stat: { flex: 1, padding: 16, borderRadius: radius.md, backgroundColor: colors.sand, gap: 2 },
});

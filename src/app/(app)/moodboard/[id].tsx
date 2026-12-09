import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect, useLocalSearchParams } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Button, Chip, Header, Input, Screen, StorageImage, Text } from '@/components';
import { useWardrobe } from '@/features/wardrobe/useWardrobe';
import { useAuth } from '@/lib/auth';
import { confirm } from '@/lib/confirm';
import { pickImage, uploadImage } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { colors, fonts, radius } from '@/theme';

type Board = { id: string; title: string; theme: string | null; is_public: boolean };
type Item = { id: string; image_path: string | null; wardrobe_item: { image_path: string } | null; note: string | null };
const THEMES = { fashion: 'Mode', hair: 'Haar', makeup: 'Make-up', skincare: 'Skincare', lifestyle: 'Lifestyle' } as const;

export default function Moodboard() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { session } = useAuth();
  const { items: wardrobe } = useWardrobe();
  const [board, setBoard] = useState<Board | null>(null);
  const [items, setItems] = useState<Item[]>([]);
  const [title, setTitle] = useState('');
  const [picking, setPicking] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const [{ data: b }, { data: i }] = await Promise.all([
      supabase.from('moodboards').select('*').eq('id', id).maybeSingle(),
      supabase.from('moodboard_items').select('id, image_path, note, wardrobe_item:wardrobe_items(image_path)').eq('moodboard_id', id).order('created_at'),
    ]);
    setBoard(b as Board | null);
    setTitle((b as Board | null)?.title ?? '');
    setItems((i as unknown as Item[]) ?? []);
  }, [id]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  if (!board) return <Screen><Header /></Screen>;

  const save = async (patch: Partial<Board>) => {
    await supabase.from('moodboards').update(patch).eq('id', board.id);
    load();
  };

  const addPhoto = async () => {
    const uri = await pickImage('library').catch(() => null);
    if (!uri || !session) return;
    setBusy(true);
    const path = await uploadImage('moodboards', session.user.id, uri);
    await supabase.from('moodboard_items').insert({ moodboard_id: board.id, image_path: path });
    setBusy(false);
    load();
  };

  const addWardrobe = async (itemId: string) => {
    await supabase.from('moodboard_items').insert({ moodboard_id: board.id, wardrobe_item_id: itemId });
    setPicking(false);
    load();
  };

  const removeItem = async (item: Item) => {
    await supabase.from('moodboard_items').delete().eq('id', item.id);
    if (item.image_path) await supabase.storage.from('moodboards').remove([item.image_path]);
    load();
  };

  const removeBoard = async () => {
    if (!(await confirm('Moodboard verwijderen?', 'Het moodboard en de foto’s erin worden verwijderd.', 'Verwijderen', true))) return;
    const paths = items.map((i) => i.image_path).filter(Boolean) as string[];
    await supabase.from('moodboards').delete().eq('id', board.id);
    if (paths.length) await supabase.storage.from('moodboards').remove(paths);
    router.back();
  };

  return (
    <Screen>
      <Header title="Moodboard" />
      <Input value={title} onChangeText={setTitle} onBlur={() => title.trim() && save({ title: title.trim() })} style={{ fontFamily: fonts.serif, fontSize: 26 }} accessibilityLabel="Titel" />
      <View style={styles.wrap}>
        {(Object.keys(THEMES) as (keyof typeof THEMES)[]).map((t) => <Chip key={t} label={THEMES[t]} selected={board.theme === t} onPress={() => save({ theme: t })} />)}
      </View>

      <View style={styles.grid}>
        {items.map((i) => (
          <View key={i.id} style={styles.cell}>
            <StorageImage
              bucket={i.image_path ? 'moodboards' : 'wardrobe'}
              path={i.image_path ?? i.wardrobe_item?.image_path}
              style={StyleSheet.absoluteFill}
            />
            <Pressable onPress={() => removeItem(i)} style={styles.remove} hitSlop={8} accessibilityRole="button" accessibilityLabel="Verwijderen">
              <Ionicons name="close" size={14} color={colors.chocolate} />
            </Pressable>
          </View>
        ))}
      </View>
      {items.length === 0 ? <Text variant="small" center style={{ marginVertical: 20 }}>Voeg foto’s of items uit je kast toe.</Text> : null}

      <View style={{ flexDirection: 'row', gap: 12, marginTop: 16 }}>
        <Button title="Foto" variant="secondary" onPress={addPhoto} loading={busy} style={{ flex: 1 }} />
        <Button title="Uit mijn kast" variant="secondary" onPress={() => setPicking(!picking)} style={{ flex: 1 }} />
      </View>
      {picking ? (
        <View style={[styles.grid, { marginTop: 12 }]}>
          {wardrobe.map((w) => (
            <Pressable key={w.id} onPress={() => addWardrobe(w.id)} style={styles.cell} accessibilityRole="button" accessibilityLabel={w.name ?? 'Kledingstuk'}>
              <StorageImage bucket="wardrobe" path={w.image_path} style={StyleSheet.absoluteFill} />
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={styles.privacy}>
        <View style={{ flex: 1 }}>
          <Text style={{ fontFamily: fonts.sansSemiBold }}>Zichtbaar op mijn profiel</Text>
          <Text variant="small">Alleen voor mensen die jouw posts mogen zien.</Text>
        </View>
        <Switch value={board.is_public} onValueChange={(is_public) => save({ is_public })} trackColor={{ true: colors.chocolate, false: colors.line }} thumbColor={colors.white} {...({ activeThumbColor: colors.white } as object)} />
      </View>
      <Button title="Moodboard verwijderen" variant="danger" onPress={removeBoard} style={{ marginTop: 24 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginVertical: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  cell: { width: '31.8%', aspectRatio: 0.8, borderRadius: radius.sm, overflow: 'hidden', backgroundColor: colors.sand },
  remove: { position: 'absolute', top: 6, right: 6, width: 22, height: 22, borderRadius: 11, backgroundColor: colors.ivory, alignItems: 'center', justifyContent: 'center' },
  privacy: { flexDirection: 'row', alignItems: 'center', gap: 12, marginTop: 28, padding: 16, borderRadius: radius.md, backgroundColor: colors.white },
});

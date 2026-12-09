import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Chip, EmptyState, Screen, Text } from '@/components';
import { CATEGORIES, CATEGORY_LABELS } from '@/constants/wardrobe';
import { ItemTile } from '@/features/wardrobe/ItemTile';
import { useWardrobe } from '@/features/wardrobe/useWardrobe';
import type { WardrobeCategory } from '@/lib/types';
import { colors, shadow } from '@/theme';

type Sort = 'new' | 'most' | 'least';

export default function WardrobeScreen() {
  const { items, loading } = useWardrobe();
  const [category, setCategory] = useState<WardrobeCategory | null>(null);
  const [color, setColor] = useState<string | null>(null);
  const [favorites, setFavorites] = useState(false);
  const [sort, setSort] = useState<Sort>('new');

  const colorsInWardrobe = useMemo(
    () => Array.from(new Set(items.flatMap((i) => i.colors))).slice(0, 12),
    [items],
  );

  const shown = useMemo(() => {
    let list = items.filter(
      (i) => (!category || i.category === category) && (!color || i.colors.includes(color)) && (!favorites || i.favorite),
    );
    if (sort === 'most') list = [...list].sort((a, b) => b.times_worn - a.times_worn);
    if (sort === 'least') list = [...list].sort((a, b) => a.times_worn - b.times_worn);
    return list;
  }, [items, category, color, favorites, sort]);

  const usedCategories = CATEGORIES.filter((c) => items.some((i) => i.category === c));
  const rows: (typeof shown)[] = [];
  for (let i = 0; i < shown.length; i += 2) rows.push(shown.slice(i, i + 2));

  return (
    <View style={{ flex: 1 }}>
      <Screen>
        <View style={styles.top}>
          <View>
            <Text variant="label">Mijn kledingkast</Text>
            <Text variant="h1">Wardrobe</Text>
          </View>
          <Text variant="small">{items.length} items</Text>
        </View>

        {items.length > 0 ? (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
              <Chip label="Alles" selected={!category && !favorites} onPress={() => { setCategory(null); setFavorites(false); }} />
              <Chip label="♥ Favorieten" selected={favorites} onPress={() => setFavorites(!favorites)} />
              {usedCategories.map((c) => (
                <Chip key={c} label={CATEGORY_LABELS[c]} selected={category === c} onPress={() => setCategory(category === c ? null : c)} />
              ))}
            </ScrollView>
            {colorsInWardrobe.length > 1 ? (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filters}>
                {colorsInWardrobe.map((c) => (
                  <Chip key={c} label={c} selected={color === c} onPress={() => setColor(color === c ? null : c)} />
                ))}
              </ScrollView>
            ) : null}
            <View style={[styles.filters, { paddingVertical: 4 }]}>
              <Text variant="label" style={{ alignSelf: 'center' }}>Sorteer</Text>
              {([['new', 'Nieuwste'], ['most', 'Meest gedragen'], ['least', 'Minst gedragen']] as const).map(([v, l]) => (
                <Chip key={v} label={l} selected={sort === v} onPress={() => setSort(v)} />
              ))}
            </View>
          </>
        ) : null}

        {loading ? (
          <ActivityIndicator color={colors.chocolate} style={{ marginTop: 48 }} />
        ) : items.length === 0 ? (
          <View style={{ marginTop: 24 }}>
            <EmptyState icon="shirt-outline" title="Je kledingkast is nog leeg" text="Maak foto's van je kleding. VELA herkent automatisch wat het is, de kleur, het materiaal en de stijl.">
              <Button title="Eerste item toevoegen" onPress={() => router.push('/wardrobe/add')} />
            </EmptyState>
          </View>
        ) : shown.length === 0 ? (
          <Text variant="small" center style={{ marginTop: 32 }}>Geen items met deze filters.</Text>
        ) : (
          <View style={{ gap: 14, marginTop: 12 }}>
            {rows.map((row) => (
              <View key={row[0].id} style={{ flexDirection: 'row', gap: 14 }}>
                {row.map((item) => (
                  <ItemTile key={item.id} item={item} onPress={() => router.push({ pathname: '/wardrobe/[id]', params: { id: item.id } })} />
                ))}
                {row.length === 1 ? <View style={{ flex: 1 }} /> : null}
              </View>
            ))}
          </View>
        )}
      </Screen>

      {items.length > 0 ? (
        <Pressable
          onPress={() => router.push('/wardrobe/add')}
          accessibilityRole="button"
          accessibilityLabel="Item toevoegen"
          style={({ pressed }) => [styles.fab, { transform: [{ scale: pressed ? 0.94 : 1 }] }]}
        >
          <Ionicons name="add" size={28} color={colors.ivory} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', marginTop: 16, marginBottom: 16 },
  filters: { gap: 8, paddingVertical: 6, flexDirection: 'row', flexWrap: 'nowrap' },
  fab: {
    position: 'absolute', right: 20, bottom: 24, width: 56, height: 56, borderRadius: 28,
    backgroundColor: colors.chocolate, alignItems: 'center', justifyContent: 'center', ...shadow,
  },
});

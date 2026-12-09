import { Ionicons } from '@expo/vector-icons';
import { Pressable, StyleSheet, View } from 'react-native';
import { StorageImage, Text } from '@/components';
import type { WardrobeItem } from '@/lib/types';
import { colors, radius, shadow } from '@/theme';

export function ItemTile({ item, url, onPress, selected }: { item: WardrobeItem; url?: string; onPress: () => void; selected?: boolean }) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={item.name ?? 'Kledingstuk'}
      style={({ pressed }) => [styles.tile, selected && styles.selected, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}
    >
      <StorageImage bucket="wardrobe" path={item.image_path} style={styles.image} />
      {item.ai_status === 'pending' ? (
        <View style={styles.badge}><Text variant="label" color={colors.chocolate}>AI kijkt…</Text></View>
      ) : null}
      {item.favorite ? (
        <View style={styles.heart}><Ionicons name="heart" size={14} color={colors.chocolate} /></View>
      ) : null}
      <View style={styles.meta}>
        <Text numberOfLines={1} style={{ fontSize: 13 }}>{item.name ?? 'Nieuw item'}</Text>
        <Text variant="small" style={{ fontSize: 11 }}>{item.times_worn}× gedragen</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: { flex: 1, borderRadius: radius.md, backgroundColor: colors.white, overflow: 'hidden', ...shadow },
  selected: { borderWidth: 2, borderColor: colors.chocolate },
  image: { width: '100%', aspectRatio: 0.85 },
  meta: { padding: 10, gap: 2 },
  badge: { position: 'absolute', top: 8, left: 8, backgroundColor: colors.champagne, borderRadius: radius.pill, paddingHorizontal: 8, paddingVertical: 4 },
  heart: { position: 'absolute', top: 8, right: 8, backgroundColor: colors.ivory, borderRadius: 12, width: 24, height: 24, alignItems: 'center', justifyContent: 'center' },
});

import { Image } from 'expo-image';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components';
import { useSignedUrls } from '@/lib/storage';
import type { Outfit } from '@/lib/types';
import { colors, radius, shadow } from '@/theme';

/** Collage of the outfit's pieces + title. */
export function OutfitCard({ outfit, onPress, width }: { outfit: Outfit; onPress: () => void; width?: number }) {
  const items = [...(outfit.outfit_items ?? [])].sort((a, b) => a.position - b.position).slice(0, 4);
  const urls = useSignedUrls('wardrobe', items.map((i) => i.wardrobe_item?.image_path));
  const images = items.map((i) => (i.wardrobe_item ? urls[i.wardrobe_item.image_path] : i.product?.image_url)).filter(Boolean) as string[];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={outfit.title}
      style={({ pressed }) => [styles.card, width ? { width } : null, { transform: [{ scale: pressed ? 0.98 : 1 }] }]}
    >
      <View style={styles.grid}>
        {[0, 1, 2, 3].map((i) => (
          <View key={i} style={styles.cell}>
            {images[i] ? <Image source={{ uri: images[i] }} style={StyleSheet.absoluteFill} contentFit="cover" transition={200} /> : null}
          </View>
        ))}
      </View>
      <View style={{ padding: 14, gap: 4 }}>
        <Text variant="h3" numberOfLines={1}>{outfit.title}</Text>
        {outfit.description ? <Text variant="small" numberOfLines={2}>{outfit.description}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, backgroundColor: colors.white, overflow: 'hidden', ...shadow },
  grid: { flexDirection: 'row', flexWrap: 'wrap', aspectRatio: 1.25, gap: 2, backgroundColor: colors.white },
  cell: { width: '49.6%', height: '49.6%', backgroundColor: colors.sand, overflow: 'hidden' },
});

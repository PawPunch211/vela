import { Image } from 'expo-image';
import * as WebBrowser from 'expo-web-browser';
import { Platform, Pressable, StyleSheet, View } from 'react-native';
import type { Product } from '@/lib/types';
import { colors, fonts, radius, shadow } from '@/theme';
import { Text } from './Text';

export function formatPrice(price: number, currency = 'EUR') {
  try {
    return new Intl.NumberFormat('nl-NL', { style: 'currency', currency }).format(price);
  } catch {
    return `${currency} ${price.toFixed(2)}`;
  }
}

export function openShop(url: string) {
  if (Platform.OS === 'web') window.open(url, '_blank', 'noopener,noreferrer');
  else WebBrowser.openBrowserAsync(url).catch(() => {});
}

/**
 * A real product from the `products` table (affiliate feed). Always shows
 * photo, name, brand, price, shop and the purchase link — nothing is made up.
 */
export function ProductCard({ product, width }: { product: Product; width?: number }) {
  return (
    <Pressable
      onPress={() => openShop(product.product_url)}
      accessibilityRole="link"
      accessibilityLabel={`${product.brand} ${product.name}, ${formatPrice(product.price, product.currency)}, bij ${product.shop_name}`}
      style={({ pressed }) => [styles.card, { width: width ?? '100%', transform: [{ scale: pressed ? 0.98 : 1 }] }]}
    >
      <Image source={{ uri: product.image_url }} style={styles.image} contentFit="cover" transition={200} />
      <View style={styles.body}>
        <Text variant="label" numberOfLines={1}>{product.brand}</Text>
        <Text numberOfLines={2} style={{ fontSize: 14, lineHeight: 19 }}>{product.name}</Text>
        <Text style={{ fontFamily: fonts.sansSemiBold }}>{formatPrice(product.price, product.currency)}</Text>
        <Text variant="small" numberOfLines={1}>bij {product.shop_name}</Text>
        <Text style={styles.buy}>Bekijk in webshop ↗</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.md, backgroundColor: colors.white, overflow: 'hidden', ...shadow },
  image: { width: '100%', aspectRatio: 0.8, backgroundColor: colors.sand },
  body: { padding: 12, gap: 3 },
  buy: { marginTop: 6, fontFamily: fonts.sansSemiBold, fontSize: 12, color: colors.chocolate, textDecorationLine: 'underline' },
});

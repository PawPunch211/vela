import { Pressable, StyleSheet, View, type ViewProps, type ViewStyle } from 'react-native';
import { colors, radius, shadow } from '@/theme';

type Props = ViewProps & { onPress?: () => void; padded?: boolean; tone?: 'white' | 'champagne' | 'sand' };

export function Card({ onPress, padded = true, tone = 'white', style, children, ...rest }: Props) {
  const toneStyle: ViewStyle = { backgroundColor: tone === 'white' ? colors.white : tone === 'champagne' ? colors.champagne : colors.sand };
  const content = [styles.card, toneStyle, padded && styles.padded, style];
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        style={({ pressed }) => [...content, { transform: [{ scale: pressed ? 0.985 : 1 }] }]}
      >
        {children}
      </Pressable>
    );
  }
  return (
    <View {...rest} style={content}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { borderRadius: radius.lg, overflow: 'hidden', ...shadow },
  padded: { padding: 20 },
});

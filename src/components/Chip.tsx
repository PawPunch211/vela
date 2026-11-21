import { Pressable, StyleSheet, View } from 'react-native';
import { colors, fonts, radius } from '@/theme';
import { Text } from './Text';

type Props = { label: string; selected?: boolean; onPress?: () => void; swatch?: string };

export function Chip({ label, selected, onPress, swatch }: Props) {
  return (
    <Pressable
      accessibilityRole="checkbox"
      accessibilityState={{ checked: !!selected }}
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        selected && styles.selected,
        { transform: [{ scale: pressed ? 0.96 : 1 }] },
      ]}
    >
      {swatch ? <View style={[styles.swatch, { backgroundColor: swatch }]} /> : null}
      <Text style={[styles.label, selected && { color: colors.ivory }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: radius.pill,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  selected: { backgroundColor: colors.chocolate, borderColor: colors.chocolate },
  label: { fontFamily: fonts.sansMedium, fontSize: 14, color: colors.chocolate },
  swatch: { width: 14, height: 14, borderRadius: 7, overflow: 'hidden', borderWidth: 1, borderColor: colors.line },
});

import { View } from 'react-native';
import { colors, fonts } from '@/theme';
import { Text } from './Text';

export function Logo({ size = 44, tagline = false, color = colors.chocolate }: { size?: number; tagline?: boolean; color?: string }) {
  return (
    <View style={{ alignItems: 'center', gap: 6 }}>
      <Text style={{ fontFamily: fonts.serif, fontSize: size, lineHeight: size * 1.1, letterSpacing: size * 0.28, color, paddingLeft: size * 0.28 }}>
        VELA
      </Text>
      {tagline ? (
        <Text style={{ fontFamily: fonts.serifItalic, fontSize: 17, color }}>Your style. Your world. Your VELA.</Text>
      ) : null}
    </View>
  );
}

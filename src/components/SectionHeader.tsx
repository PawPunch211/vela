import { Pressable, View } from 'react-native';
import { fonts } from '@/theme';
import { Text } from './Text';

export function SectionHeader({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'baseline', justifyContent: 'space-between', marginTop: 32, marginBottom: 14 }}>
      <Text variant="h2">{title}</Text>
      {action ? (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button">
          <Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 13, textDecorationLine: 'underline' }}>{action}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

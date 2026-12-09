import { Ionicons } from '@expo/vector-icons';
import { View } from 'react-native';
import { colors, radius } from '@/theme';
import { Text } from './Text';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

export function EmptyState({ icon, title, text, children }: { icon: IconName; title: string; text?: string; children?: React.ReactNode }) {
  return (
    <View style={{ alignItems: 'center', gap: 10, padding: 28, borderRadius: radius.lg, borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed' }}>
      <Ionicons name={icon} size={30} color={colors.taupe} />
      <Text variant="h3" center>{title}</Text>
      {text ? <Text variant="small" center>{text}</Text> : null}
      {children ? <View style={{ alignSelf: 'stretch', marginTop: 6 }}>{children}</View> : null}
    </View>
  );
}

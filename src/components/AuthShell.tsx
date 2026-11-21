import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { colors } from '@/theme';
import { Screen } from './Screen';
import { Text } from './Text';

export function AuthShell({ title, subtitle, children }: { title: string; subtitle?: string; children: React.ReactNode }) {
  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Screen>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Terug"
          onPress={() => (router.canGoBack() ? router.back() : router.replace('/welcome'))}
          style={{ paddingVertical: 12, alignSelf: 'flex-start' }}
          hitSlop={12}
        >
          <Ionicons name="chevron-back" size={26} color={colors.chocolate} />
        </Pressable>
        <View style={{ gap: 8, marginTop: 12, marginBottom: 28 }}>
          <Text variant="display">{title}</Text>
          {subtitle ? <Text color={colors.muted}>{subtitle}</Text> : null}
        </View>
        <View style={{ gap: 16 }}>{children}</View>
      </Screen>
    </KeyboardAvoidingView>
  );
}

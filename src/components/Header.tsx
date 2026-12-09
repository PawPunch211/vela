import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, View } from 'react-native';
import { colors } from '@/theme';
import { Text } from './Text';

export function Header({ title, right, close }: { title?: string; right?: React.ReactNode; close?: boolean }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12, minHeight: 50 }}>
      <Pressable
        onPress={() => (router.canGoBack() ? router.back() : router.replace('/home'))}
        hitSlop={12}
        accessibilityRole="button"
        accessibilityLabel={close ? 'Sluiten' : 'Terug'}
        style={{ width: 40 }}
      >
        <Ionicons name={close ? 'close' : 'chevron-back'} size={26} color={colors.chocolate} />
      </Pressable>
      {title ? <Text variant="label">{title}</Text> : <View />}
      <View style={{ minWidth: 40, alignItems: 'flex-end' }}>{right}</View>
    </View>
  );
}

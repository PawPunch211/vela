import { Stack } from 'expo-router';
import { colors } from '@/theme';

/** Everything a signed-in, onboarded user can reach. Guarded in the root layout. */
export default function AppLayout() {
  return (
    <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: colors.ivory } }}>
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="edit-profile" options={{ presentation: 'modal' }} />
      <Stack.Screen name="wardrobe/add" options={{ presentation: 'modal' }} />
      <Stack.Screen name="community/new" options={{ presentation: 'modal' }} />
    </Stack>
  );
}

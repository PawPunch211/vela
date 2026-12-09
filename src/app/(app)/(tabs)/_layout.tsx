import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';
import { Platform, Pressable, StyleSheet, View, type ColorValue } from 'react-native';
import { colors, fonts, shadow } from '@/theme';

type IconName = React.ComponentProps<typeof Ionicons>['name'];

function icon(name: IconName, activeName: IconName) {
  function TabIcon({ focused, color }: { focused: boolean; color: ColorValue }) {
    return <Ionicons name={focused ? activeName : name} size={22} color={color as string} />;
  }
  return TabIcon;
}

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        sceneStyle: { backgroundColor: colors.ivory },
        tabBarActiveTintColor: colors.chocolate,
        tabBarInactiveTintColor: colors.taupe,
        tabBarLabelStyle: { fontFamily: fonts.sansMedium, fontSize: 11 },
        tabBarStyle: styles.bar,
      }}
    >
      <Tabs.Screen name="home" options={{ title: 'Home', tabBarIcon: icon('home-outline', 'home') }} />
      <Tabs.Screen name="wardrobe" options={{ title: 'Wardrobe', tabBarIcon: icon('shirt-outline', 'shirt') }} />
      <Tabs.Screen
        name="create"
        options={{
          title: 'Create',
          tabBarLabel: () => null,
          tabBarAccessibilityLabel: 'Create — Style Studio',
          tabBarButton: ({ onPress, accessibilityState }) => (
            <View style={styles.centerWrap} pointerEvents="box-none">
              <Pressable
                onPress={onPress}
                accessibilityRole="button"
                accessibilityLabel="Create"
                accessibilityState={accessibilityState}
                style={({ pressed }) => [styles.centerButton, { transform: [{ scale: pressed ? 0.94 : 1 }] }]}
              >
                <Ionicons name="sparkles" size={26} color={colors.ivory} />
              </Pressable>
            </View>
          ),
        }}
      />
      <Tabs.Screen name="play" options={{ title: 'Play', tabBarIcon: icon('trophy-outline', 'trophy') }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile', tabBarIcon: icon('person-circle-outline', 'person-circle') }} />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: {
    backgroundColor: colors.ivory,
    borderTopColor: colors.line,
    height: Platform.OS === 'web' ? 68 : undefined,
    paddingTop: 6,
  },
  centerWrap: { flex: 1, alignItems: 'center' },
  centerButton: {
    width: 62,
    height: 62,
    borderRadius: 31,
    marginTop: -22,
    backgroundColor: colors.chocolate,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 4,
    borderColor: colors.ivory,
    ...shadow,
  },
});

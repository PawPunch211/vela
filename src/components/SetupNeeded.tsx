import { View } from 'react-native';
import { Screen } from './Screen';
import { Card } from './Card';
import { Logo } from './Logo';
import { Text } from './Text';

/** Shown when the .env file with the Supabase keys is missing. */
export function SetupNeeded() {
  return (
    <Screen>
      <View style={{ marginTop: 48, marginBottom: 32 }}>
        <Logo tagline />
      </View>
      <Card>
        <Text variant="h3">Nog één stap</Text>
        <Text style={{ marginTop: 8 }}>
          De app is nog niet gekoppeld aan Supabase. Maak in de hoofdmap een bestand ".env" (kopieer ".env.example")
          en vul EXPO_PUBLIC_SUPABASE_URL en EXPO_PUBLIC_SUPABASE_ANON_KEY in. Start de app daarna opnieuw.
          Zie de README voor de stappen.
        </Text>
      </Card>
    </Screen>
  );
}

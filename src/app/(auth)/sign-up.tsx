import { Ionicons } from '@expo/vector-icons';
import { Link } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { AuthShell, Button, Card, Input, Text } from '@/components';
import { authRedirect } from '@/lib/linking';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme';

export default function SignUp() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [agreed, setAgreed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [checkEmail, setCheckEmail] = useState(false);

  const submit = async () => {
    setError(null);
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return setError('Vul een geldig e-mailadres in.');
    if (password.length < 8) return setError('Je wachtwoord moet minstens 8 tekens hebben.');
    if (!agreed) return setError('Bevestig dat je 18+ bent en akkoord gaat met de voorwaarden.');
    setLoading(true);
    const { data, error: err } = await supabase.auth.signUp({
      email: email.trim(),
      password,
      options: { emailRedirectTo: authRedirect('/') },
    });
    setLoading(false);
    if (err) return setError(err.message);
    // With e-mail confirmation on, there is no session yet.
    if (!data.session) setCheckEmail(true);
  };

  if (checkEmail) {
    return (
      <AuthShell title="Check je mail" subtitle={`We hebben een bevestigingslink gestuurd naar ${email.trim()}.`}>
        <Card tone="sand">
          <Text>Open de link op dit apparaat. Daarna kun je meteen verder met het instellen van je stijlprofiel.</Text>
        </Card>
        <Link href="/sign-in" asChild>
          <Button title="Naar inloggen" variant="ghost" />
        </Link>
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Welkom bij VELA" subtitle="Maak je account aan. Daarna stellen we samen je stijlprofiel in.">
      <Input label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="jij@voorbeeld.nl" />
      <Input label="Wachtwoord" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" placeholder="Minstens 8 tekens" />

      <Pressable
        accessibilityRole="checkbox"
        accessibilityState={{ checked: agreed }}
        onPress={() => setAgreed(!agreed)}
        style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', paddingVertical: 4 }}
      >
        <Ionicons name={agreed ? 'checkbox' : 'square-outline'} size={22} color={colors.chocolate} />
        <Text variant="small" style={{ flex: 1 }}>
          Ik ben 18 jaar of ouder en ga akkoord met de gebruiksvoorwaarden en het privacybeleid van VELA.
        </Text>
      </Pressable>

      {error ? <Text color={colors.danger}>{error}</Text> : null}
      <Button title="Account maken" onPress={submit} loading={loading} />

      <View style={{ gap: 10, marginTop: 8 }}>
        <Button title="Doorgaan met Apple (binnenkort)" variant="ghost" disabled />
        <Button title="Doorgaan met Google (binnenkort)" variant="ghost" disabled />
      </View>

      <Text center variant="small" style={{ marginTop: 8 }}>
        Heb je al een account?{' '}
        <Link href="/sign-in" style={{ color: colors.chocolate, textDecorationLine: 'underline' }}>Inloggen</Link>
      </Text>
    </AuthShell>
  );
}

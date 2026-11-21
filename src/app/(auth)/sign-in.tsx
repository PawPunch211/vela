import { Link } from 'expo-router';
import { useState } from 'react';
import { AuthShell, Button, Input, Text } from '@/components';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme';

export default function SignIn() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setLoading(true);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (err) {
      setError(
        err.message.includes('Email not confirmed')
          ? 'Bevestig eerst je e-mailadres via de link in je mail.'
          : 'E-mail of wachtwoord klopt niet.',
      );
    }
    // On success the root layout redirects automatically.
  };

  return (
    <AuthShell title="Welkom terug" subtitle="Log in om verder te gaan met jouw VELA.">
      <Input label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" placeholder="jij@voorbeeld.nl" />
      <Input label="Wachtwoord" value={password} onChangeText={setPassword} secureTextEntry autoComplete="current-password" onSubmitEditing={submit} />
      {error ? <Text color={colors.danger}>{error}</Text> : null}
      <Button title="Inloggen" onPress={submit} loading={loading} />
      <Link href="/forgot-password" style={{ alignSelf: 'center', paddingVertical: 8 }}>
        <Text variant="small" style={{ textDecorationLine: 'underline' }}>Wachtwoord vergeten?</Text>
      </Link>
      <Text center variant="small">
        Nog geen account?{' '}
        <Link href="/sign-up" style={{ color: colors.chocolate, textDecorationLine: 'underline' }}>Maak er een</Link>
      </Text>
    </AuthShell>
  );
}

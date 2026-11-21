import { router } from 'expo-router';
import { useState } from 'react';
import { AuthShell, Button, Input, Text } from '@/components';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme';

export default function ResetPassword() {
  const { session } = useAuth();
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    if (password.length < 8) return setError('Minstens 8 tekens.');
    setLoading(true);
    const { error: err } = await supabase.auth.updateUser({ password });
    setLoading(false);
    if (err) return setError(err.message);
    router.replace('/');
  };

  if (!session) {
    return (
      <AuthShell title="Link verlopen" subtitle="Open de link uit je e-mail opnieuw, of vraag een nieuwe aan.">
        <Button title="Nieuwe link aanvragen" onPress={() => router.replace('/forgot-password')} />
      </AuthShell>
    );
  }

  return (
    <AuthShell title="Nieuw wachtwoord" subtitle="Kies een nieuw wachtwoord voor je account.">
      <Input label="Nieuw wachtwoord" value={password} onChangeText={setPassword} secureTextEntry autoComplete="new-password" />
      {error ? <Text color={colors.danger}>{error}</Text> : null}
      <Button title="Opslaan" onPress={submit} loading={loading} />
    </AuthShell>
  );
}

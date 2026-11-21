import { useState } from 'react';
import { AuthShell, Button, Card, Input, Text } from '@/components';
import { authRedirect } from '@/lib/linking';
import { supabase } from '@/lib/supabase';
import { colors } from '@/theme';

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim(), {
      redirectTo: authRedirect('/reset-password'),
    });
    setLoading(false);
    if (err) return setError(err.message);
    setSent(true);
  };

  return (
    <AuthShell title="Wachtwoord vergeten" subtitle="We sturen je een link om een nieuw wachtwoord in te stellen.">
      {sent ? (
        <Card tone="sand">
          <Text>Als er een account bestaat voor {email.trim()}, staat er nu een link in je mailbox.</Text>
        </Card>
      ) : (
        <>
          <Input label="E-mail" value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" />
          {error ? <Text color={colors.danger}>{error}</Text> : null}
          <Button title="Verstuur link" onPress={submit} loading={loading} />
        </>
      )}
    </AuthShell>
  );
}

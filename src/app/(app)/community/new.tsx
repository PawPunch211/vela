import { Image } from 'expo-image';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Button, Card, Header, Input, Screen, Text } from '@/components';
import { useAuth } from '@/lib/auth';
import { pickImage, uploadImage } from '@/lib/storage';
import { supabase } from '@/lib/supabase';
import { colors, radius } from '@/theme';

export default function NewPost() {
  const { outfit, challenge } = useLocalSearchParams<{ outfit?: string; challenge?: string }>();
  const { session, profile } = useAuth();
  const [uri, setUri] = useState<string | null>(null);
  const [caption, setCaption] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = async () => {
    try {
      const picked = await pickImage('library');
      if (picked) setUri(picked);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const share = async () => {
    if (!uri || !session) return;
    setBusy(true);
    setError(null);
    try {
      const path = await uploadImage('posts', session.user.id, uri);
      const { data, error: err } = await supabase
        .from('posts')
        .insert({ image_path: path, caption: caption.trim() || null, outfit_id: outfit ?? null })
        .select('id')
        .single();
      if (err) throw new Error(err.message);
      if (challenge) {
        // Points are awarded by the database (server-side), not by the app.
        await supabase.from('challenge_entries').insert({ challenge_id: challenge, post_id: data.id, outfit_id: outfit ?? null });
      }
      router.replace('/community');
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  };

  return (
    <Screen>
      <Header title="Delen" close />
      <Text variant="h1">{challenge ? 'Doe mee aan de challenge' : 'Deel je outfit'}</Text>
      {profile?.is_private ? (
        <Card tone="sand" style={{ marginTop: 12 }}>
          <Text variant="small">Je profiel is privé: alleen je goedgekeurde volgers zien deze post.</Text>
        </Card>
      ) : null}
      <View style={{ height: 16 }} />
      {uri ? (
        <Image source={{ uri }} style={styles.preview} contentFit="cover" />
      ) : (
        <View style={[styles.preview, styles.placeholder]}><Text variant="small">Kies een foto van je look</Text></View>
      )}
      <Button title={uri ? 'Andere foto kiezen' : 'Foto kiezen'} variant="secondary" onPress={choose} style={{ marginTop: 12 }} />
      <View style={{ marginTop: 16 }}>
        <Input label="Bijschrift" value={caption} onChangeText={setCaption} placeholder="Vertel iets over je look…" multiline maxLength={500} />
      </View>
      <Text variant="small" style={{ marginTop: 12 }}>
        Deel alleen foto’s die je zelf hebt gemaakt. Ongepaste inhoud wordt verwijderd.
      </Text>
      {error ? <Text color={colors.danger} style={{ marginTop: 12 }}>{error}</Text> : null}
      <Button title="Delen" onPress={share} loading={busy} disabled={!uri} style={{ marginTop: 20 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { width: '100%', aspectRatio: 0.8, borderRadius: radius.lg, backgroundColor: colors.sand },
  placeholder: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed' },
});

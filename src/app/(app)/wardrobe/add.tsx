import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { Button, Header, Input, Screen, Text } from '@/components';
import { useAuth } from '@/lib/auth';
import { pickImage, uploadImage } from '@/lib/storage';
import { callFunction, supabase } from '@/lib/supabase';
import { colors, radius } from '@/theme';

export default function AddItem() {
  const { session } = useAuth();
  const [uri, setUri] = useState<string | null>(null);
  const [brand, setBrand] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const choose = async (source: 'camera' | 'library') => {
    setError(null);
    try {
      const picked = await pickImage(source);
      if (picked) setUri(picked);
    } catch (e) {
      setError((e as Error).message);
    }
  };

  const save = async () => {
    if (!uri || !session) return;
    setSaving(true);
    setError(null);
    try {
      const path = await uploadImage('wardrobe', session.user.id, uri);
      const { data, error: err } = await supabase
        .from('wardrobe_items')
        .insert({ image_path: path, brand: brand.trim() || null })
        .select('id')
        .single();
      if (err) throw new Error(err.message);
      // Let the AI analyse in the background; the item page shows progress.
      callFunction('analyze-clothing', { item_id: data.id }).catch(() => {});
      router.replace({ pathname: '/wardrobe/[id]', params: { id: data.id } });
    } catch (e) {
      setError((e as Error).message);
      setSaving(false);
    }
  };

  return (
    <Screen>
      <Header title="Item toevoegen" close />
      <Text variant="h1" style={{ marginTop: 8 }}>Nieuw in je kast</Text>
      <Text color={colors.muted} style={{ marginTop: 6, marginBottom: 20 }}>
        Fotografeer één kledingstuk tegen een rustige achtergrond. VELA herkent de rest.
      </Text>

      {uri ? (
        <Image source={{ uri }} style={styles.preview} contentFit="cover" />
      ) : (
        <View style={[styles.preview, styles.placeholder]}>
          <Text variant="small">Nog geen foto gekozen</Text>
        </View>
      )}

      <View style={styles.row}>
        {Platform.OS !== 'web' ? <Button title="Camera" variant="secondary" onPress={() => choose('camera')} style={{ flex: 1 }} /> : null}
        <Button title={Platform.OS === 'web' ? 'Kies een foto' : 'Fotobibliotheek'} variant="secondary" onPress={() => choose('library')} style={{ flex: 1 }} />
      </View>

      <View style={{ marginTop: 20 }}>
        <Input label="Merk (optioneel)" value={brand} onChangeText={setBrand} placeholder="Weet je het merk? Vul het hier in" />
      </View>

      {error ? <Text color={colors.danger} style={{ marginTop: 16 }}>{error}</Text> : null}
      <Button title="Toevoegen aan mijn kast" onPress={save} loading={saving} disabled={!uri} style={{ marginTop: 24 }} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { width: '100%', aspectRatio: 0.9, borderRadius: radius.lg, backgroundColor: colors.sand },
  placeholder: { alignItems: 'center', justifyContent: 'center', borderWidth: 1, borderColor: colors.line, borderStyle: 'dashed' },
  row: { flexDirection: 'row', gap: 12, marginTop: 16 },
});

import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Button, Card, Chip, Screen, Text } from '@/components';
import { useAuth } from '@/lib/auth';
import { confirm } from '@/lib/confirm';
import { callFunction, supabase } from '@/lib/supabase';
import { colors, fonts, radius } from '@/theme';

export default function ProfileScreen() {
  const { session, profile, styleProfile, refresh, signOut } = useAuth();
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const name = profile?.display_name || profile?.username || '';

  const setPrivate = async (is_private: boolean) => {
    await supabase.from('profiles').update({ is_private }).eq('id', session!.user.id);
    await refresh();
  };

  const deleteAccount = async () => {
    const ok = await confirm(
      'Account verwijderen?',
      'Je account, kledingkast, outfits, posts en punten worden permanent verwijderd. Dit kan niet ongedaan worden gemaakt.',
      'Verwijderen',
      true,
    );
    if (!ok) return;
    setDeleting(true);
    setError(null);
    try {
      await callFunction('delete-account');
      await signOut();
    } catch (e) {
      setError((e as Error).message);
      setDeleting(false);
    }
  };

  return (
    <Screen>
      <View style={styles.header}>
        <View style={styles.avatar}>
          <Text style={styles.initial}>{name.charAt(0).toUpperCase() || 'V'}</Text>
        </View>
        <Text variant="h1">{name}</Text>
        {profile?.username ? <Text variant="small">@{profile.username}</Text> : null}
        <View style={styles.points}>
          <Ionicons name="sparkles" size={14} color={colors.chocolate} />
          <Text style={{ fontFamily: fonts.sansSemiBold }}>{profile?.points ?? 0} punten</Text>
        </View>
      </View>

      <Card style={{ gap: 14 }}>
        <View style={styles.rowBetween}>
          <Text variant="h3">Mijn stijlprofiel</Text>
          <Pressable onPress={() => router.push('/edit-profile')} hitSlop={10} accessibilityRole="button">
            <Text style={{ fontFamily: fonts.sansSemiBold, textDecorationLine: 'underline' }}>Bewerken</Text>
          </Pressable>
        </View>
        <Section label="Stijlen" values={styleProfile?.styles} />
        <Section label="Kleuren" values={styleProfile?.colors} />
        <Section label="Pasvorm" values={styleProfile?.fit} />
        <Section label="Merken" values={styleProfile?.brands} />
        <Section label="Interesses" values={styleProfile?.interests} />
      </Card>

      <Text variant="label" style={styles.sectionLabel}>Privacy</Text>
      <Card style={{ gap: 4 }}>
        <View style={styles.rowBetween}>
          <View style={{ flex: 1, gap: 2 }}>
            <Text style={{ fontFamily: fonts.sansSemiBold }}>Privéprofiel</Text>
            <Text variant="small">Alleen goedgekeurde volgers zien je posts.</Text>
          </View>
          <Switch
            value={!!profile?.is_private}
            onValueChange={setPrivate}
            trackColor={{ true: colors.chocolate, false: colors.line }}
            thumbColor={colors.white}
            {...({ activeThumbColor: colors.white } as object)}
            accessibilityLabel="Privéprofiel"
          />
        </View>
        <Text variant="small" style={{ marginTop: 8 }}>
          Meer privacy-instellingen (AI-advies, locatie) vind je onder Bewerken.
        </Text>
      </Card>

      <Text variant="label" style={styles.sectionLabel}>Account</Text>
      <View style={{ gap: 12 }}>
        <Text variant="small">Ingelogd als {session?.user.email}</Text>
        <Button title="Uitloggen" variant="ghost" onPress={signOut} />
        <Button title="Account verwijderen" variant="danger" onPress={deleteAccount} loading={deleting} />
        {error ? <Text color={colors.danger}>{error}</Text> : null}
      </View>
    </Screen>
  );
}

function Section({ label, values }: { label: string; values?: string[] | null }) {
  if (!values?.length) return null;
  return (
    <View style={{ gap: 8 }}>
      <Text variant="label">{label}</Text>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
        {values.map((v) => <Chip key={v} label={v} />)}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { alignItems: 'center', gap: 6, marginTop: 24, marginBottom: 28 },
  avatar: {
    width: 88, height: 88, borderRadius: 44, backgroundColor: colors.champagne,
    alignItems: 'center', justifyContent: 'center', marginBottom: 8,
  },
  initial: { fontFamily: fonts.serif, fontSize: 40, color: colors.chocolate },
  points: {
    flexDirection: 'row', alignItems: 'center', gap: 6, marginTop: 8,
    paddingHorizontal: 14, paddingVertical: 6, borderRadius: radius.pill, backgroundColor: colors.champagne,
  },
  rowBetween: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 12 },
  sectionLabel: { marginTop: 32, marginBottom: 12 },
});

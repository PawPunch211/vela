import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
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
  type Mini = { id: string; username: string | null; display_name: string | null };
  const [requests, setRequests] = useState<Mini[]>([]);
  const [blocked, setBlocked] = useState<Mini[]>([]);

  const loadSocial = useCallback(async () => {
    if (!session) return;
    const [{ data: r }, { data: b }] = await Promise.all([
      supabase.from('follows').select('follower:profiles!follows_follower_id_fkey(id, username, display_name)')
        .eq('following_id', session.user.id).eq('status', 'pending'),
      supabase.from('blocks').select('blocked:profiles!blocks_blocked_id_fkey(id, username, display_name)')
        .eq('blocker_id', session.user.id),
    ]);
    setRequests(((r ?? []) as unknown as { follower: Mini }[]).map((x) => x.follower).filter(Boolean));
    setBlocked(((b ?? []) as unknown as { blocked: Mini }[]).map((x) => x.blocked).filter(Boolean));
  }, [session]);

  useFocusEffect(useCallback(() => { loadSocial(); refresh(); }, [loadSocial]));

  const answerRequest = async (followerId: string, accept: boolean) => {
    const q = supabase.from('follows');
    if (accept) await q.update({ status: 'accepted' }).eq('follower_id', followerId).eq('following_id', session!.user.id);
    else await q.delete().eq('follower_id', followerId).eq('following_id', session!.user.id);
    loadSocial();
  };

  const unblockUser = async (userId: string) => {
    await supabase.from('blocks').delete().eq('blocker_id', session!.user.id).eq('blocked_id', userId);
    loadSocial();
  };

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

      <View style={styles.links}>
        <LinkRow icon="people-outline" label="Community" onPress={() => router.push('/community')} />
        <LinkRow icon="gift-outline" label="Punten & rewards" onPress={() => router.push('/rewards')} />
        <LinkRow icon="flower-outline" label="Beauty & lifestyle" onPress={() => router.push('/beauty')} />
        <LinkRow icon="bookmark-outline" label="Bewaarde outfits" onPress={() => router.push('/outfits')} />
      </View>

      {requests.length ? (
        <>
          <Text variant="label" style={styles.sectionLabel}>Volgverzoeken</Text>
          <Card style={{ gap: 12 }}>
            {requests.map((u) => (
              <View key={u.id} style={styles.rowBetween}>
                <Text style={{ flex: 1 }}>@{u.username}</Text>
                <Button title="Accepteren" onPress={() => answerRequest(u.id, true)} style={{ minHeight: 38, paddingHorizontal: 14 }} />
                <Pressable onPress={() => answerRequest(u.id, false)} hitSlop={10} accessibilityRole="button" accessibilityLabel="Weigeren">
                  <Ionicons name="close" size={22} color={colors.taupe} />
                </Pressable>
              </View>
            ))}
          </Card>
        </>
      ) : null}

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

      {blocked.length ? (
        <>
          <Text variant="label" style={styles.sectionLabel}>Geblokkeerde accounts</Text>
          <Card style={{ gap: 12 }}>
            {blocked.map((u) => (
              <View key={u.id} style={styles.rowBetween}>
                <Text style={{ flex: 1 }}>@{u.username}</Text>
                <Pressable onPress={() => unblockUser(u.id)} hitSlop={10} accessibilityRole="button">
                  <Text style={{ fontFamily: fonts.sansSemiBold, textDecorationLine: 'underline' }}>Deblokkeren</Text>
                </Pressable>
              </View>
            ))}
          </Card>
        </>
      ) : null}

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

function LinkRow({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={styles.linkRow} accessibilityRole="button">
      <Ionicons name={icon} size={20} color={colors.chocolate} />
      <Text style={{ flex: 1, fontFamily: fonts.sansMedium }}>{label}</Text>
      <Ionicons name="chevron-forward" size={18} color={colors.taupe} />
    </Pressable>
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
  links: { marginTop: 24, borderRadius: radius.lg, backgroundColor: colors.white, overflow: 'hidden' },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 18, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: colors.sand },
});

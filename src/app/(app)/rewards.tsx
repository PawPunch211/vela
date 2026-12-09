import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Card, Header, openShop, Screen, SectionHeader, Text } from '@/components';
import { useAuth } from '@/lib/auth';
import { confirm } from '@/lib/confirm';
import { supabase } from '@/lib/supabase';
import { colors, fonts, radius } from '@/theme';

type Reward = { id: string; title: string; description: string | null; image_url: string | null; cost_points: number; stock: number | null };
type Giveaway = { id: string; title: string; description: string; image_url: string | null; terms_url: string | null; starts_at: string; ends_at: string };
type Ledger = { id: string; amount: number; reason: string; created_at: string };

const REASONS: Record<string, string> = {
  quiz: 'Quiz goed beantwoord',
  challenge: 'Challenge',
  battle_vote: 'Gestemd in een battle',
  reward_redeemed: 'Reward ingewisseld',
};

export default function Rewards() {
  const { session, profile, refresh } = useAuth();
  const myId = session!.user.id;
  const [rewards, setRewards] = useState<Reward[]>([]);
  const [giveaways, setGiveaways] = useState<Giveaway[]>([]);
  const [entered, setEntered] = useState<Set<string>>(new Set());
  const [history, setHistory] = useState<Ledger[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const load = useCallback(async () => {
    const now = new Date().toISOString();
    const [{ data: r }, { data: g }, { data: e }, { data: h }] = await Promise.all([
      supabase.from('rewards').select('*').order('cost_points'),
      // RLS only returns giveaways with legal_approved = true and no purchase requirement.
      supabase.from('giveaways').select('*').lte('starts_at', now).gt('ends_at', now),
      supabase.from('giveaway_entries').select('giveaway_id').eq('user_id', myId),
      supabase.from('points_ledger').select('id, amount, reason, created_at').order('created_at', { ascending: false }).limit(20),
    ]);
    setRewards((r as Reward[]) ?? []);
    setGiveaways((g as Giveaway[]) ?? []);
    setEntered(new Set((e ?? []).map((x) => x.giveaway_id as string)));
    setHistory((h as Ledger[]) ?? []);
  }, [myId]);

  useFocusEffect(useCallback(() => { load(); refresh(); }, [load, refresh]));

  const redeem = async (r: Reward) => {
    if (!(await confirm('Reward inwisselen?', `${r.title} kost ${r.cost_points} punten.`, 'Inwisselen'))) return;
    const { error } = await supabase.rpc('redeem_reward', { p_reward: r.id });
    setMessage(error
      ? (error.message.includes('insufficient') ? 'Je hebt nog niet genoeg punten.' : 'Deze reward is niet meer beschikbaar.')
      : 'Gelukt! We nemen contact met je op over je reward.');
    load();
    refresh();
  };

  const enter = async (g: Giveaway) => {
    const { error } = await supabase.from('giveaway_entries').insert({ giveaway_id: g.id });
    if (!error) load();
  };

  return (
    <Screen>
      <Header title="Rewards" />
      <Card tone="champagne" style={styles.balance}>
        <Ionicons name="sparkles" size={22} color={colors.chocolate} />
        <Text variant="display">{profile?.points ?? 0}</Text>
        <Text>punten</Text>
        <Text variant="small" center style={{ marginTop: 6 }}>Verdien punten met challenges, quizzen en outfit battles.</Text>
      </Card>
      {message ? <Text style={{ marginTop: 16, fontFamily: fonts.sansMedium }}>{message}</Text> : null}

      <SectionHeader title="Beloningen" />
      {rewards.length === 0 ? (
        <Card tone="sand"><Text variant="small">Binnenkort vind je hier beloningen om je punten voor in te wisselen.</Text></Card>
      ) : (
        <View style={{ gap: 12 }}>
          {rewards.map((r) => {
            const enough = (profile?.points ?? 0) >= r.cost_points;
            return (
              <Card key={r.id} style={styles.reward}>
                {r.image_url ? <Image source={{ uri: r.image_url }} style={styles.rewardImage} contentFit="cover" /> : null}
                <View style={{ flex: 1, gap: 4 }}>
                  <Text variant="h3">{r.title}</Text>
                  {r.description ? <Text variant="small">{r.description}</Text> : null}
                  <Text style={{ fontFamily: fonts.sansSemiBold }}>{r.cost_points} punten{r.stock !== null ? ` · nog ${r.stock}` : ''}</Text>
                  <Button title={enough ? 'Inwisselen' : 'Nog niet genoeg punten'} variant="secondary" disabled={!enough || r.stock === 0} onPress={() => redeem(r)} style={{ marginTop: 6, minHeight: 42 }} />
                </View>
              </Card>
            );
          })}
        </View>
      )}

      {giveaways.length ? (
        <>
          <SectionHeader title="Winacties" />
          <View style={{ gap: 12 }}>
            {giveaways.map((g) => (
              <Card key={g.id} style={{ gap: 10 }}>
                {g.image_url ? <Image source={{ uri: g.image_url }} style={styles.giveawayImage} contentFit="cover" /> : null}
                <Text variant="h3">{g.title}</Text>
                <Text variant="small">{g.description}</Text>
                <Text variant="small">
                  Loopt tot {new Date(g.ends_at).toLocaleDateString('nl-NL', { day: 'numeric', month: 'long' })}. Geen aankoop nodig om mee te doen.
                </Text>
                {g.terms_url ? (
                  <Pressable onPress={() => openShop(g.terms_url!)} accessibilityRole="link">
                    <Text style={{ textDecorationLine: 'underline', fontSize: 13 }}>Actievoorwaarden</Text>
                  </Pressable>
                ) : null}
                {entered.has(g.id)
                  ? <Text style={{ fontFamily: fonts.sansSemiBold }}>✓ Je doet mee</Text>
                  : <Button title="Gratis meedoen" onPress={() => enter(g)} />}
              </Card>
            ))}
          </View>
        </>
      ) : null}

      <SectionHeader title="Geschiedenis" />
      {history.length === 0 ? (
        <Text variant="small">Nog geen punten verdiend.</Text>
      ) : (
        <Card style={{ gap: 12 }}>
          {history.map((h) => (
            <View key={h.id} style={styles.historyRow}>
              <View style={{ flex: 1 }}>
                <Text>{REASONS[h.reason] ?? h.reason}</Text>
                <Text variant="small">{new Date(h.created_at).toLocaleDateString('nl-NL')}</Text>
              </View>
              <Text style={{ fontFamily: fonts.sansSemiBold }} color={h.amount > 0 ? colors.success : colors.chocolate}>
                {h.amount > 0 ? '+' : ''}{h.amount}
              </Text>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  balance: { alignItems: 'center', gap: 2, paddingVertical: 28 },
  reward: { flexDirection: 'row', gap: 14 },
  rewardImage: { width: 84, height: 84, borderRadius: radius.sm },
  giveawayImage: { width: '100%', aspectRatio: 1.8, borderRadius: radius.md },
  historyRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
});

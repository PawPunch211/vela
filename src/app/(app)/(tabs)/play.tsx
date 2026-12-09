import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Button, Card, Screen, SectionHeader, StorageImage, Text } from '@/components';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import type { Challenge, Post } from '@/lib/types';
import { colors, fonts, radius, shadow } from '@/theme';

type Battle = { id: string; title: string; ends_at: string; a: Post | null; b: Post | null };

export default function PlayScreen() {
  const { session, profile, refresh } = useAuth();
  const myId = session!.user.id;
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [entered, setEntered] = useState<Set<string>>(new Set());
  const [battles, setBattles] = useState<Battle[]>([]);
  const [votes, setVotes] = useState<Record<string, { mine?: 'a' | 'b'; a: number; b: number }>>({});

  const load = useCallback(async () => {
    const now = new Date().toISOString();
    const [{ data: c }, { data: e }, { data: b }] = await Promise.all([
      supabase.from('challenges').select('*').order('created_at', { ascending: false }),
      supabase.from('challenge_entries').select('challenge_id').eq('user_id', myId),
      supabase.from('battles').select('id, title, ends_at, a:posts!battles_post_a_fkey(*), b:posts!battles_post_b_fkey(*)').gt('ends_at', now).limit(5),
    ]);
    setChallenges(((c as Challenge[]) ?? []).filter((x) => !x.ends_at || x.ends_at > now));
    setEntered(new Set((e ?? []).map((r) => r.challenge_id as string)));
    const list = ((b ?? []) as unknown as Battle[]).filter((x) => x.a && x.b);
    setBattles(list);
    if (list.length) {
      const { data: v } = await supabase.from('battle_votes').select('battle_id, user_id, choice').in('battle_id', list.map((x) => x.id));
      const tally: Record<string, { mine?: 'a' | 'b'; a: number; b: number }> = {};
      for (const x of list) tally[x.id] = { a: 0, b: 0 };
      for (const row of v ?? []) {
        const t = tally[row.battle_id as string];
        t[row.choice as 'a' | 'b']++;
        if (row.user_id === myId) t.mine = row.choice as 'a' | 'b';
      }
      setVotes(tally);
    }
  }, [myId]);

  useFocusEffect(useCallback(() => { load(); refresh(); }, [load, refresh]));

  const vote = async (battleId: string, choice: 'a' | 'b') => {
    const { error } = await supabase.from('battle_votes').insert({ battle_id: battleId, choice });
    if (!error) {
      await load();
      refresh();
    }
  };

  const join = (c: Challenge) => {
    if (c.kind === 'style_this_item') router.push({ pathname: '/create', params: { challenge: c.id } });
    else router.push({ pathname: '/community/new', params: { challenge: c.id } });
  };

  return (
    <Screen>
      <View style={styles.top}>
        <View>
          <Text variant="label">Play</Text>
          <Text variant="display">Speel & verdien</Text>
        </View>
        <Pressable onPress={() => router.push('/rewards')} style={styles.points} accessibilityRole="button" accessibilityLabel="Punten en rewards">
          <Ionicons name="sparkles" size={14} color={colors.chocolate} />
          <Text style={{ fontFamily: fonts.sansSemiBold }}>{profile?.points ?? 0}</Text>
        </Pressable>
      </View>

      <View style={styles.games}>
        <Game title="Fashion Quiz" text="Test je modekennis" icon="help-circle-outline" from="#D9CBB3" to="#A89580"
          onPress={() => router.push({ pathname: '/play/quiz', params: { kind: 'fashion_quiz' } })} />
        <Game title="Guess the Brand" text="Herken jij het merk?" icon="eye-outline" from="#6E5444" to="#3B2A20"
          onPress={() => router.push({ pathname: '/play/quiz', params: { kind: 'guess_the_brand' } })} />
        <Game title="Style This Item" text="Eén item, jouw look" icon="color-wand-outline" from="#EBCFC4" to="#C9A27E"
          onPress={() => {
            const c = challenges.find((x) => x.kind === 'style_this_item');
            if (c) join(c); else router.push('/create');
          }} />
        <Game title="Rewards" text="Wissel je punten in" icon="gift-outline" from="#EAD9BC" to="#C9A24A"
          onPress={() => router.push('/rewards')} />
      </View>

      <SectionHeader title="Outfit Battles" />
      {battles.length === 0 ? (
        <Card tone="sand"><Text variant="small">Er loopt nu geen battle. Kom snel terug!</Text></Card>
      ) : battles.map((b) => {
        const t = votes[b.id] ?? { a: 0, b: 0 };
        const total = t.a + t.b || 1;
        return (
          <Card key={b.id} style={{ gap: 12, marginBottom: 14 }}>
            <Text variant="h3">{b.title}</Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              {(['a', 'b'] as const).map((side) => (
                <Pressable key={side} disabled={!!t.mine} onPress={() => vote(b.id, side)} style={[styles.battleSide, t.mine === side && styles.battleMine]} accessibilityRole="button" accessibilityLabel={`Stem op look ${side.toUpperCase()}`}>
                  <StorageImage bucket="posts" path={b[side]!.image_path} style={styles.battleImage} />
                  <Text center style={{ fontFamily: fonts.sansSemiBold, padding: 8 }}>
                    {t.mine ? `${Math.round((t[side] / total) * 100)}%` : `Stem op ${side.toUpperCase()}`}
                  </Text>
                </Pressable>
              ))}
            </View>
            <Text variant="small">{t.mine ? 'Bedankt voor je stem! +2 punten' : 'Stem en verdien 2 punten.'}</Text>
          </Card>
        );
      })}

      <SectionHeader title="Challenges" />
      <View style={{ gap: 12 }}>
        {challenges.map((c) => (
          <Card key={c.id} style={{ gap: 10 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: 12 }}>
              <Text variant="h3" style={{ flex: 1 }}>{c.title}</Text>
              <View style={styles.badge}><Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 12 }}>+{c.points}</Text></View>
            </View>
            <Text variant="small">{c.description}</Text>
            {entered.has(c.id) ? (
              <Text style={{ fontFamily: fonts.sansSemiBold }}>✓ Je doet mee</Text>
            ) : (
              <Button title="Doe mee" variant="secondary" onPress={() => join(c)} />
            )}
          </Card>
        ))}
        {challenges.length === 0 ? <Card tone="sand"><Text variant="small">Nog geen challenges.</Text></Card> : null}
      </View>
    </Screen>
  );
}

function Game({ title, text, icon, from, to, onPress }: { title: string; text: string; icon: React.ComponentProps<typeof Ionicons>['name']; from: string; to: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.game, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}>
      <LinearGradient colors={[from, to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['rgba(59,42,32,0.05)', 'rgba(59,42,32,0.55)']} style={StyleSheet.absoluteFill} />
      <Ionicons name={icon} size={26} color={colors.ivory} />
      <View>
        <Text style={styles.gameTitle}>{title}</Text>
        <Text style={{ color: colors.ivory, fontSize: 12 }}>{text}</Text>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginTop: 16, marginBottom: 20 },
  points: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.champagne },
  games: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  game: { width: '47.5%', aspectRatio: 1.1, borderRadius: radius.lg, overflow: 'hidden', padding: 16, justifyContent: 'space-between', ...shadow },
  gameTitle: { fontFamily: fonts.serifSemiBold, fontSize: 20, color: colors.ivory },
  battleSide: { flex: 1, borderRadius: radius.md, overflow: 'hidden', backgroundColor: colors.sand, borderWidth: 2, borderColor: 'transparent' },
  battleMine: { borderColor: colors.chocolate },
  battleImage: { width: '100%', aspectRatio: 0.8 },
  badge: { backgroundColor: colors.champagne, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' },
});

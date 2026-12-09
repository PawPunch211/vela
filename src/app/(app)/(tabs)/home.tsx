import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { Button, Card, Chip, ProductCard, Screen, SectionHeader, StorageImage, Text } from '@/components';
import { OutfitCard } from '@/features/outfits/OutfitCard';
import { useAuth } from '@/lib/auth';
import { callFunction, supabase } from '@/lib/supabase';
import { OUTFIT_SELECT, POST_SELECT, type Challenge, type Outfit, type Post, type Product } from '@/lib/types';
import { getWeather, type Weather } from '@/lib/weather';
import { colors, fonts, radius, shadow } from '@/theme';

const DAY_OCCASIONS = ['Werk', 'Weekend', 'Date night', 'Sporten', 'Feest'];

function greeting() {
  const h = new Date().getHours();
  if (h < 6) return 'Goedenacht';
  if (h < 12) return 'Goedemorgen';
  if (h < 18) return 'Goedemiddag';
  return 'Goedenavond';
}

export default function HomeScreen() {
  const { profile, styleProfile } = useAuth();
  const [weather, setWeather] = useState<Weather | null>(null);
  const [occasion, setOccasion] = useState(new Date().getDay() % 6 === 0 ? 'Weekend' : 'Werk');
  const [daily, setDaily] = useState<Outfit | null>(null);
  const [recent, setRecent] = useState<Outfit[]>([]);
  const [posts, setPosts] = useState<Post[]>([]);
  const [challenges, setChallenges] = useState<Challenge[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [making, setMaking] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const userId = profile?.id;
  const myStyles = styleProfile?.styles;

  const load = useCallback(async () => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const [d, r, p, c] = await Promise.all([
      supabase.from('outfits').select(OUTFIT_SELECT).eq('user_id', userId!).eq('source', 'daily')
        .gte('created_at', today.toISOString()).order('created_at', { ascending: false }).limit(1),
      supabase.from('outfits').select(OUTFIT_SELECT).eq('user_id', userId!).order('created_at', { ascending: false }).limit(6),
      supabase.from('posts').select(POST_SELECT).eq('is_hidden', false).neq('user_id', userId!).order('created_at', { ascending: false }).limit(8),
      supabase.from('challenges').select('*').order('created_at', { ascending: false }).limit(3),
    ]);
    setDaily(((d.data as Outfit[]) ?? [])[0] ?? null);
    setRecent((r.data as Outfit[]) ?? []);
    setPosts((p.data as Post[]) ?? []);
    setChallenges((c.data as Challenge[]) ?? []);

    // Products only from the affiliate feed table — matching the user's styles when possible.
    let pr = supabase.from('products').select('id, name, brand, price, currency, image_url, product_url, shop_name, category')
      .eq('in_stock', true).order('updated_at', { ascending: false }).limit(10);
    if (myStyles?.length) pr = pr.overlaps('styles', myStyles);
    const { data: prods } = await pr;
    setProducts((prods as Product[]) ?? []);
  }, [userId, myStyles]);

  useFocusEffect(useCallback(() => { load(); }, [load]));

  useEffect(() => {
    if (styleProfile?.allow_location_weather) getWeather().then(setWeather).catch(() => {});
  }, [styleProfile?.allow_location_weather]);

  const makeDaily = async () => {
    setMaking(true);
    setError(null);
    try {
      await callFunction('style-studio', {
        mode: 'daily',
        occasion,
        weather: weather ? { temperature: weather.temperature, description: weather.description, precipitation_chance: weather.precipitation_chance } : null,
      });
      await load();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setMaking(false);
    }
  };

  const name = profile?.display_name || profile?.username || '';

  return (
    <Screen>
      <Animated.View entering={FadeInDown.duration(500)} style={styles.top}>
        <View style={{ flex: 1 }}>
          <Text variant="label">{new Date().toLocaleDateString('nl-NL', { weekday: 'long', day: 'numeric', month: 'long' })}</Text>
          <Text variant="display">{greeting()},{'\n'}{name}</Text>
        </View>
        <Pressable onPress={() => router.push('/rewards')} style={styles.points} accessibilityRole="button" accessibilityLabel="Mijn punten">
          <Ionicons name="sparkles" size={14} color={colors.chocolate} />
          <Text style={{ fontFamily: fonts.sansSemiBold }}>{profile?.points ?? 0}</Text>
        </Pressable>
      </Animated.View>

      <Animated.View entering={FadeInDown.delay(100).duration(500)}>
        <Pressable onPress={() => router.push('/create')} accessibilityRole="button" style={({ pressed }) => [styles.hero, { transform: [{ scale: pressed ? 0.985 : 1 }] }]}>
          <LinearGradient colors={['#6E5444', colors.chocolate]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
          <Text variant="label" color={colors.champagne}>Style Studio</Text>
          <Text style={styles.heroTitle}>Find an Outfit</Text>
          <Text color={colors.champagne}>3 complete looks met jouw kleding en nieuwe items.</Text>
          <View style={styles.heroButton}>
            <Ionicons name="sparkles" size={16} color={colors.chocolate} />
            <Text style={{ fontFamily: fonts.sansSemiBold }}>Start</Text>
          </View>
        </Pressable>
      </Animated.View>

      <SectionHeader title="Outfit van vandaag" />
      <Card style={{ gap: 14 }}>
        <View style={styles.weather}>
          {weather ? (
            <>
              <Ionicons name={weather.icon as never} size={28} color={colors.chocolate} />
              <View>
                <Text variant="h3">{weather.temperature}° · {weather.description}</Text>
                <Text variant="small">{weather.precipitation_chance}% kans op neerslag</Text>
              </View>
            </>
          ) : (
            <Text variant="small" style={{ flex: 1 }}>
              {styleProfile?.allow_location_weather
                ? 'Weer ophalen…'
                : 'Zet "Weer op basis van locatie" aan in je profiel voor advies dat past bij het weer.'}
            </Text>
          )}
        </View>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {DAY_OCCASIONS.map((o) => <Chip key={o} label={o} selected={occasion === o} onPress={() => setOccasion(o)} />)}
        </ScrollView>
        {daily ? (
          <OutfitCard outfit={daily} onPress={() => router.push({ pathname: '/outfit/[id]', params: { id: daily.id } })} />
        ) : null}
        {error ? <Text color={colors.danger}>{error}</Text> : null}
        <Button
          title={making ? 'Even kijken in je kast…' : daily ? 'Nieuwe outfit voor vandaag' : 'Wat trek ik vandaag aan?'}
          variant={daily ? 'ghost' : 'primary'}
          onPress={makeDaily}
          loading={making}
        />
      </Card>

      {recent.length ? (
        <>
          <SectionHeader title="Recente outfits" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {recent.map((o) => (
              <OutfitCard key={o.id} outfit={o} width={220} onPress={() => router.push({ pathname: '/outfit/[id]', params: { id: o.id } })} />
            ))}
          </ScrollView>
        </>
      ) : null}

      <SectionHeader title="Inspiratie" action="Community" onAction={() => router.push('/community')} />
      {posts.length ? (
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
          {posts.map((p) => (
            <Pressable key={p.id} onPress={() => router.push('/community')} style={styles.post}>
              <StorageImage bucket="posts" path={p.image_path} style={StyleSheet.absoluteFill} />
              <LinearGradient colors={['transparent', 'rgba(59,42,32,0.6)']} style={StyleSheet.absoluteFill} />
              <Text style={styles.postAuthor}>@{p.author?.username}</Text>
            </Pressable>
          ))}
        </ScrollView>
      ) : (
        <Card tone="sand"><Text variant="small">Nog geen posts. Deel als eerste een outfit in de community!</Text></Card>
      )}

      {challenges.length ? (
        <>
          <SectionHeader title="Challenges" action="Alles" onAction={() => router.push('/play')} />
          <View style={{ gap: 12 }}>
            {challenges.map((c) => (
              <Card key={c.id} onPress={() => router.push('/play')} style={styles.challenge}>
                <View style={{ flex: 1, gap: 4 }}>
                  <Text variant="h3">{c.title}</Text>
                  <Text variant="small" numberOfLines={2}>{c.description}</Text>
                </View>
                <View style={styles.pointsBadge}><Text style={{ fontFamily: fonts.sansSemiBold, fontSize: 12 }}>+{c.points}</Text></View>
              </Card>
            ))}
          </View>
        </>
      ) : null}

      {products.length ? (
        <>
          <SectionHeader title="Voor jou geselecteerd" />
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.carousel}>
            {products.map((p) => <ProductCard key={p.id} product={p} width={160} />)}
          </ScrollView>
        </>
      ) : null}

      <SectionHeader title="Ontdek" />
      <View style={{ flexDirection: 'row', gap: 12 }}>
        <QuickLink icon="people-outline" label="Community" onPress={() => router.push('/community')} />
        <QuickLink icon="flower-outline" label="Beauty" onPress={() => router.push('/beauty')} />
        <QuickLink icon="gift-outline" label="Rewards" onPress={() => router.push('/rewards')} />
      </View>
    </Screen>
  );
}

function QuickLink({ icon, label, onPress }: { icon: React.ComponentProps<typeof Ionicons>['name']; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => [styles.quick, { transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
      <Ionicons name={icon} size={24} color={colors.chocolate} />
      <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13 }}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'flex-start', marginTop: 16, marginBottom: 20, gap: 12 },
  points: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: radius.pill, backgroundColor: colors.champagne, marginTop: 4 },
  hero: { borderRadius: radius.xl, overflow: 'hidden', padding: 24, gap: 8, minHeight: 190, justifyContent: 'flex-end', ...shadow },
  heroTitle: { fontFamily: fonts.serif, fontSize: 36, lineHeight: 40, color: colors.ivory },
  heroButton: { flexDirection: 'row', alignItems: 'center', gap: 6, alignSelf: 'flex-start', backgroundColor: colors.ivory, borderRadius: radius.pill, paddingHorizontal: 16, paddingVertical: 10, marginTop: 8 },
  weather: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  carousel: { gap: 14, paddingVertical: 6, paddingRight: 8 },
  post: { width: 150, height: 200, borderRadius: radius.md, overflow: 'hidden', justifyContent: 'flex-end', padding: 10, backgroundColor: colors.sand },
  postAuthor: { color: colors.ivory, fontFamily: fonts.sansMedium, fontSize: 12 },
  challenge: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  pointsBadge: { backgroundColor: colors.champagne, borderRadius: radius.pill, paddingHorizontal: 10, paddingVertical: 6 },
  quick: { flex: 1, alignItems: 'center', gap: 8, paddingVertical: 18, borderRadius: radius.md, backgroundColor: colors.white, ...shadow },
});

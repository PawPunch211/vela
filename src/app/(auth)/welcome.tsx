import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Logo, Text } from '@/components';
import { colors, fonts, radius, shadow } from '@/theme';

const TILES = [
  { label: 'Old Money', from: '#D9CBB3', to: '#A89580', h: 190 },
  { label: 'Minimalist', from: '#F1ECE4', to: '#EAD9BC', h: 140 },
  { label: 'Feminine', from: '#EBCFC4', to: '#EAD9BC', h: 150 },
  { label: 'Elegant', from: '#6E5444', to: '#3B2A20', h: 180 },
];

export default function Welcome() {
  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.container}>
        <Animated.View entering={FadeInDown.duration(700)} style={styles.collage}>
          <View style={styles.col}>
            {[TILES[0], TILES[1]].map((t) => <Tile key={t.label} {...t} />)}
          </View>
          <View style={[styles.col, { marginTop: 36 }]}>
            {[TILES[2], TILES[3]].map((t) => <Tile key={t.label} {...t} />)}
          </View>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(200).duration(700)} style={styles.bottom}>
          <Logo size={46} tagline />
          <Text variant="body" center color={colors.muted} style={{ maxWidth: 320 }}>
            Jouw persoonlijke stylist: ontdek outfits uit je eigen kledingkast, laat je inspireren en speel mee.
          </Text>
          <View style={styles.buttons}>
            <Button title="Account maken" onPress={() => router.push('/sign-up')} />
            <Button title="Inloggen" variant="ghost" onPress={() => router.push('/sign-in')} />
          </View>
        </Animated.View>
      </View>
    </SafeAreaView>
  );
}

function Tile({ label, from, to, h }: { label: string; from: string; to: string; h: number }) {
  return (
    <View style={[styles.tile, { height: h }]}>
      <LinearGradient colors={[from, to]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
      <LinearGradient colors={['transparent', 'rgba(59,42,32,0.45)']} style={StyleSheet.absoluteFill} />
      <Text style={styles.tileText}>{label}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ivory },
  container: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: 24, justifyContent: 'space-between', paddingVertical: 16 },
  collage: { flexDirection: 'row', gap: 12, marginTop: 8 },
  col: { flex: 1, gap: 12 },
  tile: { borderRadius: radius.lg, overflow: 'hidden', justifyContent: 'flex-end', padding: 14, ...shadow },
  tileText: { fontFamily: fonts.serifItalic, fontSize: 20, color: colors.ivory },
  bottom: { alignItems: 'center', gap: 18, paddingBottom: 8 },
  buttons: { alignSelf: 'stretch', gap: 12, marginTop: 6 },
});

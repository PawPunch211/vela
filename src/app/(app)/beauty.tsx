import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';
import { Button, Card, Chip, Header, Input, Screen, SectionHeader, Text } from '@/components';
import { callFunction, supabase } from '@/lib/supabase';
import { colors, fonts, radius } from '@/theme';

type Topic = 'hair' | 'makeup' | 'skincare';
type Advice = { title: string; intro: string; steps: { title: string; text: string }[]; tips: string[]; avoid: string[]; see_professional: boolean };
type Board = { id: string; title: string; theme: string | null };

const TOPICS: { value: Topic; label: string; icon: React.ComponentProps<typeof Ionicons>['name'] }[] = [
  { value: 'hair', label: 'Haar', icon: 'cut-outline' },
  { value: 'makeup', label: 'Make-up', icon: 'color-palette-outline' },
  { value: 'skincare', label: 'Skincare', icon: 'water-outline' },
];

const QUESTIONS: Record<Topic, { key: string; label: string; options: string[] }[]> = {
  hair: [
    { key: 'type', label: 'Haartype', options: ['Steil', 'Golvend', 'Krullend', 'Kroeshaar'] },
    { key: 'length', label: 'Lengte', options: ['Kort', 'Halflang', 'Lang'] },
    { key: 'goal', label: 'Wat wil je?', options: ['Nieuw kapsel', 'Snel kapsel voor elke dag', 'Feestkapsel', 'Gezonder haar'] },
  ],
  makeup: [
    { key: 'skin_tone', label: 'Huidtint', options: ['Licht', 'Licht-medium', 'Medium', 'Getint', 'Donker'] },
    { key: 'occasion', label: 'Gelegenheid', options: ['Dagelijks', 'Werk', 'Avond', 'Bruiloft', 'Feest'] },
    { key: 'level', label: 'Hoeveel ervaring?', options: ['Beginner', 'Gemiddeld', 'Ervaren'] },
  ],
  skincare: [
    { key: 'skin_type', label: 'Huidtype', options: ['Droog', 'Vet', 'Gecombineerd', 'Normaal', 'Gevoelig'] },
    { key: 'concern', label: 'Aandachtspunt', options: ['Onzuiverheden', 'Droogte', 'Pigmentvlekjes', 'Fijne lijntjes', 'Roodheid'] },
    { key: 'routine', label: 'Routine', options: ['Zo kort mogelijk', 'Gemiddeld', 'Uitgebreid'] },
  ],
};

export default function Beauty() {
  const [topic, setTopic] = useState<Topic>('hair');
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [question, setQuestion] = useState('');
  const [advice, setAdvice] = useState<Advice | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [boards, setBoards] = useState<Board[]>([]);

  useFocusEffect(useCallback(() => {
    supabase.from('moodboards').select('id, title, theme').order('created_at', { ascending: false })
      .then(({ data }) => setBoards((data as Board[]) ?? []));
  }, []));

  const switchTopic = (t: Topic) => {
    setTopic(t);
    setAnswers({});
    setAdvice(null);
    setError(null);
  };

  const ask = async () => {
    setBusy(true);
    setError(null);
    setAdvice(null);
    try {
      setAdvice(await callFunction<Advice>('beauty-advice', { topic, answers, question: question.trim() || undefined }));
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  const newBoard = async () => {
    const { data } = await supabase.from('moodboards')
      .insert({ title: 'Nieuw moodboard', theme: topic === 'makeup' ? 'makeup' : topic })
      .select('id').single();
    if (data) router.push({ pathname: '/moodboard/[id]', params: { id: data.id } });
  };

  return (
    <Screen>
      <Header title="Beauty & lifestyle" />
      <Text variant="display">Beauty</Text>
      <Text color={colors.muted} style={{ marginTop: 6 }}>Persoonlijk advies voor haar, make-up en huid.</Text>

      <View style={styles.topics}>
        {TOPICS.map((t) => (
          <Pressable key={t.value} onPress={() => switchTopic(t.value)} style={[styles.topic, topic === t.value && styles.topicActive]} accessibilityRole="tab" accessibilityState={{ selected: topic === t.value }}>
            <Ionicons name={t.icon} size={22} color={topic === t.value ? colors.ivory : colors.chocolate} />
            <Text style={{ fontFamily: fonts.sansMedium, fontSize: 13 }} color={topic === t.value ? colors.ivory : colors.chocolate}>{t.label}</Text>
          </Pressable>
        ))}
      </View>

      <View style={{ gap: 18 }}>
        {QUESTIONS[topic].map((q) => (
          <View key={q.key} style={{ gap: 10 }}>
            <Text variant="label">{q.label}</Text>
            <View style={styles.wrap}>
              {q.options.map((o) => (
                <Chip key={o} label={o} selected={answers[q.key] === o} onPress={() => setAnswers({ ...answers, [q.key]: o })} />
              ))}
            </View>
          </View>
        ))}
        <Input label="Eigen vraag (optioneel)" value={question} onChangeText={setQuestion} placeholder="Bijv. welk kapsel past bij mijn ronde gezicht?" multiline maxLength={500} />
        {error ? <Text color={colors.danger}>{error}</Text> : null}
        <Button title="Geef mij advies" onPress={ask} loading={busy} />
      </View>

      {advice ? (
        <Animated.View entering={FadeInUp} style={{ marginTop: 28, gap: 14 }}>
          <Text variant="h1">{advice.title}</Text>
          <Text>{advice.intro}</Text>
          {advice.steps.map((s, i) => (
            <Card key={i} style={{ flexDirection: 'row', gap: 14 }}>
              <Text style={styles.stepNo}>{i + 1}</Text>
              <View style={{ flex: 1, gap: 4 }}>
                <Text variant="h3">{s.title}</Text>
                <Text variant="small">{s.text}</Text>
              </View>
            </Card>
          ))}
          {advice.tips.length ? (
            <Card tone="sand" style={{ gap: 6 }}>
              <Text variant="label">Tips</Text>
              {advice.tips.map((t, i) => <Text key={i} variant="small">• {t}</Text>)}
            </Card>
          ) : null}
          {advice.avoid.length ? (
            <Card tone="sand" style={{ gap: 6 }}>
              <Text variant="label">Liever niet</Text>
              {advice.avoid.map((t, i) => <Text key={i} variant="small">• {t}</Text>)}
            </Card>
          ) : null}
          {advice.see_professional ? (
            <Card tone="champagne">
              <Text variant="small">Dit klinkt als iets om te laten bekijken door een dermatoloog of huisarts.</Text>
            </Card>
          ) : null}
          <Text variant="small">Algemeen advies, geen medisch advies.</Text>
        </Animated.View>
      ) : null}

      <SectionHeader title="Moodboards" action="Nieuw" onAction={newBoard} />
      {boards.length === 0 ? (
        <Card tone="sand" style={{ gap: 10 }}>
          <Text variant="small">Verzamel inspiratie voor je look, haar, make-up of interieur.</Text>
          <Button title="Maak je eerste moodboard" variant="secondary" onPress={newBoard} />
        </Card>
      ) : (
        <View style={{ gap: 10 }}>
          {boards.map((b) => (
            <Card key={b.id} onPress={() => router.push({ pathname: '/moodboard/[id]', params: { id: b.id } })} style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
              <Ionicons name="images-outline" size={22} color={colors.chocolate} />
              <Text style={{ flex: 1, fontFamily: fonts.sansMedium }}>{b.title}</Text>
              <Ionicons name="chevron-forward" size={18} color={colors.taupe} />
            </Card>
          ))}
        </View>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  topics: { flexDirection: 'row', gap: 10, marginVertical: 24 },
  topic: { flex: 1, alignItems: 'center', gap: 6, paddingVertical: 16, borderRadius: radius.md, backgroundColor: colors.white, borderWidth: 1, borderColor: colors.line },
  topicActive: { backgroundColor: colors.chocolate, borderColor: colors.chocolate },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  stepNo: { fontFamily: fonts.serif, fontSize: 28, color: colors.taupe, width: 24 },
});

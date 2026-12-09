import { Image } from 'expo-image';
import { useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { Button, EmptyState, Header, Screen, Text } from '@/components';
import { useAuth } from '@/lib/auth';
import { supabase } from '@/lib/supabase';
import { colors, fonts, radius } from '@/theme';

type Question = { id: string; question: string; image_url: string | null; options: string[]; points: number };
type Result = { correct: boolean; correct_index: number; explanation: string | null; points_awarded: number };

export default function Quiz() {
  const { kind } = useLocalSearchParams<{ kind: 'fashion_quiz' | 'guess_the_brand' }>();
  const { session, refresh } = useAuth();
  const [questions, setQuestions] = useState<Question[] | null>(null);
  const [index, setIndex] = useState(0);
  const [chosen, setChosen] = useState<number | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [score, setScore] = useState(0);

  useEffect(() => {
    (async () => {
      const [{ data: q }, { data: done }] = await Promise.all([
        supabase.from('quiz_questions').select('id, question, image_url, options, points').eq('kind', kind),
        supabase.from('quiz_attempts').select('question_id').eq('user_id', session!.user.id),
      ]);
      const answered = new Set((done ?? []).map((d) => d.question_id as string));
      const open = ((q as Question[]) ?? []).filter((x) => !answered.has(x.id));
      setQuestions(open.sort(() => Math.random() - 0.5).slice(0, 10));
    })();
  }, [kind, session]);

  const title = kind === 'guess_the_brand' ? 'Guess the Brand' : 'Fashion Quiz';

  if (!questions) return <Screen><Header title={title} /><ActivityIndicator color={colors.chocolate} /></Screen>;

  if (questions.length === 0 || index >= questions.length) {
    return (
      <Screen>
        <Header title={title} />
        <EmptyState
          icon="trophy-outline"
          title={index > 0 ? `Klaar! ${score} punten verdiend` : 'Alle vragen beantwoord'}
          text={index > 0 ? 'Goed gedaan. Nieuwe vragen verschijnen regelmatig.' : 'Er zijn op dit moment geen nieuwe vragen. Kom later terug!'}
        />
      </Screen>
    );
  }

  const q = questions[index];

  const answer = async (i: number) => {
    if (result) return;
    setChosen(i);
    const { data, error } = await supabase.rpc('answer_quiz', { p_question: q.id, p_choice: i });
    if (error) return;
    const r = data as Result;
    setResult(r);
    if (r.points_awarded) {
      setScore((s) => s + r.points_awarded);
      refresh();
    }
  };

  const next = () => {
    setChosen(null);
    setResult(null);
    setIndex(index + 1);
  };

  return (
    <Screen>
      <Header title={`${title} · ${index + 1}/${questions.length}`} />
      <Animated.View key={q.id} entering={FadeIn.duration(300)} style={{ gap: 16 }}>
        {q.image_url ? <Image source={{ uri: q.image_url }} style={styles.image} contentFit="cover" /> : null}
        <Text variant="h1">{q.question}</Text>
        <View style={{ gap: 10 }}>
          {q.options.map((o, i) => {
            const isCorrect = result && i === result.correct_index;
            const isWrong = result && i === chosen && !result.correct;
            return (
              <Pressable
                key={i}
                disabled={!!result}
                onPress={() => answer(i)}
                style={[styles.option, isCorrect && styles.correct, isWrong && styles.wrong, chosen === i && !result && styles.pending]}
                accessibilityRole="button"
              >
                <Text style={{ fontFamily: fonts.sansMedium }} color={isCorrect || isWrong ? colors.ivory : colors.chocolate}>{o}</Text>
              </Pressable>
            );
          })}
        </View>
        {result ? (
          <Animated.View entering={FadeIn} style={{ gap: 12 }}>
            <Text variant="h3">{result.correct ? `Goed! +${result.points_awarded} punten` : 'Helaas, niet goed.'}</Text>
            {result.explanation ? <Text variant="small">{result.explanation}</Text> : null}
            <Button title={index + 1 < questions.length ? 'Volgende vraag' : 'Afronden'} onPress={next} />
          </Animated.View>
        ) : null}
      </Animated.View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  image: { width: '100%', aspectRatio: 1.2, borderRadius: radius.lg, backgroundColor: colors.sand },
  option: { padding: 18, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, backgroundColor: colors.white },
  pending: { borderColor: colors.chocolate },
  correct: { backgroundColor: colors.success, borderColor: colors.success },
  wrong: { backgroundColor: colors.danger, borderColor: colors.danger },
});

import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInRight, FadeOutLeft, useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, Text } from '@/components';
import {
  BasicsFields, BrandsField, BudgetField, ColorsField, FitField, InterestsField, NameFields, PrivacyFields, StylesField,
  type FieldProps,
} from '@/features/style-profile/fields';
import { formFrom, saveProfile, saveStyleProfile, usernameError, type StyleForm } from '@/features/style-profile/form';
import { useAuth } from '@/lib/auth';
import { colors, radius } from '@/theme';

type Step = {
  key: string;
  title: string;
  subtitle: string;
  Field: React.ComponentType<FieldProps & { error?: string | null }>;
  canContinue: (f: StyleForm) => boolean;
};

const STEPS: Step[] = [
  { key: 'name', title: 'Hoe mogen we je noemen?', subtitle: 'Je gebruikersnaam is zichtbaar in de community.', Field: NameFields, canContinue: (f) => !usernameError(f.username) },
  { key: 'basics', title: 'Even kennismaken', subtitle: 'Zo stemmen we advies, maten en webshops op je af.', Field: BasicsFields, canContinue: (f) => !!f.country && !!f.language && !!f.age_range },
  { key: 'styles', title: 'Welke stijlen spreken je aan?', subtitle: 'Kies er zoveel als je wilt.', Field: StylesField, canContinue: (f) => f.styles.length > 0 },
  { key: 'colors', title: 'Je favoriete kleuren', subtitle: 'De kleuren die je graag draagt.', Field: ColorsField, canContinue: (f) => f.colors.length > 0 },
  { key: 'fit', title: 'Welke pasvorm draag je graag?', subtitle: 'Kies wat jou het fijnst zit.', Field: FitField, canContinue: () => true },
  { key: 'budget', title: 'Wat is je budget?', subtitle: 'Voor nieuwe items die we je laten zien.', Field: BudgetField, canContinue: (f) => !!f.budget },
  { key: 'brands', title: 'Je favoriete merken', subtitle: 'Optioneel — voeg gerust je eigen merken toe.', Field: BrandsField, canContinue: () => true },
  { key: 'interests', title: 'Waar ben je in geïnteresseerd?', subtitle: 'We stemmen inspiratie en challenges hierop af.', Field: InterestsField, canContinue: () => true },
  { key: 'privacy', title: 'Jouw privacy', subtitle: 'Je kunt dit altijd aanpassen in je profiel.', Field: PrivacyFields, canContinue: () => true },
];

export default function Onboarding() {
  const { session, profile, styleProfile, refresh, signOut } = useAuth();
  const [form, setForm] = useState<StyleForm>(() => formFrom(profile, styleProfile));
  const [index, setIndex] = useState(0);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const step = STEPS[index];
  const isLast = index === STEPS.length - 1;
  const userId = session!.user.id;

  const set = (patch: Partial<StyleForm>) => setForm((f) => ({ ...f, ...patch }));

  const progress = useAnimatedStyle(() => ({
    width: withTiming(`${((index + 1) / STEPS.length) * 100}%`, { duration: 400 }),
  }));

  const next = async () => {
    setError(null);
    // Claim the username right away so conflicts show up on the first step.
    if (step.key === 'name') {
      const err = usernameError(form.username);
      if (err) return setError(err);
      setSaving(true);
      const saveErr = await saveProfile(userId, form);
      setSaving(false);
      if (saveErr) return setError(saveErr);
    }
    if (!isLast) return setIndex(index + 1);

    setSaving(true);
    const styleErr = await saveStyleProfile(userId, form);
    const profileErr = styleErr ? null : await saveProfile(userId, form, { onboarding_completed: true });
    if (styleErr || profileErr) {
      setSaving(false);
      return setError(styleErr ?? profileErr);
    }
    await refresh(); // root layout now sends the user to the tabs
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.page}>
          <View style={styles.header}>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={index === 0 ? 'Uitloggen' : 'Vorige stap'}
              onPress={() => (index === 0 ? signOut() : setIndex(index - 1))}
              hitSlop={12}
            >
              <Ionicons name={index === 0 ? 'close' : 'chevron-back'} size={24} color={colors.chocolate} />
            </Pressable>
            <Text variant="label">Stap {index + 1} van {STEPS.length}</Text>
            <View style={{ width: 24 }} />
          </View>
          <View style={styles.track}>
            <Animated.View style={[styles.fill, progress]} />
          </View>

          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ paddingBottom: 24 }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
            <Animated.View key={step.key} entering={FadeInRight.duration(350)} exiting={FadeOutLeft.duration(200)} style={{ gap: 24 }}>
              <View style={{ gap: 8, marginTop: 24 }}>
                <Text variant="h1">{step.title}</Text>
                <Text color={colors.muted}>{step.subtitle}</Text>
              </View>
              <step.Field form={form} set={set} error={step.key === 'name' ? error : undefined} />
            </Animated.View>
          </ScrollView>

          {error && step.key !== 'name' ? <Text color={colors.danger} style={{ marginBottom: 8 }}>{error}</Text> : null}
          <Button
            title={isLast ? 'Klaar — naar mijn VELA' : 'Verder'}
            onPress={next}
            loading={saving}
            disabled={!step.canContinue(form)}
            style={{ marginBottom: 12 }}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.ivory },
  page: { flex: 1, width: '100%', maxWidth: 640, alignSelf: 'center', paddingHorizontal: 24 },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 },
  track: { height: 3, borderRadius: radius.pill, backgroundColor: colors.line, overflow: 'hidden' },
  fill: { height: '100%', backgroundColor: colors.chocolate },
});

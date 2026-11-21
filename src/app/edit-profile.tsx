import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { Button, Screen, Text } from '@/components';
import {
  BasicsFields, BrandsField, BudgetField, ColorsField, FitField, InterestsField, NameFields, PrivacyFields, StylesField,
} from '@/features/style-profile/fields';
import { formFrom, saveProfile, saveStyleProfile, usernameError, type StyleForm } from '@/features/style-profile/form';
import { useAuth } from '@/lib/auth';
import { colors } from '@/theme';

const SECTIONS = [
  { title: 'Profiel', Field: NameFields },
  { title: 'Over jou', Field: BasicsFields },
  { title: 'Stijlen', Field: StylesField },
  { title: 'Kleuren', Field: ColorsField },
  { title: 'Pasvorm', Field: FitField },
  { title: 'Budget', Field: BudgetField },
  { title: 'Merken', Field: BrandsField },
  { title: 'Interesses', Field: InterestsField },
  { title: 'Privacy', Field: PrivacyFields },
];

export default function EditProfile() {
  const { session, profile, styleProfile, refresh } = useAuth();
  const [form, setForm] = useState<StyleForm>(() => formFrom(profile, styleProfile));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (patch: Partial<StyleForm>) => setForm((f) => ({ ...f, ...patch }));

  const save = async () => {
    const uErr = usernameError(form.username);
    if (uErr) return setError(uErr);
    setSaving(true);
    const err = (await saveProfile(session!.user.id, form)) ?? (await saveStyleProfile(session!.user.id, form));
    setSaving(false);
    if (err) return setError(err);
    await refresh();
    router.back();
  };

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: 12 }}>
        <Pressable onPress={() => router.back()} hitSlop={12} accessibilityRole="button" accessibilityLabel="Terug">
          <Ionicons name="chevron-back" size={26} color={colors.chocolate} />
        </Pressable>
        <Text variant="label">Stijlprofiel</Text>
        <View style={{ width: 26 }} />
      </View>
      <Text variant="h1" style={{ marginVertical: 12 }}>Bewerk je profiel</Text>
      <View style={{ gap: 36 }}>
        {SECTIONS.map(({ title, Field }) => (
          <View key={title} style={{ gap: 14 }}>
            <Text variant="h2">{title}</Text>
            <Field form={form} set={set} />
          </View>
        ))}
      </View>
      {error ? <Text color={colors.danger} style={{ marginTop: 24 }}>{error}</Text> : null}
      <Button title="Opslaan" onPress={save} loading={saving} style={{ marginTop: 24 }} />
    </Screen>
  );
}

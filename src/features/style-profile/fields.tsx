import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { useState } from 'react';
import { Pressable, StyleSheet, Switch, View } from 'react-native';
import { Chip, Input, Text } from '@/components';
import {
  AGE_RANGES, BRAND_SUGGESTIONS, BUDGETS, COLORS, COUNTRIES, FITS, INTERESTS, LANGUAGES, STYLES, STYLE_IMAGES,
} from '@/constants/options';
import { colors, fonts, radius, shadow } from '@/theme';
import { toggle, type StyleForm } from './form';

export type FieldProps = { form: StyleForm; set: (patch: Partial<StyleForm>) => void };

function Group({ label, children }: { label?: string; children: React.ReactNode }) {
  return (
    <View style={{ gap: 12 }}>
      {label ? <Text variant="label">{label}</Text> : null}
      <View style={styles.wrap}>{children}</View>
    </View>
  );
}

export function NameFields({ form, set, error }: FieldProps & { error?: string | null }) {
  return (
    <View style={{ gap: 16 }}>
      <Input
        label="Gebruikersnaam"
        value={form.username}
        onChangeText={(username) => set({ username: username.replace(/\s/g, '') })}
        autoCapitalize="none"
        autoCorrect={false}
        placeholder="bijv. sophie.style"
        error={error}
      />
      <Input
        label="Naam (zo begroeten we je)"
        value={form.display_name}
        onChangeText={(display_name) => set({ display_name })}
        placeholder="Sophie"
        autoComplete="given-name"
      />
    </View>
  );
}

export function BasicsFields({ form, set }: FieldProps) {
  return (
    <View style={{ gap: 24 }}>
      <Group label="Land">
        {COUNTRIES.map((c) => (
          <Chip key={c} label={c} selected={form.country === c} onPress={() => set({ country: c })} />
        ))}
      </Group>
      <Group label="Taal">
        {LANGUAGES.map((l) => (
          <Chip key={l.value} label={l.label} selected={form.language === l.value} onPress={() => set({ language: l.value })} />
        ))}
      </Group>
      <Group label="Leeftijd">
        {AGE_RANGES.map((a) => (
          <Chip key={a} label={a} selected={form.age_range === a} onPress={() => set({ age_range: a })} />
        ))}
      </Group>
    </View>
  );
}

export function StylesField({ form, set }: FieldProps) {
  return (
    <View style={styles.grid}>
      {STYLES.map((s) => {
        const selected = form.styles.includes(s);
        const base = STYLE_IMAGES[s];
        return (
          <Pressable
            key={s}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: selected }}
            onPress={() => set({ styles: toggle(form.styles, s) })}
            style={({ pressed }) => [styles.tile, { transform: [{ scale: pressed ? 0.97 : 1 }] }]}
          >
            <LinearGradient colors={[base, colors.champagne]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }} style={StyleSheet.absoluteFill} />
            <LinearGradient colors={['transparent', 'rgba(59,42,32,0.62)']} style={StyleSheet.absoluteFill} />
            <View style={[styles.tileOverlay, selected && { backgroundColor: 'rgba(59,42,32,0.45)' }]} />
            {selected ? (
              <View style={styles.check}>
                <Ionicons name="checkmark" size={14} color={colors.chocolate} />
              </View>
            ) : null}
            <Text style={styles.tileText}>{s}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function ColorsField({ form, set }: FieldProps) {
  return (
    <Group>
      {COLORS.map((c) => (
        <Chip key={c.name} label={c.name} swatch={c.hex} selected={form.colors.includes(c.name)} onPress={() => set({ colors: toggle(form.colors, c.name) })} />
      ))}
    </Group>
  );
}

export function FitField({ form, set }: FieldProps) {
  return (
    <Group>
      {FITS.map((f) => (
        <Chip key={f} label={f} selected={form.fit.includes(f)} onPress={() => set({ fit: toggle(form.fit, f) })} />
      ))}
    </Group>
  );
}

export function BudgetField({ form, set }: FieldProps) {
  return (
    <View style={{ gap: 12 }}>
      {BUDGETS.map((b) => {
        const selected = form.budget === b.value;
        return (
          <Pressable
            key={b.value}
            accessibilityRole="radio"
            accessibilityState={{ selected }}
            onPress={() => set({ budget: b.value })}
            style={[styles.option, selected && styles.optionSelected]}
          >
            <Text variant="h3" color={selected ? colors.ivory : colors.chocolate}>{b.hint}</Text>
            <Text style={{ fontFamily: fonts.sansMedium }} color={selected ? colors.ivory : colors.chocolate}>{b.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function BrandsField({ form, set }: FieldProps) {
  const [custom, setCustom] = useState('');
  const all = Array.from(new Set([...BRAND_SUGGESTIONS, ...form.brands]));
  const add = () => {
    const v = custom.trim();
    if (v && !form.brands.includes(v)) set({ brands: [...form.brands, v] });
    setCustom('');
  };
  return (
    <View style={{ gap: 16 }}>
      <Group>
        {all.map((b) => (
          <Chip key={b} label={b} selected={form.brands.includes(b)} onPress={() => set({ brands: toggle(form.brands, b) })} />
        ))}
      </Group>
      <Input
        placeholder="Ander merk toevoegen…"
        value={custom}
        onChangeText={setCustom}
        onSubmitEditing={add}
        returnKeyType="done"
      />
    </View>
  );
}

export function InterestsField({ form, set }: FieldProps) {
  return (
    <Group>
      {INTERESTS.map((i) => (
        <Chip key={i} label={i} selected={form.interests.includes(i)} onPress={() => set({ interests: toggle(form.interests, i) })} />
      ))}
    </Group>
  );
}

function ToggleRow({ title, text, value, onChange }: { title: string; text: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <View style={styles.toggleRow}>
      <View style={{ flex: 1, gap: 4 }}>
        <Text style={{ fontFamily: fonts.sansSemiBold }}>{title}</Text>
        <Text variant="small">{text}</Text>
      </View>
      <Switch
        value={value}
        onValueChange={onChange}
        trackColor={{ true: colors.chocolate, false: colors.line }}
        thumbColor={colors.white}
        {...({ activeThumbColor: colors.white } as object)}
        accessibilityLabel={title}
      />
    </View>
  );
}

export function PrivacyFields({ form, set }: FieldProps) {
  return (
    <View style={{ gap: 12 }}>
      <ToggleRow
        title="Privéprofiel"
        text="Alleen volgers die jij goedkeurt zien je posts."
        value={form.is_private}
        onChange={(is_private) => set({ is_private })}
      />
      <ToggleRow
        title="Persoonlijk AI-advies"
        text="Gebruik mijn stijlprofiel en kledingkast voor persoonlijk advies."
        value={form.allow_personalized_ai}
        onChange={(allow_personalized_ai) => set({ allow_personalized_ai })}
      />
      <ToggleRow
        title="Weer op basis van locatie"
        text="Gebruik mijn locatie alleen om het weer op te halen voor mijn dagelijkse outfit."
        value={form.allow_location_weather}
        onChange={(allow_location_weather) => set({ allow_location_weather })}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  tile: {
    width: '47.5%',
    aspectRatio: 1.15,
    borderRadius: radius.lg,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    padding: 14,
    ...shadow,
  },
  tileOverlay: { ...StyleSheet.absoluteFill, backgroundColor: 'transparent' },
  tileText: { fontFamily: fonts.serifSemiBold, fontSize: 20, color: colors.ivory },
  check: {
    position: 'absolute',
    top: 12,
    right: 12,
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.ivory,
    alignItems: 'center',
    justifyContent: 'center',
  },
  option: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 18,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: colors.white,
  },
  optionSelected: { backgroundColor: colors.chocolate, borderColor: colors.chocolate },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    padding: 16,
    borderRadius: radius.md,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.line,
  },
});

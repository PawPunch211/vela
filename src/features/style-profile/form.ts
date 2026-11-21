import { supabase } from '@/lib/supabase';
import type { Budget, Profile, StyleProfile } from '@/lib/types';

export type StyleForm = {
  username: string;
  display_name: string;
  is_private: boolean;
  country: string | null;
  language: string | null;
  age_range: string | null;
  styles: string[];
  colors: string[];
  fit: string[];
  budget: Budget | null;
  brands: string[];
  interests: string[];
  allow_personalized_ai: boolean;
  allow_location_weather: boolean;
};

export function formFrom(profile: Profile | null, sp: StyleProfile | null): StyleForm {
  return {
    username: profile?.username ?? '',
    display_name: profile?.display_name ?? '',
    is_private: profile?.is_private ?? false,
    country: sp?.country ?? null,
    language: sp?.language ?? 'nl',
    age_range: sp?.age_range ?? null,
    styles: sp?.styles ?? [],
    colors: sp?.colors ?? [],
    fit: sp?.fit ?? [],
    budget: sp?.budget ?? null,
    brands: sp?.brands ?? [],
    interests: sp?.interests ?? [],
    allow_personalized_ai: sp?.allow_personalized_ai ?? true,
    allow_location_weather: sp?.allow_location_weather ?? false,
  };
}

export const USERNAME_RE = /^[a-zA-Z0-9_.]{3,24}$/;

export function usernameError(username: string): string | null {
  if (!username) return 'Kies een gebruikersnaam.';
  if (!USERNAME_RE.test(username)) return '3–24 tekens: letters, cijfers, punt of underscore.';
  return null;
}

/** Saves the public profile fields. Returns a user-friendly error or null. */
export async function saveProfile(userId: string, form: StyleForm, extra?: { onboarding_completed?: boolean }) {
  const { error } = await supabase
    .from('profiles')
    .update({
      username: form.username.trim(),
      display_name: form.display_name.trim() || null,
      is_private: form.is_private,
      ...extra,
    })
    .eq('id', userId);
  if (error?.code === '23505') return 'Deze gebruikersnaam is al bezet.';
  return error ? error.message : null;
}

export async function saveStyleProfile(userId: string, form: StyleForm) {
  const { error } = await supabase
    .from('style_profiles')
    .update({
      country: form.country,
      language: form.language,
      age_range: form.age_range,
      styles: form.styles,
      colors: form.colors,
      fit: form.fit,
      budget: form.budget,
      brands: form.brands,
      interests: form.interests,
      allow_personalized_ai: form.allow_personalized_ai,
      allow_location_weather: form.allow_location_weather,
    })
    .eq('user_id', userId);
  return error ? error.message : null;
}

export function toggle(list: string[], value: string, max?: number) {
  if (list.includes(value)) return list.filter((v) => v !== value);
  if (max && list.length >= max) return list;
  return [...list, value];
}

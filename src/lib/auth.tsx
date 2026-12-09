import type { Session } from '@supabase/supabase-js';
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { supabase, isSupabaseConfigured } from './supabase';
import type { Profile, StyleProfile } from './types';

type AuthState = {
  initialized: boolean;
  session: Session | null;
  profile: Profile | null;
  styleProfile: StyleProfile | null;
  /** True while the profile of the signed-in user is still loading. */
  profileLoading: boolean;
  refresh: () => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthState | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [initialized, setInitialized] = useState(!isSupabaseConfigured);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [styleProfile, setStyleProfile] = useState<StyleProfile | null>(null);
  const [loadedFor, setLoadedFor] = useState<string | null>(null);

  const loadProfile = useCallback(async (userId: string | undefined) => {
    if (!userId) {
      setProfile(null);
      setStyleProfile(null);
      setLoadedFor(null);
      return;
    }
    const [p, s] = await Promise.all([
      supabase.from('profiles').select('*').eq('id', userId).maybeSingle(),
      supabase.from('style_profiles').select('*').eq('user_id', userId).maybeSingle(),
    ]);
    setProfile((p.data as Profile) ?? null);
    setStyleProfile((s.data as StyleProfile) ?? null);
    setLoadedFor(userId);
  }, []);

  useEffect(() => {
    if (!isSupabaseConfigured) return;
    let active = true;

    supabase.auth.getSession().then(async ({ data }) => {
      if (!active) return;
      setSession(data.session);
      await loadProfile(data.session?.user.id);
      if (active) setInitialized(true);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next);
      // Defer DB calls out of the auth callback (recommended by Supabase).
      setTimeout(() => {
        loadProfile(next?.user.id);
      }, 0);
    });

    return () => {
      active = false;
      sub.subscription.unsubscribe();
    };
  }, [loadProfile]);

  const userId = session?.user.id;
  const refresh = useCallback(() => loadProfile(userId), [loadProfile, userId]);

  const value = useMemo<AuthState>(
    () => ({
      initialized,
      session,
      profile,
      styleProfile,
      profileLoading: !!session && loadedFor !== session.user.id,
      refresh,
      signOut: async () => {
        await supabase.auth.signOut();
        setProfile(null);
        setStyleProfile(null);
      },
    }),
    [initialized, session, profile, styleProfile, loadedFor, refresh],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside <AuthProvider>');
  return ctx;
}

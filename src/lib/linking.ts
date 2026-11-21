import * as Linking from 'expo-linking';
import { useEffect } from 'react';
import { Platform } from 'react-native';
import { supabase } from './supabase';

/** URL that Supabase e-mails (confirm sign-up, reset password) link back to. */
export function authRedirect(path: string) {
  return Linking.createURL(path);
}

/**
 * On iOS/Android the e-mail link opens the app with the tokens in the URL
 * fragment (#access_token=...&refresh_token=...). Turn them into a session.
 * On web, supabase-js does this itself (detectSessionInUrl).
 */
export function useAuthDeepLinks() {
  const url = Linking.useLinkingURL();
  useEffect(() => {
    if (Platform.OS === 'web' || !url) return;
    const fragment = url.split('#')[1] ?? url.split('?')[1];
    if (!fragment) return;
    const params = new URLSearchParams(fragment);
    const access_token = params.get('access_token');
    const refresh_token = params.get('refresh_token');
    if (access_token && refresh_token) {
      supabase.auth.setSession({ access_token, refresh_token }).catch(() => {});
    }
  }, [url]);
}

import { admin } from './supabase.ts';

export type AiKind = 'analyze_item' | 'style_studio' | 'daily_outfit' | 'beauty_advice';

const DAILY_LIMIT: Record<AiKind, number> = {
  analyze_item: 60,
  style_studio: 20,
  daily_outfit: 10,
  beauty_advice: 20,
};

/** Throws when the user has used this AI feature too often in the last 24 hours. */
export async function checkLimit(userId: string, kind: AiKind) {
  const since = new Date(Date.now() - 24 * 3600 * 1000).toISOString();
  const { count } = await admin
    .from('ai_requests')
    .select('id', { count: 'exact', head: true })
    .eq('user_id', userId)
    .eq('kind', kind)
    .gte('created_at', since);
  if ((count ?? 0) >= DAILY_LIMIT[kind]) {
    throw new Error('Je hebt je daglimiet voor deze functie bereikt. Morgen kan het weer!');
  }
}

export async function logRequest(userId: string, kind: AiKind, input: unknown, output: unknown) {
  await admin.from('ai_requests').insert({ user_id: userId, kind, input, output });
}

import { supabase } from '@/lib/supabase';

export const REPORT_REASONS = [
  { value: 'spam', label: 'Spam of reclame' },
  { value: 'nudity', label: 'Naaktheid of seksuele inhoud' },
  { value: 'harassment', label: 'Pesten of intimidatie' },
  { value: 'hate', label: 'Haatzaaiende inhoud' },
  { value: 'violence', label: 'Geweld of bedreiging' },
  { value: 'self_harm', label: 'Zelfbeschadiging' },
  { value: 'ip', label: 'Inbreuk op auteursrecht' },
  { value: 'other', label: 'Iets anders' },
] as const;

export type ReportReason = (typeof REPORT_REASONS)[number]['value'];

export async function report(targetType: 'post' | 'user', targetId: string, reason: ReportReason, details?: string) {
  const { error } = await supabase.from('reports').insert({ target_type: targetType, target_id: targetId, reason, details: details || null });
  if (error) throw new Error(error.message);
}

export async function block(userId: string) {
  const { error } = await supabase.from('blocks').insert({ blocked_id: userId, blocker_id: (await supabase.auth.getUser()).data.user!.id });
  if (error && error.code !== '23505') throw new Error(error.message);
}

export async function unblock(myId: string, userId: string) {
  await supabase.from('blocks').delete().eq('blocker_id', myId).eq('blocked_id', userId);
}

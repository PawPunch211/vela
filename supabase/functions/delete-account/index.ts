// Permanently deletes the signed-in user's account and all their data.
// Required by the App Store / Google Play. Database rows cascade from auth.users;
// storage files are removed here first.
import { corsHeaders, json } from '../_shared/cors.ts';
import { admin, getUser } from '../_shared/supabase.ts';

const BUCKETS = ['wardrobe', 'posts', 'avatars', 'moodboards'];

async function removeFolder(bucket: string, folder: string) {
  // Storage lists max 1000 per call; loop until empty.
  for (;;) {
    const { data, error } = await admin.storage.from(bucket).list(folder, { limit: 1000 });
    if (error || !data?.length) return;
    const paths = data.map((f) => `${folder}/${f.name}`);
    const { error: rmError } = await admin.storage.from(bucket).remove(paths);
    if (rmError) throw rmError;
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  if (req.method !== 'POST') return json({ error: 'Method not allowed' }, 405);

  const user = await getUser(req);
  if (!user) return json({ error: 'Niet ingelogd' }, 401);

  try {
    for (const bucket of BUCKETS) await removeFolder(bucket, user.id);
    const { error } = await admin.auth.admin.deleteUser(user.id);
    if (error) throw error;
    return json({ ok: true });
  } catch (e) {
    console.error('delete-account failed', e);
    return json({ error: 'Account verwijderen is mislukt. Probeer het later opnieuw.' }, 500);
  }
});

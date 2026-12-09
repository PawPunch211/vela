// Looks at a wardrobe photo and fills in category, colours, material, style.
// The brand is only filled in when a label/logo is clearly readable — never guessed.
import { encodeBase64 } from 'jsr:@std/encoding@1/base64';
import { AiError, askJson } from '../_shared/claude.ts';
import { corsHeaders, json } from '../_shared/cors.ts';
import { checkLimit, logRequest } from '../_shared/limits.ts';
import { admin, getUser } from '../_shared/supabase.ts';

const CATEGORIES = ['top', 'bottom', 'dress', 'outerwear', 'shoes', 'bag', 'accessory', 'jewelry', 'swimwear', 'activewear', 'other'];
const STYLES = ['Old Money', 'Elegant', 'Casual Chic', 'Minimalist', 'Streetwear', 'Feminine', 'Bohemian', 'Classic', 'Sporty', 'Trendy'];
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['is_clothing', 'name', 'category', 'subcategory', 'colors', 'material', 'styles', 'seasons', 'visible_brand'],
  properties: {
    is_clothing: { type: 'boolean', description: 'False if the photo does not show a clothing item, shoes, bag or accessory.' },
    name: { type: 'string', description: 'Short Dutch name, e.g. "Camel wollen jas".' },
    category: { type: 'string', enum: CATEGORIES },
    subcategory: { type: 'string', description: 'e.g. blazer, jeans, sneakers, midi dress' },
    colors: { type: 'array', items: { type: 'string' }, description: 'Main colours in English, most dominant first (max 3).' },
    material: { type: 'string', description: 'Most likely material, e.g. wool, cotton, denim, leather. Use "unknown" if unclear.' },
    styles: { type: 'array', items: { type: 'string', enum: STYLES }, description: '1 to 3 matching styles.' },
    seasons: { type: 'array', items: { type: 'string', enum: SEASONS } },
    visible_brand: {
      anyOf: [{ type: 'string' }, { type: 'null' }],
      description: 'Only a brand name that is clearly READABLE on a label or logo in the photo. Otherwise null. Never guess.',
    },
  },
};

type Analysis = {
  is_clothing: boolean; name: string; category: string; subcategory: string; colors: string[];
  material: string; styles: string[]; seasons: string[]; visible_brand: string | null;
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const user = await getUser(req);
  if (!user) return json({ error: 'Niet ingelogd' }, 401);

  let itemId: string | undefined;
  try {
    ({ item_id: itemId } = await req.json());
    if (!itemId) return json({ error: 'item_id ontbreekt' }, 400);

    // Only the owner's own item.
    const { data: item } = await admin
      .from('wardrobe_items').select('id, user_id, image_path, brand').eq('id', itemId).eq('user_id', user.id).maybeSingle();
    if (!item) return json({ error: 'Kledingstuk niet gevonden' }, 404);

    await checkLimit(user.id, 'analyze_item');

    const { data: file, error: dlError } = await admin.storage.from('wardrobe').download(item.image_path);
    if (dlError || !file) throw new Error('Foto niet gevonden');
    const base64 = encodeBase64(new Uint8Array(await file.arrayBuffer()));

    const result = await askJson<Analysis>({
      system:
        'You are a fashion expert who catalogues clothing for a digital wardrobe app. Describe only what you can see. ' +
        'Never invent a brand: fill visible_brand only when a label or logo is clearly readable in the photo.',
      content: [
        { type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data: base64 } },
        { type: 'text', text: 'Catalogue this item for the wardrobe.' },
      ],
      schema,
      effort: 'low',
      maxTokens: 4000,
    });

    const update = result.is_clothing
      ? {
          name: result.name.slice(0, 80),
          category: CATEGORIES.includes(result.category) ? result.category : 'other',
          subcategory: result.subcategory.slice(0, 60),
          colors: result.colors.slice(0, 3),
          material: result.material === 'unknown' ? null : result.material.slice(0, 60),
          styles: result.styles.filter((s) => STYLES.includes(s)).slice(0, 3),
          seasons: result.seasons.filter((s) => SEASONS.includes(s)),
          // keep a brand the user typed; otherwise only a clearly visible one
          brand: item.brand ?? result.visible_brand ?? null,
          ai_status: 'done',
          ai_raw: result,
        }
      : { ai_status: 'skipped', ai_raw: result };

    await admin.from('wardrobe_items').update(update).eq('id', item.id);
    await logRequest(user.id, 'analyze_item', { item_id: item.id }, result);
    return json({ ok: true, is_clothing: result.is_clothing });
  } catch (e) {
    if (itemId) await admin.from('wardrobe_items').update({ ai_status: 'failed' }).eq('id', itemId).eq('user_id', user.id);
    const message = e instanceof AiError || e instanceof Error ? e.message : 'Onbekende fout';
    console.error('analyze-clothing', e);
    return json({ error: message }, 500);
  }
});

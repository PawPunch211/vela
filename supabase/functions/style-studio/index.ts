// Creates complete outfits from the user's OWN wardrobe plus REAL products from
// the `products` table (affiliate feeds). The AI may only pick from the IDs we
// send it; every ID is validated again here before anything is saved.
//
// mode "studio": 3 outfits for a chosen style / occasion / budget (optionally around one item)
// mode "daily":  1 outfit for today, based on the weather and occasion
import { AiError, askJson } from '../_shared/claude.ts';
import { corsHeaders, json } from '../_shared/cors.ts';
import { checkLimit, logRequest } from '../_shared/limits.ts';
import { admin, getUser } from '../_shared/supabase.ts';

type Body = {
  mode?: 'studio' | 'daily';
  item_id?: string;
  style?: string;
  occasion?: string;
  budget?: 'low' | 'medium' | 'high' | 'luxury';
  weather?: { temperature: number; description: string; precipitation_chance?: number; city?: string } | null;
};

type AiOutfit = {
  title: string;
  description: string;
  items: { source: 'wardrobe' | 'product'; id: string; slot: string; note: string }[];
};

// Maximum price per new item, per budget.
const PRICE_CAP: Record<string, number | null> = { low: 60, medium: 150, high: 400, luxury: null };

const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['outfits'],
  properties: {
    outfits: {
      type: 'array',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'description', 'items'],
        properties: {
          title: { type: 'string', description: 'Short, stylish Dutch title.' },
          description: { type: 'string', description: 'Dutch, 1-3 sentences: why it works and how to wear it.' },
          items: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['source', 'id', 'slot', 'note'],
              properties: {
                source: { type: 'string', enum: ['wardrobe', 'product'] },
                id: { type: 'string', description: 'Exactly an id from the provided lists.' },
                slot: { type: 'string', enum: ['top', 'bottom', 'dress', 'outerwear', 'shoes', 'bag', 'accessory', 'jewelry'] },
                note: { type: 'string', description: 'Dutch styling tip for this piece (max 1 sentence).' },
              },
            },
          },
        },
      },
    },
  },
};

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const user = await getUser(req);
  if (!user) return json({ error: 'Niet ingelogd' }, 401);

  try {
    const body = (await req.json()) as Body;
    const mode = body.mode === 'daily' ? 'daily' : 'studio';
    await checkLimit(user.id, mode === 'daily' ? 'daily_outfit' : 'style_studio');

    const { data: sp } = await admin.from('style_profiles').select('*').eq('user_id', user.id).maybeSingle();
    const personal = sp?.allow_personalized_ai !== false;
    const budget = body.budget ?? sp?.budget ?? 'medium';

    const { data: wardrobe } = await admin
      .from('wardrobe_items')
      .select('id, name, category, subcategory, colors, material, styles, seasons, brand, times_worn')
      .eq('user_id', user.id)
      .order('times_worn', { ascending: true })
      .limit(200);
    const items = wardrobe ?? [];

    let seed = null as (typeof items)[number] | null;
    if (body.item_id) {
      seed = items.find((i) => i.id === body.item_id) ?? null;
      if (!seed) return json({ error: 'Dit kledingstuk staat niet in je kast.' }, 404);
    }

    // Candidate products — only real rows from the affiliate feeds.
    const cap = PRICE_CAP[budget];
    const productCols = 'id, name, brand, price, currency, category, colors, styles, shop_name';
    let pq = admin.from('products').select(productCols).eq('in_stock', true).order('updated_at', { ascending: false }).limit(80);
    if (cap) pq = pq.lte('price', cap);
    if (body.style) pq = pq.overlaps('styles', [body.style]);
    let { data: products } = await pq;
    if ((products?.length ?? 0) < 15) {
      let fallback = admin.from('products').select(productCols).eq('in_stock', true).order('updated_at', { ascending: false }).limit(80);
      if (cap) fallback = fallback.lte('price', cap);
      ({ data: products } = await fallback);
    }
    const productList = products ?? [];

    if (items.length === 0 && productList.length === 0) {
      return json({ error: 'Voeg eerst een paar kledingstukken toe aan je kast.' }, 400);
    }

    const count = mode === 'daily' ? 1 : 3;
    const request = mode === 'daily'
      ? {
          task: 'Create 1 outfit for today. Use mostly the wardrobe; at most 1 product, only if something essential is missing.',
          occasion: body.occasion ?? 'everyday',
          weather: body.weather ?? 'unknown',
        }
      : {
          task: `Create exactly ${count} different, complete outfits.` +
            (seed ? ` Every outfit must include the wardrobe item ${seed.id}.` : '') +
            ' Combine wardrobe pieces with new products where it helps. Vary the outfits.',
          style: body.style ?? null,
          occasion: body.occasion ?? null,
          budget,
        };

    const result = await askJson<{ outfits: AiOutfit[] }>({
      system:
        'You are VELA, a warm, expert personal stylist for women. Write all text in Dutch.\n' +
        'STRICT RULES:\n' +
        '- Only use items from WARDROBE or PRODUCTS below, referenced by their exact id.\n' +
        '- Never invent products, brands, prices, shops or links. Do not mention brands or prices in your text.\n' +
        '- If there are no suitable products, build the outfit from the wardrobe only.\n' +
        '- A complete outfit has either a dress or a top + bottom, plus shoes; add outerwear/bag/accessories when useful.',
      content: JSON.stringify({
        request,
        user_profile: personal && sp
          ? { styles: sp.styles, colors: sp.colors, fit: sp.fit, interests: sp.interests, country: sp.country }
          : null,
        WARDROBE: items,
        PRODUCTS: productList.map(({ id, name, category, colors, styles }) => ({ id, name, category, colors, styles })),
      }),
      schema,
      effort: 'medium',
      maxTokens: 12000,
    });

    // Validate every reference against what we actually sent.
    const wardrobeIds = new Set(items.map((i) => i.id));
    const productIds = new Set(productList.map((p) => p.id));
    const outfits = result.outfits.slice(0, count).map((o) => {
      const seen = new Set<string>();
      const valid = o.items.filter((it) => {
        const ok = it.source === 'wardrobe' ? wardrobeIds.has(it.id) : productIds.has(it.id);
        if (!ok || seen.has(it.id)) return false;
        seen.add(it.id);
        return true;
      });
      if (seed && !seen.has(seed.id)) valid.unshift({ source: 'wardrobe', id: seed.id, slot: seed.category ?? 'top', note: '' });
      return { ...o, items: valid };
    }).filter((o) => o.items.length > 0);

    if (!outfits.length) throw new AiError('Er kon geen outfit worden samengesteld. Voeg meer items toe en probeer het opnieuw.');

    const ids: string[] = [];
    for (const o of outfits) {
      const { data: outfit, error } = await admin.from('outfits').insert({
        user_id: user.id,
        title: o.title.slice(0, 80),
        description: o.description.slice(0, 600),
        occasion: body.occasion ?? null,
        style: body.style ?? null,
        budget,
        source: mode,
        weather: body.weather ?? null,
      }).select('id').single();
      if (error) throw error;
      ids.push(outfit.id);
      await admin.from('outfit_items').insert(o.items.map((it, position) => ({
        outfit_id: outfit.id,
        wardrobe_item_id: it.source === 'wardrobe' ? it.id : null,
        product_id: it.source === 'product' ? it.id : null,
        slot: it.slot,
        note: it.note?.slice(0, 200) || null,
        position,
      })));
    }

    await logRequest(user.id, mode === 'daily' ? 'daily_outfit' : 'style_studio', body, { outfit_ids: ids });
    return json({ outfit_ids: ids, products_available: productList.length > 0 });
  } catch (e) {
    console.error('style-studio', e);
    return json({ error: e instanceof Error ? e.message : 'Onbekende fout' }, 500);
  }
});

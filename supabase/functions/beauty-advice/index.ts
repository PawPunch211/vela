// Personal hair, make-up and skincare advice. General guidance only:
// no brand or product names (products only come from the products table),
// and no medical diagnoses.
import { AiError, askJson } from '../_shared/claude.ts';
import { corsHeaders, json } from '../_shared/cors.ts';
import { checkLimit, logRequest } from '../_shared/limits.ts';
import { admin, getUser } from '../_shared/supabase.ts';

const TOPICS = { hair: 'hair', makeup: 'make-up', skincare: 'skincare' } as const;

const schema = {
  type: 'object',
  additionalProperties: false,
  required: ['title', 'intro', 'steps', 'tips', 'avoid', 'see_professional'],
  properties: {
    title: { type: 'string' },
    intro: { type: 'string', description: '1-2 sentences.' },
    steps: {
      type: 'array',
      description: '3 to 6 steps of a routine or look.',
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['title', 'text'],
        properties: { title: { type: 'string' }, text: { type: 'string' } },
      },
    },
    tips: { type: 'array', items: { type: 'string' }, description: '2 to 4 short tips.' },
    avoid: { type: 'array', items: { type: 'string' }, description: '0 to 3 things to avoid.' },
    see_professional: { type: 'boolean', description: 'True if the question suggests a skin/scalp condition a dermatologist or doctor should look at.' },
  },
};

type Advice = { title: string; intro: string; steps: { title: string; text: string }[]; tips: string[]; avoid: string[]; see_professional: boolean };

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders });
  const user = await getUser(req);
  if (!user) return json({ error: 'Niet ingelogd' }, 401);

  try {
    const body = await req.json() as { topic: keyof typeof TOPICS; answers?: Record<string, string>; question?: string };
    if (!(body.topic in TOPICS)) return json({ error: 'Onbekend onderwerp' }, 400);
    const question = (body.question ?? '').slice(0, 500);
    const answers = Object.fromEntries(Object.entries(body.answers ?? {}).slice(0, 8).map(([k, v]) => [k.slice(0, 40), String(v).slice(0, 80)]));

    await checkLimit(user.id, 'beauty_advice');
    const { data: sp } = await admin.from('style_profiles').select('styles, age_range, allow_personalized_ai').eq('user_id', user.id).maybeSingle();

    const advice = await askJson<Advice>({
      system:
        `You are VELA's ${TOPICS[body.topic]} expert. Give warm, practical, personal advice in Dutch.\n` +
        'RULES: Never name brands or specific products, and never mention prices or shops — describe product TYPES and ingredients instead ' +
        '(e.g. "een milde reiniger met niacinamide"). Do not diagnose medical conditions; if something sounds medical, set see_professional to true and recommend a dermatologist or doctor.',
      content: JSON.stringify({
        topic: body.topic,
        answers,
        question: question || null,
        profile: sp?.allow_personalized_ai !== false ? { styles: sp?.styles, age_range: sp?.age_range } : null,
      }),
      schema,
      effort: 'low',
      maxTokens: 6000,
    });

    await logRequest(user.id, 'beauty_advice', { topic: body.topic, answers, question }, advice);
    return json(advice);
  } catch (e) {
    console.error('beauty-advice', e);
    return json({ error: e instanceof AiError || e instanceof Error ? e.message : 'Onbekende fout' }, 500);
  }
});

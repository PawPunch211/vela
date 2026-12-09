import Anthropic from 'npm:@anthropic-ai/sdk@1.18.0';

// The key is stored as a Supabase secret: `supabase secrets set ANTHROPIC_API_KEY=...`
const client = new Anthropic({ apiKey: Deno.env.get('ANTHROPIC_API_KEY') });

export const MODEL = 'claude-opus-5-5';

type JsonSchema = Record<string, unknown>;

export class AiError extends Error {}

/**
 * One Claude call that must answer with JSON matching `schema`
 * (structured outputs). If the model declines for safety reasons, the API's
 * server-side fallback retries on another model automatically.
 */
export async function askJson<T>(opts: {
  system: string;
  content: Anthropic.Beta.BetaContentBlockParam[] | string;
  schema: JsonSchema;
  effort?: 'low' | 'medium' | 'high';
  maxTokens?: number;
}): Promise<T> {
  if (!Deno.env.get('ANTHROPIC_API_KEY')) throw new AiError('ANTHROPIC_API_KEY ontbreekt in de Supabase secrets.');

  let response: Anthropic.Beta.BetaMessage;
  try {
    response = await client.beta.messages.create({
      model: MODEL,
      max_tokens: opts.maxTokens ?? 8000,
      betas: ['server-side-fallback-2026-07-01'],
      fallbacks: 'default',
      system: opts.system,
      messages: [{ role: 'user', content: opts.content }],
      output_config: {
        effort: opts.effort ?? 'medium',
        format: { type: 'json_schema', schema: opts.schema },
      },
    });
  } catch (e) {
    if (e instanceof Anthropic.RateLimitError) throw new AiError('Het is even heel druk. Probeer het zo opnieuw.');
    if (e instanceof Anthropic.AuthenticationError) throw new AiError('De Anthropic-sleutel klopt niet.');
    if (e instanceof Anthropic.APIError) throw new AiError(`AI-fout (${e.status}).`);
    throw e;
  }

  if (response.stop_reason === 'refusal') throw new AiError('Deze vraag kan de AI niet beantwoorden.');
  if (response.stop_reason === 'max_tokens') throw new AiError('Het antwoord was te lang. Probeer het opnieuw.');

  const text = response.content.flatMap((b) => (b.type === 'text' ? [b.text] : [])).join('');
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new AiError('De AI gaf een onleesbaar antwoord. Probeer het opnieuw.');
  }
}

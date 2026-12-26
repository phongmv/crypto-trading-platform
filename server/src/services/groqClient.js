/**
 * Client of the external Groq API (OpenAI-compatible chat completions).
 */
const GROQ_URL = 'https://api.groq.com/openai/v1/chat/completions';

/** Models to try in order; GROQ_MODEL from .env comes first. */
function getModels() {
  return [
    process.env.GROQ_MODEL,
    'openai/gpt-oss-120b',
    'openai/gpt-oss-20b',
    'qwen/qwen3.8-27b',
  ].filter((m, i, arr) => m && arr.indexOf(m) === i);
}

/** Parse the AI answer, tolerating extra text around the JSON object. */
function parseJson(content) {
  try {
    return JSON.parse(content);
  } catch {
    const match = content.match(/\{[\s\S]*}/);
    if (!match) throw new Error('AI response was not valid JSON');
    return JSON.parse(match[0]);
  }
}

/** Is an API key present? Callers fall back to rule-based text when it is not. */
export function isGroqConfigured() {
  return Boolean(process.env.GROQ_API_KEY);
}

/**
 * Call Groq chat completions and return parsed JSON, falling back across models
 * when one is unavailable or decommissioned.
 * External API: POST https://api.groq.com/openai/v1/chat/completions (Bearer GROQ_API_KEY).
 */
export async function chatJson({ system, user, temperature = 0.2, maxTokens = 600 }) {
  const apiKey = process.env.GROQ_API_KEY;
  if (!apiKey) throw new Error('GROQ_API_KEY_MISSING');

  const errors = [];
  for (const model of getModels()) {
    try {
      const resp = await fetch(GROQ_URL, {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          temperature,
          // Reasoning models spend part of the budget thinking before answering.
          max_tokens: maxTokens + 1500,
          ...(model.startsWith('openai/gpt-oss') ? { reasoning_effort: 'low' } : {}),
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: system },
            { role: 'user', content: user },
          ],
        }),
      });

      if (!resp.ok) {
        const body = await resp.text().catch(() => '');
        if (resp.status === 404 || (resp.status === 400 && body.toLowerCase().includes('model'))) {
          errors.push({ model, error: body });
          continue;
        }
        throw new Error(`Groq API error ${resp.status}: ${body}`);
      }

      const data = await resp.json();
      const content = data?.choices?.[0]?.message?.content?.trim();
      if (!content) throw new Error('Groq returned empty content');
      return parseJson(content);
    } catch (e) {
      errors.push({ model, error: e?.message || String(e) });
    }
  }

  throw new Error(`Groq call failed for all models: ${JSON.stringify(errors)}`);
}

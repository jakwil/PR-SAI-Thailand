export interface CFEnv {
  GEMINI_API_KEY?: string;
  APP_URL?: string;
}

export interface CFContext {
  request: Request;
  env: CFEnv;
  params: Record<string, string | string[]>;
}

export function jsonResponse(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'X-Content-Type-Options': 'nosniff',
    },
  });
}

export async function callGeminiGenerateContent(
  apiKey: string,
  models: string[],
  payload: Record<string, unknown>
): Promise<{ ok: boolean; status: number; data: any; errorText?: string }> {
  let lastStatus = 500;
  let lastErrorText = 'Gemini request failed';

  for (const model of models) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
      model
    )}:generateContent?key=${encodeURIComponent(apiKey)}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      const data = await res.json();
      return { ok: true, status: res.status, data };
    }

    lastStatus = res.status;
    lastErrorText = await res.text().catch(() => `HTTP ${res.status}`);

    // Retry next fallback model only on 404 (model unavailable on public endpoint) or 400 unsupported model
    if (res.status !== 404 && res.status !== 400) {
      break;
    }
  }

  return { ok: false, status: lastStatus, data: null, errorText: lastErrorText };
}

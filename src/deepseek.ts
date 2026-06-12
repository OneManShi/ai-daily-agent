/** 极小 DeepSeek 客户端（OpenAI 兼容 chat completions），带重试与 JSON 解析 */

export interface DeepseekOpts {
  apiKey: string;
  baseUrl: string;
  model: string;
}

/**
 * 调一次 chat，要求返回 JSON 并解析。失败重试 retries 次。
 * 抛错 = 重试耗尽，由调用方决定降级策略。
 */
export async function chatJson<T>(
  opts: DeepseekOpts,
  system: string,
  user: string,
  retries = 2,
): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`${opts.baseUrl}/chat/completions`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${opts.apiKey}`,
        },
        body: JSON.stringify({
          model: opts.model,
          messages: [
            { role: "system", content: system },
            { role: "user", content: user },
          ],
          response_format: { type: "json_object" },
          temperature: 0.3,
        }),
      });
      if (!res.ok) throw new Error(`DeepSeek HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`);
      const data = (await res.json()) as { choices: { message: { content: string } }[] };
      return JSON.parse(data.choices[0].message.content) as T;
    } catch (err) {
      lastErr = err;
      console.error(`[deepseek] 第 ${attempt + 1} 次调用失败：`, err instanceof Error ? err.message : err);
    }
  }
  throw lastErr;
}

/**
 * AI 응답에서 JSON 하나를 안전하게 꺼내는 도우미 (2026-12-01).
 *
 * 왜 필요한가:
 *   모델이 바뀌면(예: 2026-11-30 claude-sonnet-4-5 종료 → claude-sonnet-5-5)
 *   같은 글이라도 토큰 수·말투가 달라져 답이 중간에 끊기거나
 *   ```json 코드블록으로 감싸 오는 일이 생긴다. 그때 "AI 응답을 읽지 못했습니다"만
 *   보이면 원인을 알 수 없으므로, 실패 이유를 짧게 붙여 돌려준다.
 */

type Block = { type: string; text?: string };
type Msg = { content: Block[]; stop_reason?: string | null; usage?: { output_tokens?: number } };

export function messageText(res: Msg): string {
  return res.content.map((b) => (b.type === "text" && typeof b.text === "string" ? b.text : "")).join("").trim();
}

/** 코드블록을 벗기고, 첫 '{'부터 짝이 맞는 '}'까지를 잘라 파싱한다. 실패하면 null. */
export function extractJson(text: string): Record<string, unknown> | null {
  const t = text.replace(/```(?:json)?/gi, "").trim();
  const start = t.indexOf("{");
  if (start < 0) return null;
  let depth = 0;
  let inStr = false;
  let esc = false;
  for (let i = start; i < t.length; i++) {
    const c = t[i];
    if (inStr) {
      if (esc) esc = false;
      else if (c === "\\") esc = true;
      else if (c === '"') inStr = false;
      continue;
    }
    if (c === '"') inStr = true;
    else if (c === "{") depth++;
    else if (c === "}") {
      depth--;
      if (depth === 0) {
        try {
          const v = JSON.parse(t.slice(start, i + 1));
          return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
        } catch {
          break;
        }
      }
    }
  }
  /* 짝 맞추기로 못 찾으면 예전 방식(처음 '{' ~ 마지막 '}')으로 한 번 더 */
  const end = t.lastIndexOf("}");
  if (end > start) {
    try {
      const v = JSON.parse(t.slice(start, end + 1));
      return v && typeof v === "object" && !Array.isArray(v) ? (v as Record<string, unknown>) : null;
    } catch { /* 아래에서 null */ }
  }
  return null;
}

/** 실패 원인을 사람이 읽을 수 있게 한 줄로 — 화면 에러에 붙여 보여 준다 */
export function failureReason(res: Msg, text: string, model: string): string {
  const why =
    res.stop_reason === "max_tokens" ? "답이 길어 중간에 끊김" :
    res.stop_reason === "refusal" ? "모델이 답을 거절함" :
    !text ? "빈 응답" :
    text.indexOf("{") < 0 ? "JSON 없이 글로만 답함" : "JSON 형식 오류";
  const head = text.slice(0, 60).replace(/\s+/g, " ");
  return `${why} · 모델 ${model} · 멈춘 이유 ${res.stop_reason ?? "?"} · 출력 ${res.usage?.output_tokens ?? "?"}토큰${head ? ` · 앞부분 "${head}"` : ""}`;
}

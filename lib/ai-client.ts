import fs from "fs";
import os from "os";
import path from "path";
import Anthropic from "@anthropic-ai/sdk";
import { AnthropicVertex } from "@anthropic-ai/vertex-sdk";

/**
 * AI 리포트 생성용 클라이언트 선택기.
 *
 * 우선순위:
 * 1) GCP Vertex AI 경로 (ANTHROPIC_VERTEX_PROJECT_ID, CLOUD_ML_REGION,
 *    GCP_SERVICE_ACCOUNT_KEY 가 모두 설정된 경우) — Anthropic Console 결제와
 *    무관하게 동작하는 우회 경로.
 * 2) Anthropic 직접 API (ANTHROPIC_API_KEY) — 기존 경로. Console 결제 문제가
 *    해결되면 이쪽이 그대로 다시 쓰입니다.
 *
 * 둘 다 설정되어 있지 않으면 null을 반환합니다.
 */

/**
 * 기본 모델 ID — 한 곳에서만 관리합니다.
 * 모델이 종료(retire)되면 코드를 고치지 말고 Netlify 환경변수만 바꾸세요:
 *   ANTHROPIC_MODEL        (직접 API 경로)
 *   ANTHROPIC_VERTEX_MODEL (Vertex 경로)
 * 환경변수가 비어 있을 때만 아래 기본값이 쓰입니다.
 * (2026-11-30: claude-sonnet-4-5-20250929 종료로 교체)
 */
export const DEFAULT_DIRECT_MODEL = "claude-sonnet-5-5";
export const DEFAULT_VERTEX_MODEL = "claude-sonnet-5";

function envModel(name: string, fallback: string): string {
  const v = (process.env[name] || "").trim();
  return v || fallback;
}

type AiClientResult = {
  client: Anthropic | AnthropicVertex;
  model: string;
  via: "vertex" | "direct";
  diag?: string;
};

let cachedKeyPath: string | null = null;

function ensureGoogleCredentialsFile(serviceAccountJson: string): string {
  if (cachedKeyPath && fs.existsSync(cachedKeyPath)) return cachedKeyPath;
  const keyPath = path.join(os.tmpdir(), "aisaju-gcp-sa.json");
  fs.writeFileSync(keyPath, serviceAccountJson, { encoding: "utf-8" });
  cachedKeyPath = keyPath;
  return keyPath;
}

export function getAiClient(): AiClientResult | null {
  const gcpProjectId = process.env.ANTHROPIC_VERTEX_PROJECT_ID;
  const gcpRegion = process.env.CLOUD_ML_REGION;
  const gcpServiceAccountKey = process.env.GCP_SERVICE_ACCOUNT_KEY;

  if (gcpProjectId && gcpRegion && gcpServiceAccountKey) {
    try {
      const keyPath = ensureGoogleCredentialsFile(gcpServiceAccountKey);
      process.env.GOOGLE_APPLICATION_CREDENTIALS = keyPath;

      const client = new AnthropicVertex({
        projectId: gcpProjectId,
        region: gcpRegion,
      });

      // Model Garden에서 확인한 실제 활성화된 모델 ID입니다.
      // 필요하면 Netlify 환경변수 ANTHROPIC_VERTEX_MODEL로 덮어쓸 수 있습니다.
      const model = envModel("ANTHROPIC_VERTEX_MODEL", DEFAULT_VERTEX_MODEL);

      return { client, model, via: "vertex" };
    } catch (e) {
      // Vertex 설정에 문제가 있으면 아래 직접 API 경로로 폴백하되,
      // 진단을 위해 에러 메시지를 diag에 담아 반환합니다.
      const apiKey = process.env.ANTHROPIC_API_KEY;
      const diag = `vertex-init-failed: ${e instanceof Error ? e.message : String(e)}`;
      if (apiKey) {
        const client = new Anthropic({ apiKey });
        const model = envModel("ANTHROPIC_MODEL", DEFAULT_DIRECT_MODEL);
        return { client, model, via: "direct", diag };
      }
      return null;
    }
  }

  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (apiKey) {
    const client = new Anthropic({ apiKey });
    const model = envModel("ANTHROPIC_MODEL", DEFAULT_DIRECT_MODEL);
    const diag = `vertex-vars-missing: projectId=${!!gcpProjectId} region=${!!gcpRegion} key=${!!gcpServiceAccountKey}`;
    return { client, model, via: "direct", diag };
  }

  return null;
}

/**
 * 「답을 쓰기 전에 먼저 생각하기」 끄기 — 응답 시간이 정해진 짧은 호출(양식 칸 채우기 등)에 붙인다.
 *
 * 왜 필요한가 (2026-12-04):
 *   Sonnet 4.5 는 thinking 을 적지 않으면 생각 없이 바로 답을 썼다. 11-30 에 바꾼 Sonnet 5.5 는
 *   thinking 을 적지 않으면 답을 쓰기 전에 먼저 생각한다(adaptive thinking, 기본 effort high).
 *   그 시간만큼 응답이 늦어져 새해운 상세본 초안이 호출 제한(22초)을 넘겼고(3/6에서 계속 멈춤),
 *   생각에 쓴 토큰도 출력 토큰으로 과금되며 max_tokens 에도 포함된다.
 *
 * 끄는 값은 모델마다 다르고, 맞지 않는 값을 보내면 400 오류가 난다
 * (https://platform.claude.com/docs/en/build-with-claude/thinking):
 *   Sonnet 5.5                     → between_tools (답 앞의 생각만 끈다)
 *   Sonnet 5 · Haiku 5.5 · Opus 5  → disabled
 *   4.x 이전                        → 원래 꺼져 있다. 아무 것도 보내지 않는다
 *   Opus 5.5 · Fable · Mythos       → 끌 수 없다. 아무 것도 보내지 않는다
 * 모델을 바꿔 이 표와 어긋나면 코드를 고치지 말고 Netlify 환경변수 ANTHROPIC_THINKING 으로 덮어쓴다:
 *   between_tools | disabled | default(아무 것도 보내지 않음 = 모델 기본값)
 */
export type QuickThinking = { thinking?: { type: "between_tools" | "disabled" } };

export function quickThinking(model: string): QuickThinking {
  const env = (process.env.ANTHROPIC_THINKING || "").trim().toLowerCase();
  if (env === "between_tools" || env === "disabled") return { thinking: { type: env } };
  if (env === "default") return {};
  const m = model.toLowerCase();
  if (/sonnet-5-5/.test(m)) return { thinking: { type: "between_tools" } };
  if (/sonnet-5(?!-5)|haiku-5-5|opus-5(?!-5)/.test(m)) return { thinking: { type: "disabled" } };
  return {};
}

/** 이 thinking 값을 받지 않는다고 답한 모델 — 같은 실행 환경에서는 다시 보내지 않는다 */
const thinkingRejected = new Set<string>();

function rejectsThinking(e: unknown): boolean {
  const x = e as { status?: number; message?: string } | null;
  return !!x && x.status === 400 && /thinking/i.test(String(x.message ?? ""));
}

/**
 * 「먼저 생각하기」를 끄고 한 번 부른다(자동 재시도 없음 — 조용히 한 번 더 부르면 함수 제한 시간을 넘긴다).
 * 모델이 그 thinking 값을 받지 않으면(400) 값을 빼고 남은 시간 안에서 한 번만 더 부른다 —
 * 나중에 모델을 바꿨을 때 호출이 통째로 막히지 않게 하려는 것이다.
 */
export async function createQuick(
  client: Anthropic,
  body: Anthropic.MessageCreateParamsNonStreaming,
  opts: { timeout: number }
): Promise<Anthropic.Message> {
  const quick = thinkingRejected.has(body.model) ? {} : quickThinking(body.model);
  const t0 = Date.now();
  try {
    /* SDK 타입에 between_tools 가 아직 없어 형 변환한다. 요청 본문은 적은 그대로 전송된다 */
    const withQuick = { ...body, ...quick } as unknown as Anthropic.MessageCreateParamsNonStreaming;
    return await client.messages.create(withQuick, { timeout: opts.timeout, maxRetries: 0 });
  } catch (e) {
    const left = opts.timeout - (Date.now() - t0);
    if (!quick.thinking || !rejectsThinking(e) || left < 3_000) throw e;
    thinkingRejected.add(body.model);
    return client.messages.create(body, { timeout: left, maxRetries: 0 });
  }
}

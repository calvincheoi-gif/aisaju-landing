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

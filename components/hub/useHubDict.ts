"use client";

import { useLanguage } from "@/components/LanguageProvider";
import type { Lang } from "@/lib/i18n";
import { hubDict } from "@/lib/hub/i18n";

/**
 * 회원·복채 화면의 문구 묶음 — 사이트에서 고른 언어를 따른다.
 * force: 화면 전체가 한국어뿐인 곳(2027 새해운)에서는 "ko" 를 넘겨 그 화면과 말을 맞춘다.
 */
export function useHubDict(force?: Lang) {
  const { lang } = useLanguage();
  const l = force ?? lang;
  return { d: hubDict(l), lang: l };
}

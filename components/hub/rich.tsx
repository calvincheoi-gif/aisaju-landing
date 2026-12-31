import { Fragment, type ReactNode } from "react";

/** 문구 안의 **굵게** 표시를 <b>로 바꾼다 (lib/hub/i18n.ts 의 문구가 쓰는 약속) */
export function rich(text: string): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <b key={i}>{part.slice(2, -2)}</b> : <Fragment key={i}>{part}</Fragment>,
  );
}

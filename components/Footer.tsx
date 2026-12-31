"use client";

import { siteConfig } from "@/lib/site-config";
import { useT } from "./LanguageProvider";

export default function Footer() {
  const { t, lang } = useT();

  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-content flex-col items-center gap-2 px-6 py-10 text-center">
        <p className="flex items-baseline gap-1 text-[15px] font-bold">
          <span className="text-indigo-600">AI</span>
          <span className="text-ink-900">사주</span>
          <span className="text-[12px] font-semibold text-body">Lab</span>
        </p>
        <p className="text-[13px] text-body">
          {siteConfig.org} · {siteConfig.orgTagline}
        </p>
        {/* 어디서든 닿는 세 곳 — 회원(내 현황)은 한국어 화면에서만 (2026-12-31 2단계) */}
        <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[12.5px] text-body">
          <a href="/guide" className="hover:text-indigo-600">{lang === "ko" ? "이용 안내" : "Guide"}</a>
          {lang === "ko" && <><span aria-hidden className="text-body/40">·</span><a href="/me" className="hover:text-indigo-600">회원 · 내 현황</a></>}
          <span aria-hidden className="text-body/40">·</span>
          <a href="/legal/" className="hover:text-indigo-600">{lang === "ko" ? "약관 · 개인정보" : "Terms · Privacy"}</a>
        </p>
        <p className="text-[12px] text-body/70">
          © {new Date().getFullYear()} {siteConfig.org}. {t.footer.rights}
        </p>
      </div>
    </footer>
  );
}

"use client";

import { siteConfig } from "@/lib/site-config";
import { useT } from "./LanguageProvider";

/* 바닥글의 세 링크 — 이용 안내 · 회원(내 현황) · 약관 (언어별) */
const FOOT: Record<string, [string, string, string]> = {
  ko: ["이용 안내", "회원 · 내 현황", "약관 · 개인정보"],
  en: ["Guide", "My status", "Terms · Privacy"],
  ja: ["ご利用案内", "マイ状況", "規約・個人情報"],
  zh: ["使用指南", "我的状态", "条款 · 隐私"],
  fr: ["Guide", "Mon statut", "Mentions légales"],
};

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
        {/* 어디서든 닿는 세 곳 — 이용 안내 · 회원(내 현황) · 약관 (회원 화면은 2026-12-31부터 5개 국어) */}
        <p className="flex flex-wrap items-center justify-center gap-x-3 gap-y-1 text-[12.5px] text-body">
          <a href="/guide" className="hover:text-indigo-600">{FOOT[lang]?.[0] ?? FOOT.en[0]}</a>
          <span aria-hidden className="text-body/40">·</span>
          <a href="/me" className="hover:text-indigo-600">{FOOT[lang]?.[1] ?? FOOT.en[1]}</a>
          <span aria-hidden className="text-body/40">·</span>
          <a href="/legal/" className="hover:text-indigo-600">{FOOT[lang]?.[2] ?? FOOT.en[2]}</a>
        </p>
        <p className="text-[12px] text-body/70">
          © {new Date().getFullYear()} {siteConfig.org}. {t.footer.rights}
        </p>
      </div>
    </footer>
  );
}

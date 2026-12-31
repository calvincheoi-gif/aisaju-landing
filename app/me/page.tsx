import Header from "@/components/Header";
import Footer from "@/components/Footer";
import MePanel from "@/components/hub/MePanel";

/** 내 현황 — 회원 등급 · 방문 도장 · 소장 감수 요청권 (2026-12-31~ 2단계). 검색에는 올리지 않는다 */
export const metadata = {
  title: "내 현황 — 회원 · 감수 요청권 | AI사주랩.com",
  description: "AI사주랩 회원 등급과 방문 도장, 소장 감수 리포트 요청권을 확인합니다.",
  robots: { index: false, follow: false },
};

export default function MePage() {
  return (
    <>
      <Header />
      <main className="bg-[#EEF3FB]"><MePanel /></main>
      <Footer />
    </>
  );
}

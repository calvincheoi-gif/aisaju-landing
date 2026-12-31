import Header from "@/components/Header";
import Footer from "@/components/Footer";
import BokchaePanel from "@/components/hub/BokchaePanel";

/** 복채 보내기 — 감수 리포트를 받아 본 뒤, 접수번호로 (2026-12-31~ 2단계). 검색에는 올리지 않는다 */
export const metadata = {
  title: "복채 보내기 | AI사주랩.com",
  description: "소장 감수 리포트를 받아 보신 뒤, 마음 가는 만큼 복채를 보내는 곳입니다.",
  robots: { index: false, follow: false },
};

export default function BokchaePage() {
  return (
    <>
      <Header />
      <main className="bg-[#EEF3FB]"><BokchaePanel /></main>
      <Footer />
    </>
  );
}

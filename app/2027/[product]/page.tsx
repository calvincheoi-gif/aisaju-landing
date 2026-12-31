import { OG_IMAGES } from "@/lib/og";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import Footer from "@/components/Footer";
import NyOrderForm from "@/components/newyear/NyOrderForm";
import { getProduct, PRODUCTS, won } from "@/lib/newyear/catalog";
import { isMemberFreeProduct, MEMBER_LABEL } from "@/lib/newyear/member-offer";

/** 2027 새해운 — 상품 상세 + 신청서 (/2027/<상품 열쇠>) */
export function generateStaticParams() {
  return PRODUCTS.map((p) => ({ product: p.key }));
}

export function generateMetadata({ params }: { params: { product: string } }) {
  const p = getProduct(params.product);
  if (!p) return {};
  /* 검색·공유 미리보기의 값 표기 — 한 장 2종은 「멤버 무료」, 소장 감수 상세본 2종은 「후불 · 복채 자율」(2026-12-31~) */
  const price = isMemberFreeProduct(p) ? MEMBER_LABEL : p.pay === "after" ? "후불 · 복채 자율" : won(p.price);
  return {
    title: `${p.name} · ${price} | AI사주랩.com`,
    description: `2027 정미년 새해운 — ${p.name}. ${p.tagline}. ${p.format}.`,
    alternates: { canonical: `/2027/${p.key}` },
    openGraph: {
      title: `2027 새해운 · ${p.name} ${price}`,
      description: `${p.tagline} · AI사주랩.com`,
      url: `https://aisajulab.com/2027/${p.key}`,
      type: "website",
      images: OG_IMAGES,
    },
  };
}

export default function NewYearProductPage({ params }: { params: { product: string } }) {
  const p = getProduct(params.product);
  if (!p) notFound();
  return (
    <>
      <Header />
      <main className="bg-[#EEF3FB]"><NyOrderForm product={p} /></main>
      <Footer />
    </>
  );
}

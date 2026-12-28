import React from "react";
import type { Metadata } from "next";
import Header from "@/components/Header";
import BreakingTicker from "@/components/BreakingTicker";
import ArticleCard from "@/components/ArticleCard";
import Footer from "@/components/Footer";
import {
  getArticles,
  getBreakingNews,
  getCategories,
  getSettings,
} from "@/lib/db";
import { getTodayArabicDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "البحث في الأخبار | يوسفية بلس",
  description: "ابحث في أرشيف أخبار وتقارير منصة يوسفية بلس",
};

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q = "" } = await searchParams;
  const query = q.trim();

  const [categories, settings, breakingItems, articles] = await Promise.all([
    getCategories(),
    getSettings(),
    getBreakingNews(true),
    query ? getArticles({ search: query }) : getArticles({ limit: 12 }),
  ]);
  const facebookUrl = settings.facebook_page_url || "https://www.facebook.com/yousufiyaplus";

  return (
    <>
      <Header
        categories={categories}
        facebookUrl={facebookUrl}
        todayDate={getTodayArabicDate()}
      />
      <BreakingTicker items={breakingItems} />

      <main className="container" style={{ padding: "28px 18px 54px" }}>
        <div className="section-header" style={{ marginBottom: "24px" }}>
          <h1 style={{ fontSize: "1.6rem", fontWeight: 900, color: "var(--navy)" }}>
            {query ? `نتائج البحث عن: «${query}»` : "أحدث الأخبار في الأرشيف"}
          </h1>
        </div>

        {articles.length === 0 ? (
          <div
            className="admin-card"
            style={{ textAlign: "center", padding: "48px 20px", color: "var(--text-muted)" }}
          >
            لم يتم العثور على أخبار مطابقة لعبارة البحث «{query}». جرب كلمات أخرى.
          </div>
        ) : (
          <div className="news-grid">
            {articles.map((article) => (
              <ArticleCard key={article.id} article={article} />
            ))}
          </div>
        )}
      </main>

      <Footer categories={categories} facebookUrl={facebookUrl} />
    </>
  );
}

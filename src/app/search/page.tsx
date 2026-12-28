import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import Header from "@/components/Header";
import BreakingTicker from "@/components/BreakingTicker";
import ArticleCard from "@/components/ArticleCard";
import Footer from "@/components/Footer";
import ReadingProgress from "@/components/ReadingProgress";
import {
  getArticles,
  getBreakingNews,
  getCategories,
  getSettings,
} from "@/lib/db";
import { formatArabicNumber, getTodayArabicDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "البحث في الأرشيف",
  description: "ابحث في أرشيف أخبار وتقارير منصة يوسفية بلس",
};

const QUICK_TOPICS = ["اليوسفية", "مشاريع", "الزراعة", "بغداد", "المدارس", "الأسواق"];

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; category?: string }>;
}) {
  const { q = "", category = "" } = await searchParams;
  const query = q.trim();
  const catSlug = category.trim();

  const [categories, settings, breakingItems, articles] = await Promise.all([
    getCategories(),
    getSettings(),
    getBreakingNews(true),
    getArticles({
      search: query || undefined,
      category: catSlug || undefined,
      limit: query || catSlug ? 50 : 12,
    }),
  ]);
  const facebookUrl = settings.facebook_page_url || "https://www.facebook.com/yousufiyaplus";

  return (
    <>
      <ReadingProgress showBar={false} />
      <Header
        categories={categories}
        facebookUrl={facebookUrl}
        todayDate={getTodayArabicDate()}
      />
      <BreakingTicker items={breakingItems} />

      <div className="page-masthead">
        <div className="container">
          <nav className="breadcrumb" aria-label="مسار التنقل" style={{ marginBottom: "8px" }}>
            <Link href="/">الرئيسية</Link>
            <span aria-hidden="true">/</span>
            <span style={{ color: "var(--ink)", fontWeight: 600 }}>البحث والأرشيف</span>
          </nav>

          <h1>
            {query ? `نتائج البحث عن: «${query}»` : "البحث في أرشيف الأخبار"}
          </h1>
          <p className="tabular-nums">
            {query || catSlug
              ? `تم العثور على ${formatArabicNumber(articles.length)} نتيجة مطابقة.`
              : `أحدث ${formatArabicNumber(articles.length)} مادة إخبارية في أرشيف يوسفية بلس.`}
          </p>

          <form action="/search" method="GET" className="search-page-form" role="search">
            <input
              type="search"
              name="q"
              defaultValue={query}
              placeholder="اكتب كلمة البحث (مثلاً: اليوسفية، الزراعة، مشاريع)..."
              className="search-page-input"
              aria-label="كلمة البحث"
            />
            {catSlug && <input type="hidden" name="category" value={catSlug} />}
            <button type="submit" className="btn btn-primary">
              <Search size={16} aria-hidden="true" />
              بحث
            </button>
          </form>

          <div className="suggestion-list" style={{ marginTop: "14px" }}>
            {QUICK_TOPICS.map((topic) => (
              <Link
                key={topic}
                href={`/search?q=${encodeURIComponent(topic)}`}
                className="suggestion-btn"
              >
                {topic}
              </Link>
            ))}
          </div>
        </div>
      </div>

      <main className="container" style={{ paddingBottom: "64px" }}>
        <div className="filter-tabs" role="navigation" aria-label="تصفية النتائج حسب القسم">
          <Link
            href={query ? `/search?q=${encodeURIComponent(query)}` : "/search"}
            className={`filter-tab-btn ${!catSlug ? "active" : ""}`}
          >
            الكل
          </Link>
          {categories.map((cat) => (
            <Link
              key={cat.slug}
              href={`/search?${query ? `q=${encodeURIComponent(query)}&` : ""}category=${encodeURIComponent(cat.slug)}`}
              className={`filter-tab-btn ${catSlug === cat.slug ? "active" : ""}`}
            >
              {cat.name}
            </Link>
          ))}
        </div>

        {articles.length === 0 ? (
          <div className="empty-state-box">
            <h3>لم يتم العثور على أخبار مطابقة</h3>
            <p>جرب كلمات بحث أخرى أو اختر أحد المواضيع الشائعة أعلاه.</p>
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

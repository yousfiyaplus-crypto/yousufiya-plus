import React from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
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

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCategories();
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) return { title: "قسم غير موجود | يوسفية بلس" };
  return {
    title: `${cat.name} | يوسفية بلس`,
    description: cat.description || `آخر أخبار ${cat.name} على منصة يوسفية بلس`,
  };
}

export default async function CategoryPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const categories = await getCategories();
  const currentCat = categories.find((c) => c.slug === slug);
  if (!currentCat) notFound();

  const [settings, breakingItems, articles] = await Promise.all([
    getSettings(),
    getBreakingNews(true),
    getArticles({ category: slug }),
  ]);
  const facebookUrl = settings.facebook_page_url || "https://www.facebook.com/yousufiyaplus";

  return (
    <>
      <Header
        categories={categories}
        activeSlug={slug}
        facebookUrl={facebookUrl}
        todayDate={getTodayArabicDate()}
      />
      <BreakingTicker items={breakingItems} />

      <main className="container" style={{ padding: "28px 18px 54px" }}>
        <div className="section-header" style={{ marginBottom: "24px" }}>
          <div>
            <h1 style={{ fontSize: "1.75rem", fontWeight: 900, color: "var(--navy)" }}>
              {currentCat.name}
            </h1>
            {currentCat.description && (
              <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", marginTop: "4px" }}>
                {currentCat.description}
              </p>
            )}
          </div>
        </div>

        {articles.length === 0 ? (
          <div
            className="admin-card"
            style={{ textAlign: "center", padding: "48px 20px", color: "var(--text-muted)" }}
          >
            لا توجد أخبار منشورة في هذا القسم حالياً.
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

import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import BreakingTicker from "@/components/BreakingTicker";
import ArticleCard from "@/components/ArticleCard";
import Footer from "@/components/Footer";
import NewsImage from "@/components/NewsImage";
import ReadingProgress from "@/components/ReadingProgress";
import {
  getArticles,
  getBreakingNews,
  getCategories,
  getSettings,
} from "@/lib/db";
import {
  estimateReadingTime,
  formatArabicDate,
  formatArabicNumber,
  getTodayArabicDate,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const categories = await getCategories();
  const cat = categories.find((c) => c.slug === slug);
  if (!cat) return { title: "قسم غير موجود" };
  return {
    title: cat.name,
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
  const [spotlight, ...rest] = articles;

  return (
    <>
      <ReadingProgress showBar={false} />
      <Header
        categories={categories}
        activeSlug={slug}
        facebookUrl={facebookUrl}
        todayDate={getTodayArabicDate()}
      />
      <BreakingTicker items={breakingItems} />

      <div className="page-masthead">
        <div className="container page-masthead-inner">
          <div>
            <nav className="breadcrumb" aria-label="مسار التنقل" style={{ marginBottom: "8px" }}>
              <Link href="/">الرئيسية</Link>
              <span aria-hidden="true">/</span>
              <span style={{ color: "var(--ink)", fontWeight: 600 }}>{currentCat.name}</span>
            </nav>
            <h1>{currentCat.name}</h1>
            {currentCat.description && <p>{currentCat.description}</p>}
          </div>
          <span className="meta-row tabular-nums" style={{ fontSize: "0.88rem" }}>
            {formatArabicNumber(articles.length)} مادة إخبارية
          </span>
        </div>
      </div>

      <main className="container" style={{ paddingBottom: "64px" }}>
        {articles.length === 0 ? (
          <div className="empty-state-box">
            <h3>لا توجد أخبار منشورة في هذا القسم حالياً</h3>
            <p>يمكنك تصفح بقية أقسام يوسفية بلس من القائمة الرئيسية.</p>
          </div>
        ) : (
          <>
            {spotlight && (
              <Link href={`/article/${spotlight.id}`} className="category-spotlight">
                <div className="category-spotlight-img">
                  <NewsImage
                    src={spotlight.image_url}
                    alt={spotlight.title}
                    loading="eager"
                  />
                </div>
                <div className="category-spotlight-body">
                  <span className="kicker-text">أبرز أخبار {currentCat.name}</span>
                  <h2>{spotlight.title}</h2>
                  <p>{spotlight.summary}</p>
                  <div className="meta-row">
                    <span>{spotlight.author}</span>
                    <span className="meta-sep" aria-hidden="true">·</span>
                    <span>{formatArabicDate(spotlight.published_at)}</span>
                    <span className="meta-sep" aria-hidden="true">·</span>
                    <span>{estimateReadingTime(spotlight.content || spotlight.summary)} د قراءة</span>
                    <span className="meta-sep" aria-hidden="true">·</span>
                    <span>{formatArabicNumber(spotlight.views)} مشاهدة</span>
                  </div>
                </div>
              </Link>
            )}

            {rest.length > 0 && (
              <div className="news-grid">
                {rest.map((article) => (
                  <ArticleCard key={article.id} article={article} />
                ))}
              </div>
            )}
          </>
        )}
      </main>

      <Footer categories={categories} facebookUrl={facebookUrl} />
    </>
  );
}

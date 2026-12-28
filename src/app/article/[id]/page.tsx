import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import Header from "@/components/Header";
import BreakingTicker from "@/components/BreakingTicker";
import ArticleCard from "@/components/ArticleCard";
import ArticleReader from "@/components/ArticleReader";
import FacebookEmbed from "@/components/FacebookEmbed";
import Footer from "@/components/Footer";
import ReadingProgress from "@/components/ReadingProgress";
import {
  getArticleById,
  getArticles,
  getBreakingNews,
  getCategories,
  getMostReadArticles,
  getSettings,
  incrementArticleViews,
} from "@/lib/db";
import {
  estimateReadingTime,
  formatArabicNumber,
  formatFullArabicDate,
  getTodayArabicDate,
} from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const article = await getArticleById(Number(id));
  if (!article) return { title: "الخبر غير موجود" };
  return {
    title: article.title,
    description: article.summary,
    openGraph: {
      title: article.title,
      description: article.summary,
      type: "article",
    },
  };
}

export default async function ArticleDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const articleId = Number(id);
  const article = await getArticleById(articleId);
  if (!article) notFound();

  await incrementArticleViews(articleId);

  const [categories, settings, breakingItems, mostRead, relatedAll] = await Promise.all([
    getCategories(),
    getSettings(),
    getBreakingNews(true),
    getMostReadArticles(5),
    getArticles({ category: article.category_slug, limit: 4 }),
  ]);
  const related = relatedAll.filter((a) => a.id !== article.id);

  const facebookUrl = settings.facebook_page_url || "https://www.facebook.com/yousufiyaplus";
  const facebookName = settings.facebook_page_name || "يوسفية بلس - Yousufiya Plus";

  const paragraphs = article.content
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean);

  const readingTime = estimateReadingTime(`${article.summary} ${article.content}`);

  return (
    <>
      <ReadingProgress showBar />
      <Header
        categories={categories}
        activeSlug={article.category_slug}
        facebookUrl={facebookUrl}
        todayDate={getTodayArabicDate()}
      />
      <BreakingTicker items={breakingItems} />

      <main className="container">
        <div className="article-detail-wrap">
          <article className="article-main">
            <nav className="breadcrumb" aria-label="مسار التنقل">
              <Link href="/">الرئيسية</Link>
              <span aria-hidden="true">/</span>
              <Link href={`/category/${article.category_slug}`}>
                {article.category_name || "أخبار"}
              </Link>
              <span aria-hidden="true">/</span>
              <span style={{ color: "var(--ink)", fontWeight: 600 }}>تفاصيل الخبر</span>
            </nav>

            <div className="article-kicker-row">
              <Link
                href={`/category/${article.category_slug}`}
                className="kicker-text"
              >
                {article.category_name || "أخبار"}
              </Link>
            </div>

            <h1>{article.title}</h1>
            {article.subtitle && (
              <p className="article-subtitle">{article.subtitle}</p>
            )}

            <ArticleReader
              articleId={article.id}
              title={article.title}
              author={article.author}
              publishedAt={article.published_at}
              publishedLabel={formatFullArabicDate(article.published_at)}
              views={article.views + 1}
              viewsLabel={formatArabicNumber(article.views + 1)}
              readingTime={readingTime}
              imageUrl={article.image_url}
              summary={article.summary}
              paragraphs={paragraphs}
              categoryName={article.category_name || "أخبار"}
            />

            {related.length > 0 && (
              <section className="related-section" aria-labelledby="related-heading">
                <div className="section-header">
                  <h2 id="related-heading">أخبار ذات صلة</h2>
                </div>
                <div className="news-grid-2">
                  {related.slice(0, 2).map((item) => (
                    <ArticleCard key={item.id} article={item} />
                  ))}
                </div>
              </section>
            )}
          </article>

          <aside className="sidebar">
            {article.facebook_url && (
              <FacebookEmbed
                pageUrl={facebookUrl}
                pageName={facebookName}
                postUrl={article.facebook_url}
              />
            )}

            <div className="sidebar-widget">
              <h3 className="widget-title">الأكثر قراءة</h3>
              <div className="most-read-list">
                {mostRead.map((item, idx) => (
                  <Link
                    key={item.id}
                    href={`/article/${item.id}`}
                    className="most-read-item"
                  >
                    <span className="most-read-num">
                      {String(idx + 1).padStart(2, "0")}
                    </span>
                    <div>
                      <h4>{item.title}</h4>
                      <div className="meta-row">
                        <span>{formatArabicNumber(item.views)} مشاهدة</span>
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
            </div>

            {!article.facebook_url && (
              <FacebookEmbed pageUrl={facebookUrl} pageName={facebookName} />
            )}
          </aside>
        </div>
      </main>

      <Footer categories={categories} facebookUrl={facebookUrl} />
    </>
  );
}

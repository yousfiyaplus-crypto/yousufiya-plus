import React from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Clock, Eye, User } from "lucide-react";
import Header from "@/components/Header";
import BreakingTicker from "@/components/BreakingTicker";
import ArticleCard from "@/components/ArticleCard";
import FacebookEmbed from "@/components/FacebookEmbed";
import ShareButtons from "@/components/ShareButtons";
import Footer from "@/components/Footer";
import {
  getArticleById,
  getArticles,
  getBreakingNews,
  getCategories,
  getMostReadArticles,
  getSettings,
  incrementArticleViews,
} from "@/lib/db";
import { formatArabicDate, getTodayArabicDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const article = await getArticleById(Number(id));
  if (!article) return { title: "الخبر غير موجود | يوسفية بلس" };
  return {
    title: `${article.title} | يوسفية بلس`,
    description: article.summary,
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

  return (
    <>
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
              <span>/</span>
              <Link href={`/category/${article.category_slug}`}>
                {article.category_name || "أخبار"}
              </Link>
              <span>/</span>
              <span style={{ color: "var(--navy)", fontWeight: 600 }}>تفاصيل الخبر</span>
            </nav>

            <span className="cat-badge">{article.category_name || "أخبار"}</span>
            <h1>{article.title}</h1>
            {article.subtitle && (
              <p className="article-subtitle">{article.subtitle}</p>
            )}

            <div className="meta-row" style={{ color: "var(--text-light)", marginBottom: "14px" }}>
              <span>
                <User size={14} />
                {article.author}
              </span>
              <span>
                <Clock size={14} />
                {formatArabicDate(article.published_at)}
              </span>
              <span>
                <Eye size={14} />
                {(article.views + 1).toLocaleString("ar-IQ")} مشاهدة
              </span>
            </div>

            <div className="article-cover">
              <img src={article.image_url} alt={article.title} />
            </div>

            <ShareButtons title={article.title} />

            <div className="article-body">
              <p style={{ fontWeight: 700, color: "var(--navy)" }}>{article.summary}</p>
              {paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {related.length > 0 && (
              <section style={{ marginTop: "36px", paddingTop: "24px", borderTop: "2px solid var(--border)" }}>
                <div className="section-header">
                  <h2>أخبار ذات صلة</h2>
                </div>
                <div className="news-grid-2" style={{ marginBottom: 0 }}>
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
                    <span className="most-read-num">{idx + 1}</span>
                    <div>
                      <h4>{item.title}</h4>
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

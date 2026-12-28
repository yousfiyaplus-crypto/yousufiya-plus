import React from "react";
import Link from "next/link";
import { ArrowLeft, Flame } from "lucide-react";
import Header from "@/components/Header";
import BreakingTicker from "@/components/BreakingTicker";
import HeroCarousel from "@/components/HeroCarousel";
import StoriesStrip from "@/components/StoriesStrip";
import LiveBriefingFeed from "@/components/LiveBriefingFeed";
import ArticleCard from "@/components/ArticleCard";
import MediaShowcase from "@/components/MediaShowcase";
import ReaderPoll from "@/components/ReaderPoll";
import FacebookEmbed from "@/components/FacebookEmbed";
import Footer from "@/components/Footer";
import NewsFilterSection from "@/components/NewsFilterSection";
import ReadingProgress from "@/components/ReadingProgress";
import {
  getArticles,
  getBreakingNews,
  getCategories,
  getMostReadArticles,
  getSettings,
} from "@/lib/db";
import { formatArabicNumber, getTodayArabicDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, settings, breakingItems, allArticles, mostRead] = await Promise.all([
    getCategories(),
    getSettings(),
    getBreakingNews(true),
    getArticles({ limit: 30 }),
    getMostReadArticles(5),
  ]);

  const featured = allArticles.filter((a) => a.is_featured === 1);
  const heroSlides = [
    ...featured,
    ...allArticles.filter((a) => !featured.some((f) => f.id === a.id)),
  ].slice(0, 4);

  const mediaReports = allArticles
    .filter((a) => a.category_slug === "reports" || a.category_slug === "video")
    .slice(0, 3);
  const iraqAndEconomy = allArticles
    .filter((a) => a.category_slug === "iraq-world" || a.category_slug === "economy")
    .slice(0, 4);

  const facebookUrl = settings.facebook_page_url || "https://www.facebook.com/yousufiyaplus";
  const facebookName = settings.facebook_page_name || "يوسفية بلس - Yousufiya Plus";

  return (
    <>
      <ReadingProgress showBar={false} />
      <Header
        categories={categories}
        facebookUrl={facebookUrl}
        todayDate={getTodayArabicDate()}
      />
      <BreakingTicker items={breakingItems} />

      <main>
        {/* Interactive Broadcast Hero Carousel */}
        <HeroCarousel slides={heroSlides} />

        {/* Interactive Daily News Stories & Audio Briefing Bar */}
        <StoriesStrip stories={allArticles.slice(0, 8)} />

        {/* Main Content + Interactive Sidebar */}
        <div className="container">
          <div className="main-layout">
            <div>
              {/* Filterable, Sortable, Personalized News Feed with Instant Reader */}
              <NewsFilterSection categories={categories} articles={allArticles} />

              {/* Dark Cinematic Lightbox Showcase */}
              <MediaShowcase items={mediaReports} />

              {/* Iraq, World & Economy Cards */}
              {iraqAndEconomy.length > 0 && (
                <section className="section-block" aria-labelledby="national-heading">
                  <div className="section-header">
                    <div className="section-title-group">
                      <span className="section-accent-bar" aria-hidden="true" />
                      <div>
                        <h2 id="national-heading">العراق والعالم واقتصاد وخدمات</h2>
                        <p>متابعة الشأن الوطني والملفات الاقتصادية والخدمية</p>
                      </div>
                    </div>
                    <Link href="/category/iraq-world" className="section-more">
                      عرض الكل
                      <ArrowLeft size={15} aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="digest-list">
                    {iraqAndEconomy.map((article) => (
                      <ArticleCard key={article.id} article={article} variant="digest" />
                    ))}
                  </div>
                </section>
              )}
            </div>

            {/* Interactive Sidebar */}
            <aside className="sidebar">
              <LiveBriefingFeed
                initialBreaking={breakingItems}
                initialArticles={allArticles}
              />

              <div className="sidebar-widget">
                <h3 className="widget-title">
                  <Flame size={18} color="var(--crimson)" aria-hidden="true" />
                  الأكثر قراءة
                </h3>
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
                          <span className="meta-sep" aria-hidden="true">·</span>
                          <span>{item.category_name || "أخبار"}</span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              <ReaderPoll />

              <FacebookEmbed pageUrl={facebookUrl} pageName={facebookName} />

              <div className="sidebar-widget">
                <h3 className="widget-title">أقسام المنصة</h3>
                <div className="sidebar-cat-list">
                  {categories.map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/category/${cat.slug}`}
                      className="sidebar-cat-link"
                    >
                      <span>{cat.name}</span>
                      <ArrowLeft size={15} aria-hidden="true" />
                    </Link>
                  ))}
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      <Footer categories={categories} facebookUrl={facebookUrl} />
    </>
  );
}

import React from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Clock,
  Eye,
  Flame,
  Globe,
  MapPin,
  TrendingUp,
  Video,
} from "lucide-react";
import Header from "@/components/Header";
import BreakingTicker from "@/components/BreakingTicker";
import ArticleCard from "@/components/ArticleCard";
import FacebookEmbed from "@/components/FacebookEmbed";
import Footer from "@/components/Footer";
import {
  getArticles,
  getBreakingNews,
  getCategories,
  getMostReadArticles,
  getSettings,
} from "@/lib/db";
import { formatArabicDate, getTodayArabicDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [categories, settings, breakingItems, allArticles, mostRead] = await Promise.all([
    getCategories(),
    getSettings(),
    getBreakingNews(true),
    getArticles({ limit: 24 }),
    getMostReadArticles(5),
  ]);

  const featuredList = allArticles.filter((a) => a.is_featured === 1);
  const heroMain = featuredList[0] || allArticles[0];
  const heroSide = allArticles.filter((a) => a.id !== heroMain?.id).slice(0, 3);

  const localNews = allArticles
    .filter((a) => a.category_slug === "local")
    .slice(0, 6);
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
      <Header
        categories={categories}
        facebookUrl={facebookUrl}
        todayDate={getTodayArabicDate()}
      />
      <BreakingTicker items={breakingItems} />

      <main>
        {/* Hero Section */}
        {heroMain && (
          <section className="hero-section">
            <div className="container">
              <div className="hero-grid">
                <Link
                  href={`/article/${heroMain.id}`}
                  className="hero-main-card"
                  id="hero-main-story"
                >
                  <img src={heroMain.image_url} alt={heroMain.title} />
                  <div className="hero-overlay">
                    <span className="cat-badge">
                      {heroMain.category_name || "خبر رئيسي"}
                    </span>
                    <h1 style={{ fontSize: "1.8rem", fontWeight: 900, marginBottom: "10px", color: "#fff" }}>
                      {heroMain.title}
                    </h1>
                    <p>{heroMain.summary}</p>
                    <div className="meta-row">
                      <span>
                        <Clock size={14} />
                        {formatArabicDate(heroMain.published_at)}
                      </span>
                      <span>
                        <Eye size={14} />
                        {heroMain.views.toLocaleString("ar-IQ")} مشاهدة
                      </span>
                    </div>
                  </div>
                </Link>

                <div className="hero-side-stack">
                  {heroSide.map((item) => (
                    <Link
                      key={item.id}
                      href={`/article/${item.id}`}
                      className="side-story-card"
                    >
                      <div className="side-story-img">
                        <img src={item.image_url} alt={item.title} />
                      </div>
                      <div className="side-story-body">
                        <div>
                          <span className="side-story-cat">
                            {item.category_name}
                          </span>
                          <h3>{item.title}</h3>
                        </div>
                        <div className="meta-row">
                          <span>
                            <Clock size={12} />
                            {formatArabicDate(item.published_at)}
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Main Content + Sidebar */}
        <div className="container">
          <div className="main-layout">
            <div>
              {/* Local News Section */}
              <section aria-labelledby="local-heading">
                <div className="section-header">
                  <h2 id="local-heading">
                    <MapPin size={20} color="var(--crimson)" />
                    أخبار اليوسفية والمناطق المجاورة
                  </h2>
                  <Link href="/category/local" className="section-more">
                    عرض الكل <ArrowLeft size={16} />
                  </Link>
                </div>

                <div className="news-grid">
                  {localNews.map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </div>
              </section>

              {/* Photo & Video Reports Band */}
              {mediaReports.length > 0 && (
                <section className="media-band" aria-labelledby="media-heading">
                  <div className="section-header">
                    <h2 id="media-heading">
                      <Video size={20} color="#ff4d6d" />
                      تقارير مصورة وفيديو
                    </h2>
                    <Link
                      href="/category/video"
                      className="section-more"
                      style={{ color: "#fda4af" }}
                    >
                      المزيد <ArrowLeft size={16} />
                    </Link>
                  </div>

                  <div className="news-grid" style={{ marginBottom: 0 }}>
                    {mediaReports.map((article) => (
                      <ArticleCard key={article.id} article={article} />
                    ))}
                  </div>
                </section>
              )}

              {/* Iraq, World & Economy */}
              <section aria-labelledby="national-heading">
                <div className="section-header">
                  <h2 id="national-heading">
                    <Globe size={20} color="var(--crimson)" />
                    العراق والعالم واقتصاد وخدمات
                  </h2>
                  <Link href="/category/iraq-world" className="section-more">
                    عرض الكل <ArrowLeft size={16} />
                  </Link>
                </div>

                <div className="news-grid-2">
                  {iraqAndEconomy.map((article) => (
                    <ArticleCard key={article.id} article={article} />
                  ))}
                </div>
              </section>
            </div>

            {/* Sidebar */}
            <aside className="sidebar">
              <div className="sidebar-widget">
                <h3 className="widget-title">
                  <Flame size={18} color="var(--crimson)" />
                  الأكثر قراءة
                </h3>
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
                        <div className="meta-row" style={{ marginTop: "4px" }}>
                          <span>
                            <TrendingUp size={12} />
                            {item.views.toLocaleString("ar-IQ")} قراءة
                          </span>
                        </div>
                      </div>
                    </Link>
                  ))}
                </div>
              </div>

              <FacebookEmbed pageUrl={facebookUrl} pageName={facebookName} />
            </aside>
          </div>
        </div>
      </main>

      <Footer categories={categories} facebookUrl={facebookUrl} />
    </>
  );
}

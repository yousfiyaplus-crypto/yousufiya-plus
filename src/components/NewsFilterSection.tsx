"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeft, LayoutGrid, List } from "lucide-react";
import type { Article, Category } from "@/lib/db";
import ArticleCard from "@/components/ArticleCard";
import ArticleQuickView from "@/components/ArticleQuickView";
import { estimateReadingTime } from "@/lib/format";

interface NewsFilterSectionProps {
  categories: Category[];
  articles: Article[];
}

export default function NewsFilterSection({
  categories,
  articles,
}: NewsFilterSectionProps) {
  const [selectedSlug, setSelectedSlug] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"latest" | "views" | "readtime">("latest");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [quickArticle, setQuickArticle] = useState<Article | null>(null);

  const countsBySlug = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of articles) {
      map.set(a.category_slug, (map.get(a.category_slug) || 0) + 1);
    }
    return map;
  }, [articles]);

  const filtered = useMemo(() => {
    const base =
      selectedSlug === "all"
        ? [...articles]
        : articles.filter((a) => a.category_slug === selectedSlug);

    if (sortBy === "views") {
      base.sort((a, b) => b.views - a.views);
    } else if (sortBy === "readtime") {
      base.sort(
        (a, b) =>
          estimateReadingTime(b.content || b.summary) -
          estimateReadingTime(a.content || a.summary)
      );
    } else {
      base.sort(
        (a, b) =>
          b.published_at.localeCompare(a.published_at) || b.id - a.id
      );
    }

    return base.slice(0, 6);
  }, [articles, selectedSlug, sortBy]);

  const activeCategory = categories.find((c) => c.slug === selectedSlug);
  const moreHref = selectedSlug === "all" ? "/search" : `/category/${selectedSlug}`;

  return (
    <>
      <section className="section-block" aria-labelledby="latest-feed-heading">
        <div className="section-header">
          <div className="section-title-group">
            <span className="section-accent-bar" aria-hidden="true" />
            <div>
              <h2 id="latest-feed-heading">استكشف آخر الأخبار</h2>
              <p>صفّي التغطيات، رتّبها، أو افتح معاينة سريعة لأي خبر</p>
            </div>
          </div>
          <Link href={moreHref} className="section-more">
            {activeCategory ? `المزيد في ${activeCategory.name}` : "عرض الأرشيف"}
            <ArrowLeft size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="feed-toolbar">
          <div className="filter-tabs" role="tablist" aria-label="تصفية الأخبار حسب القسم">
            <button
              type="button"
              role="tab"
              aria-selected={selectedSlug === "all"}
              className={`filter-tab-btn ${selectedSlug === "all" ? "active" : ""}`}
              onClick={() => setSelectedSlug("all")}
            >
              <span>الكل</span>
              <span className="tab-count">{articles.length}</span>
            </button>
            {categories.map((cat) => (
              <button
                key={cat.slug}
                type="button"
                role="tab"
                aria-selected={selectedSlug === cat.slug}
                className={`filter-tab-btn ${selectedSlug === cat.slug ? "active" : ""}`}
                onClick={() => setSelectedSlug(cat.slug)}
              >
                <span>{cat.name}</span>
                <span className="tab-count">{countsBySlug.get(cat.slug) || 0}</span>
              </button>
            ))}
          </div>

          <div className="toolbar-controls">
            <select
              className="sort-select"
              aria-label="ترتيب الأخبار"
              value={sortBy}
              onChange={(e) =>
                setSortBy(e.target.value as "latest" | "views" | "readtime")
              }
            >
              <option value="latest">الأحدث</option>
              <option value="views">الأكثر مشاهدة</option>
              <option value="readtime">الأطول قراءة</option>
            </select>

            <div className="view-toggle-group" role="group" aria-label="طريقة العرض">
              <button
                type="button"
                className={`view-toggle-btn ${viewMode === "grid" ? "active" : ""}`}
                aria-label="عرض شبكي"
                onClick={() => setViewMode("grid")}
              >
                <LayoutGrid size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className={`view-toggle-btn ${viewMode === "list" ? "active" : ""}`}
                aria-label="عرض قائمة"
                onClick={() => setViewMode("list")}
              >
                <List size={15} aria-hidden="true" />
              </button>
            </div>
          </div>
        </div>

        {filtered.length === 0 ? (
          <div className="empty-state-box">
            <h3>لا توجد أخبار في هذا القسم حالياً</h3>
            <p>اختر قسماً آخر للاطلاع على أحدث التغطيات.</p>
          </div>
        ) : (
          <div className={viewMode === "grid" ? "news-grid" : "news-list-view"}>
            {filtered.map((article) => (
              <ArticleCard
                key={article.id}
                article={article}
                variant={viewMode === "list" ? "list" : "card"}
                onQuickView={setQuickArticle}
              />
            ))}
          </div>
        )}
      </section>

      <ArticleQuickView
        article={quickArticle}
        onClose={() => setQuickArticle(null)}
      />
    </>
  );
}

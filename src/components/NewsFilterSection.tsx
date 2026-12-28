"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Check,
  Heart,
  LayoutGrid,
  List,
  Plus,
  SlidersHorizontal,
} from "lucide-react";
import type { Article, Category } from "@/lib/db";
import ArticleCard from "@/components/ArticleCard";
import { useNewsExperience } from "@/components/NewsExperienceProvider";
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
  const [showTopicsPanel, setShowTopicsPanel] = useState(false);

  const { followedTopics, toggleTopic, isFollowingTopic, openReader } =
    useNewsExperience();

  const countsBySlug = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of articles) {
      map.set(a.category_slug, (map.get(a.category_slug) || 0) + 1);
    }
    return map;
  }, [articles]);

  const forYouCount = useMemo(() => {
    if (followedTopics.length === 0) return 0;
    return articles.filter((a) => followedTopics.includes(a.category_slug)).length;
  }, [articles, followedTopics]);

  const filtered = useMemo(() => {
    const base =
      selectedSlug === "all"
        ? [...articles]
        : selectedSlug === "for-you"
          ? articles.filter((a) => followedTopics.includes(a.category_slug))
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
  }, [articles, followedTopics, selectedSlug, sortBy]);

  const activeCategory = categories.find((c) => c.slug === selectedSlug);
  const moreHref =
    selectedSlug === "all" || selectedSlug === "for-you"
      ? "/search"
      : `/category/${selectedSlug}`;

  return (
    <section className="section-block" aria-labelledby="latest-feed-heading">
      <div className="section-header">
        <div className="section-title-group">
          <span className="section-accent-bar" aria-hidden="true" />
          <div>
            <h2 id="latest-feed-heading">استكشف آخر الأخبار</h2>
            <p>صفّي التغطيات، خصّص اهتماماتك، أو افتح القارئ الفوري لأي خبر</p>
          </div>
        </div>
        <div className="section-header-actions">
          <button
            type="button"
            className={`topics-toggle-btn ${showTopicsPanel ? "active" : ""}`}
            onClick={() => setShowTopicsPanel((p) => !p)}
            aria-expanded={showTopicsPanel}
          >
            <SlidersHorizontal size={14} aria-hidden="true" />
            <span>اهتماماتي ({followedTopics.length})</span>
          </button>
          <Link href={moreHref} className="section-more">
            {activeCategory ? `المزيد في ${activeCategory.name}` : "الأرشيف"}
            <ArrowLeft size={15} aria-hidden="true" />
          </Link>
        </div>
      </div>

      {/* Interactive Topic Personalization Drawer */}
      {showTopicsPanel && (
        <div className="topics-panel">
          <p className="topics-panel-note">
            اختر الأقسام التي تهمك لتظهر لك في تبويب «لك» مباشرة:
          </p>
          <div className="topics-chip-grid">
            {categories.map((cat) => {
              const followed = isFollowingTopic(cat.slug);
              return (
                <button
                  key={cat.slug}
                  type="button"
                  className={`topic-follow-btn ${followed ? "active" : ""}`}
                  onClick={() => toggleTopic(cat.slug, cat.name)}
                  aria-pressed={followed}
                >
                  {followed ? (
                    <Check size={14} aria-hidden="true" />
                  ) : (
                    <Plus size={14} aria-hidden="true" />
                  )}
                  <span>{cat.name}</span>
                </button>
              );
            })}
          </div>
        </div>
      )}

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

          <button
            type="button"
            role="tab"
            aria-selected={selectedSlug === "for-you"}
            className={`filter-tab-btn ${selectedSlug === "for-you" ? "active" : ""}`}
            onClick={() => {
              setSelectedSlug("for-you");
              if (followedTopics.length === 0) setShowTopicsPanel(true);
            }}
          >
            <Heart
              size={13}
              fill={selectedSlug === "for-you" ? "currentColor" : "none"}
              aria-hidden="true"
            />
            <span>لك</span>
            {followedTopics.length > 0 && (
              <span className="tab-count">{forYouCount}</span>
            )}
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
          <h3>
            {selectedSlug === "for-you"
              ? "اختر اهتماماتك أولاً"
              : "لا توجد أخبار في هذا القسم حالياً"}
          </h3>
          <p>
            {selectedSlug === "for-you"
              ? "اضغط على الأقسام بالأعلى لتكوين صفحتك الإخبارية المخصصة."
              : "اختر قسماً آخر للاطلاع على أحدث التغطيات."}
          </p>
        </div>
      ) : (
        <div className={viewMode === "grid" ? "news-grid" : "news-list-view"}>
          {filtered.map((article) => (
            <ArticleCard
              key={article.id}
              article={article}
              variant={viewMode === "list" ? "list" : "card"}
              onQuickView={(a) => openReader(a, filtered)}
            />
          ))}
        </div>
      )}
    </section>
  );
}

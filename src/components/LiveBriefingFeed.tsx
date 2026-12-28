"use client";

import React, { useCallback, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  ChevronDown,
  ChevronUp,
  RefreshCw,
} from "lucide-react";
import type { Article, BreakingItem } from "@/lib/db";
import { formatArabicDate } from "@/lib/format";
import { useBookmarks } from "@/components/BookmarksProvider";
import { useNewsExperience } from "@/components/NewsExperienceProvider";

interface LiveBriefingFeedProps {
  initialBreaking: BreakingItem[];
  initialArticles: Article[];
}

interface TimelineEntry {
  key: string;
  kind: "breaking" | "article";
  title: string;
  summary?: string;
  categoryLabel: string;
  categorySlug: string;
  timestamp: string;
  article?: Article;
  articleId?: number | null;
}

export default function LiveBriefingFeed({
  initialBreaking,
  initialArticles,
}: LiveBriefingFeedProps) {
  const [breakingItems, setBreakingItems] =
    useState<BreakingItem[]>(initialBreaking);
  const [articles, setArticles] = useState<Article[]>(initialArticles);
  const [filter, setFilter] = useState<"all" | "breaking" | "local">("all");
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const { isSaved, toggleSave } = useBookmarks();
  const { openReader, showToast } = useNewsExperience();

  const handleRefresh = useCallback(async () => {
    if (refreshing) return;
    setRefreshing(true);
    try {
      const [bRes, aRes] = await Promise.all([
        fetch("/api/breaking", { cache: "no-store" }),
        fetch("/api/articles?limit=15", { cache: "no-store" }),
      ]);
      if (bRes.ok) {
        const bJson = await bRes.json();
        if (Array.isArray(bJson.items)) setBreakingItems(bJson.items);
      }
      if (aRes.ok) {
        const aJson = await aRes.json();
        if (Array.isArray(aJson.articles)) setArticles(aJson.articles);
      }
      showToast("تم تحديث التغطية المباشرة");
    } catch {
      showToast("تعذر التحديث الآن، حاول مرة أخرى");
    } finally {
      setRefreshing(false);
    }
  }, [refreshing, showToast]);

  const entries = useMemo<TimelineEntry[]>(() => {
    const bEntries: TimelineEntry[] = breakingItems.map((b) => ({
      key: `b-${b.id}`,
      kind: "breaking",
      title: b.text,
      categoryLabel: "عاجل",
      categorySlug: "breaking",
      timestamp: b.created_at,
      articleId: b.article_id,
      article: b.article_id
        ? articles.find((a) => a.id === b.article_id)
        : undefined,
    }));

    const aEntries: TimelineEntry[] = articles.slice(0, 6).map((a) => ({
      key: `a-${a.id}`,
      kind: "article",
      title: a.title,
      summary: a.summary,
      categoryLabel: a.category_name || "أخبار",
      categorySlug: a.category_slug,
      timestamp: a.published_at,
      article: a,
      articleId: a.id,
    }));

    const merged = [...bEntries, ...aEntries].sort((x, y) =>
      (y.timestamp || "").localeCompare(x.timestamp || "")
    );

    return merged.filter((entry) => {
      if (filter === "breaking") return entry.kind === "breaking";
      if (filter === "local")
        return entry.categorySlug === "local" || entry.kind === "breaking";
      return true;
    }).slice(0, 6);
  }, [articles, breakingItems, filter]);

  return (
    <div className="sidebar-widget live-timeline-widget">
      <div className="live-widget-head">
        <h3 className="widget-title live-widget-title">
          التغطية اللحظية
        </h3>
        <button
          type="button"
          className={`live-refresh-btn ${refreshing ? "spinning" : ""}`}
          onClick={handleRefresh}
          aria-label="تحديث الأخبار المباشرة"
          title="تحديث الآن"
        >
          <RefreshCw size={14} aria-hidden="true" />
          <span>تحديث</span>
        </button>
      </div>

      <div className="live-filter-row" role="tablist" aria-label="تصفية التغطية اللحظية">
        <button
          type="button"
          role="tab"
          aria-selected={filter === "all"}
          className={`live-filter-btn ${filter === "all" ? "active" : ""}`}
          onClick={() => setFilter("all")}
        >
          الكل
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === "breaking"}
          className={`live-filter-btn ${filter === "breaking" ? "active" : ""}`}
          onClick={() => setFilter("breaking")}
        >
          عاجل
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={filter === "local"}
          className={`live-filter-btn ${filter === "local" ? "active" : ""}`}
          onClick={() => setFilter("local")}
        >
          محلي
        </button>
      </div>

      {entries.length === 0 ? (
        <p className="live-empty-note">لا توجد تحديثات في هذا التصنيف حالياً.</p>
      ) : (
        <div className="live-timeline-list">
          {entries.map((item) => {
            const expanded = expandedKey === item.key;
            const saved = item.article ? isSaved(item.article.id) : false;

            return (
              <div
                key={item.key}
                className={`live-timeline-item ${item.kind === "breaking" ? "is-breaking" : ""}`}
              >
                <div className="live-timeline-meta">
                  <span className={`live-kind-text ${item.kind === "breaking" ? "crimson" : ""}`}>
                    {item.categoryLabel}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {formatArabicDate(item.timestamp)}
                  </span>
                </div>

                <button
                  type="button"
                  className="live-timeline-trigger"
                  onClick={() =>
                    setExpandedKey(expanded ? null : item.key)
                  }
                  aria-expanded={expanded}
                >
                  <span>{item.title}</span>
                  {expanded ? (
                    <ChevronUp size={14} aria-hidden="true" />
                  ) : (
                    <ChevronDown size={14} aria-hidden="true" />
                  )}
                </button>

                {expanded && (
                  <div className="live-timeline-detail">
                    {item.summary && <p>{item.summary}</p>}
                    <div className="live-timeline-actions">
                      {item.article ? (
                        <>
                          <button
                            type="button"
                            className="live-action-link"
                            onClick={() => openReader(item.article!, articles)}
                          >
                            قراءة سريعة
                            <ArrowLeft size={13} aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            className="live-action-link muted"
                            onClick={() => {
                              toggleSave({
                                id: item.article!.id,
                                title: item.article!.title,
                                image_url: item.article!.image_url,
                                category_name:
                                  item.article!.category_name || "أخبار",
                                published_at: item.article!.published_at,
                              });
                              showToast(
                                saved ? "تمت الإزالة من المحفوظات" : "تم حفظ الخبر"
                              );
                            }}
                          >
                            <Bookmark
                              size={13}
                              fill={saved ? "currentColor" : "none"}
                              aria-hidden="true"
                            />
                            {saved ? "محفوظ" : "حفظ"}
                          </button>
                        </>
                      ) : item.articleId ? (
                        <Link
                          href={`/article/${item.articleId}`}
                          className="live-action-link"
                        >
                          فتح الخبر
                          <ArrowLeft size={13} aria-hidden="true" />
                        </Link>
                      ) : null}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

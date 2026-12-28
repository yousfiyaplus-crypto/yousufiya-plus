"use client";

import React from "react";
import Link from "next/link";
import { Bookmark, Clock, Eye, Play, Sparkles } from "lucide-react";
import type { Article } from "@/lib/db";
import {
  estimateReadingTime,
  formatArabicDate,
  formatArabicNumber,
} from "@/lib/format";
import { useBookmarks } from "@/components/BookmarksProvider";
import NewsImage from "@/components/NewsImage";

export default function ArticleCard({
  article,
  variant = "card",
  onQuickView,
}: {
  article: Article;
  variant?: "card" | "digest" | "list";
  onQuickView?: (article: Article) => void;
}) {
  const { isSaved, toggleSave } = useBookmarks();
  const isMedia = article.category_slug === "video" || Boolean(article.video_url);
  const readTime = estimateReadingTime(article.content || article.summary);
  const saved = isSaved(article.id);

  if (variant === "digest") {
    return (
      <article className="digest-item">
        <Link href={`/article/${article.id}`} className="digest-item-img">
          <NewsImage src={article.image_url} alt={article.title} />
        </Link>
        <div className="digest-item-body">
          <span className="kicker-text" style={{ width: "fit-content" }}>
            {article.category_name || "أخبار"}
          </span>
          <Link href={`/article/${article.id}`}>
            <h3>{article.title}</h3>
          </Link>
          <div className="meta-row">
            <span>{formatArabicDate(article.published_at)}</span>
            <span className="meta-sep" aria-hidden="true">·</span>
            <span>{formatArabicNumber(article.views)} مشاهدة</span>
          </div>
        </div>
      </article>
    );
  }

  return (
    <article className={`article-card ${variant === "list" ? "list-variant" : ""}`}>
      <div className="article-card-media-wrap">
        <Link href={`/article/${article.id}`} className="article-card-img-link">
          <NewsImage src={article.image_url} alt={article.title} />
        </Link>

        <span className="article-card-badge">
          {article.category_name || "أخبار"}
        </span>

        <div className="card-floating-actions">
          <button
            type="button"
            className={`card-action-icon ${saved ? "saved" : ""}`}
            aria-label={saved ? "إزالة من المحفوظات" : "حفظ الخبر"}
            title={saved ? "إزالة من المحفوظات" : "حفظ الخبر"}
            onClick={() =>
              toggleSave({
                id: article.id,
                title: article.title,
                image_url: article.image_url,
                category_name: article.category_name || "أخبار",
                published_at: article.published_at,
              })
            }
          >
            <Bookmark
              size={14}
              fill={saved ? "currentColor" : "none"}
              aria-hidden="true"
            />
          </button>

          {onQuickView && (
            <button
              type="button"
              className="card-action-icon"
              aria-label="نظرة سريعة"
              title="نظرة سريعة"
              onClick={() => onQuickView(article)}
            >
              <Eye size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        {isMedia && (
          <Link
            href={`/article/${article.id}`}
            className="play-overlay-btn"
            aria-label={`تشغيل ${article.title}`}
          >
            <Play size={16} fill="currentColor" aria-hidden="true" />
          </Link>
        )}
      </div>

      <div className="article-card-body">
        <Link href={`/article/${article.id}`}>
          <h3>{article.title}</h3>
        </Link>

        <p>{article.summary}</p>

        <div className="article-card-foot">
          <div className="meta-row">
            <span>
              <Clock size={12} aria-hidden="true" />
              {formatArabicDate(article.published_at)}
            </span>
            <span className="meta-sep" aria-hidden="true">·</span>
            <span>{readTime} د</span>
            <span className="meta-sep" aria-hidden="true">·</span>
            <span>{formatArabicNumber(article.views)}</span>
          </div>

          {onQuickView && (
            <button
              type="button"
              className="quick-preview-link"
              onClick={() => onQuickView(article)}
            >
              <Sparkles size={12} aria-hidden="true" />
              معاينة
            </button>
          )}
        </div>
      </div>
    </article>
  );
}

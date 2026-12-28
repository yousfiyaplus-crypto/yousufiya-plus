"use client";

import React, { useEffect } from "react";
import Link from "next/link";
import { ArrowLeft, Bookmark, Clock, Eye, X } from "lucide-react";
import type { Article } from "@/lib/db";
import {
  estimateReadingTime,
  formatArabicDate,
  formatArabicNumber,
} from "@/lib/format";
import { useBookmarks } from "@/components/BookmarksProvider";
import AudioListenButton from "@/components/AudioListenButton";
import NewsImage from "@/components/NewsImage";

interface ArticleQuickViewProps {
  article: Article | null;
  onClose: () => void;
}

export default function ArticleQuickView({ article, onClose }: ArticleQuickViewProps) {
  const { isSaved, toggleSave } = useBookmarks();

  useEffect(() => {
    if (!article) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [article, onClose]);

  if (!article) return null;

  const saved = isSaved(article.id);
  const readTime = estimateReadingTime(article.content || article.summary);

  return (
    <div
      className="modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-label={`نظرة سريعة: ${article.title}`}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel">
        <div className="quick-view-hero">
          <NewsImage src={article.image_url} alt={article.title} loading="eager" />
          <button
            type="button"
            className="modal-close-floating"
            aria-label="إغلاق المعاينة"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <div className="quick-view-body">
          <span className="kicker-text">{article.category_name || "أخبار"}</span>
          <h2>{article.title}</h2>

          <div className="meta-row" style={{ marginBottom: "14px" }}>
            <span>
              <Clock size={13} aria-hidden="true" />
              {formatArabicDate(article.published_at)}
            </span>
            <span className="meta-sep" aria-hidden="true">·</span>
            <span>{readTime} د قراءة</span>
            <span className="meta-sep" aria-hidden="true">·</span>
            <span>
              <Eye size={13} aria-hidden="true" />
              {formatArabicNumber(article.views)} مشاهدة
            </span>
          </div>

          <p>{article.summary}</p>

          <div className="quick-view-actions">
            <div style={{ display: "flex", alignItems: "center", gap: "8px", flexWrap: "wrap" }}>
              <AudioListenButton
                text={`${article.title}. ${article.summary}`}
                label="استمع"
              />
              <button
                type="button"
                className={`reader-tool-btn ${saved ? "active" : ""}`}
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
                <span>{saved ? "محفوظ" : "حفظ"}</span>
              </button>
            </div>

            <Link
              href={`/article/${article.id}`}
              className="btn btn-primary"
              onClick={onClose}
            >
              قراءة الخبر كاملاً
              <ArrowLeft size={16} aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

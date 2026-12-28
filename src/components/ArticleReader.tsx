"use client";

import React, { useEffect, useState } from "react";
import { Bookmark, Headphones, Printer } from "lucide-react";
import ShareButtons from "@/components/ShareButtons";
import ArticleReactions from "@/components/ArticleReactions";
import { useBookmarks } from "@/components/BookmarksProvider";
import { useNewsExperience } from "@/components/NewsExperienceProvider";

interface ArticleReaderProps {
  articleId: number;
  title: string;
  author: string;
  publishedAt: string;
  publishedLabel: string;
  views: number;
  viewsLabel: string;
  readingTime: number;
  imageUrl: string;
  summary: string;
  paragraphs: string[];
  categoryName: string;
}

export default function ArticleReader({
  articleId,
  title,
  author,
  publishedAt,
  publishedLabel,
  views,
  viewsLabel,
  readingTime,
  imageUrl,
  summary,
  paragraphs,
  categoryName,
}: ArticleReaderProps) {
  const [fontSize, setFontSize] = useState(1.08);
  const [imgFailed, setImgFailed] = useState(false);
  const { isSaved, toggleSave } = useBookmarks();
  const { recordRead, playTrack, showToast } = useNewsExperience();

  useEffect(() => {
    const t = setTimeout(() => {
      recordRead({
        id: articleId,
        title,
        image_url: imageUrl,
        category_name: categoryName,
        published_at: publishedAt,
      });
    }, 0);
    return () => clearTimeout(t);
  }, [articleId, categoryName, imageUrl, publishedAt, recordRead, title]);

  const saved = isSaved(articleId);

  const decrease = () => setFontSize((s) => Math.max(0.95, Number((s - 0.08).toFixed(2))));
  const increase = () => setFontSize((s) => Math.min(1.4, Number((s + 0.08).toFixed(2))));

  const fullText = `${title}. ${summary}. ${paragraphs.join(" ")}`;

  return (
    <>
      <div className="article-byline">
        <div className="byline-author-info">
          <span className="byline-author-name">{author}</span>
          <span className="meta-sep" aria-hidden="true">·</span>
          <span className="tabular-nums">{publishedLabel}</span>
          <span className="meta-sep" aria-hidden="true">·</span>
          <span className="tabular-nums">{viewsLabel} مشاهدة</span>
          <span className="meta-sep" aria-hidden="true">·</span>
          <span className="tabular-nums">قراءة: {readingTime} د</span>
        </div>

        <div className="reader-tools" aria-label="أدوات القراءة">
          <button
            type="button"
            className="audio-btn"
            onClick={() =>
              playTrack({
                id: articleId,
                title,
                text: fullText,
                categoryName,
                imageUrl,
              })
            }
          >
            <Headphones size={15} aria-hidden="true" />
            <span>استمع</span>
          </button>
          <button
            type="button"
            className={`reader-tool-btn ${saved ? "active" : ""}`}
            onClick={() => {
              toggleSave({
                id: articleId,
                title,
                image_url: imageUrl,
                category_name: categoryName,
                published_at: publishedAt,
              });
              showToast(
                saved ? "تمت الإزالة من المحفوظات" : "تم حفظ الخبر للمطالعة لاحقاً"
              );
            }}
          >
            <Bookmark
              size={14}
              fill={saved ? "currentColor" : "none"}
              aria-hidden="true"
            />
            <span>{saved ? "محفوظ" : "حفظ"}</span>
          </button>
          <button
            type="button"
            className="reader-tool-btn"
            onClick={decrease}
            aria-label="تصغير حجم الخط"
          >
            أ-
          </button>
          <button
            type="button"
            className="reader-tool-btn"
            onClick={increase}
            aria-label="تكبير حجم الخط"
          >
            أ+
          </button>
          <button
            type="button"
            className="reader-tool-btn"
            onClick={() => window.print()}
            aria-label="طباعة الخبر"
          >
            <Printer size={14} aria-hidden="true" />
            <span>طباعة</span>
          </button>
        </div>
      </div>

      <figure className="article-figure">
        <div className="article-cover">
          {!imgFailed && imageUrl ? (
            <img
              src={imageUrl}
              alt={title}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <div className="news-image-fallback">
              <span>{title}</span>
            </div>
          )}
        </div>
        <figcaption className="article-caption">
          {categoryName} · يوسفية بلس — تغطية إخبارية مصورة
        </figcaption>
      </figure>

      <ShareButtons title={title} />

      <div className="article-body" style={{ fontSize: `${fontSize}rem` }}>
        <p className="article-body-lead">{summary}</p>
        {paragraphs.map((para, idx) => (
          <p key={idx}>{para}</p>
        ))}
      </div>

      <ArticleReactions articleId={articleId} baseViews={views} />
    </>
  );
}

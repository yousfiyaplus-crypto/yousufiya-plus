import React from "react";
import Link from "next/link";
import { Clock, Eye, Play } from "lucide-react";
import type { Article } from "@/lib/db";
import { formatArabicDate } from "@/lib/format";

export default function ArticleCard({ article }: { article: Article }) {
  const isMedia = article.category_slug === "video" || Boolean(article.video_url);

  return (
    <article className="article-card">
      <Link href={`/article/${article.id}`} className="article-card-img">
        <img src={article.image_url} alt={article.title} loading="lazy" />
        <span className="article-card-badge">
          {article.category_name || "أخبار"}
        </span>
        {isMedia && (
          <span className="play-pill" aria-hidden="true">
            <Play size={17} fill="currentColor" />
          </span>
        )}
      </Link>

      <div className="article-card-body">
        <Link href={`/article/${article.id}`}>
          <h3>{article.title}</h3>
        </Link>
        <p>{article.summary}</p>
        <div className="meta-row">
          <span>
            <Clock size={13} />
            {formatArabicDate(article.published_at)}
          </span>
          <span>
            <Eye size={13} />
            {article.views.toLocaleString("ar-IQ")}
          </span>
        </div>
      </div>
    </article>
  );
}

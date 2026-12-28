"use client";

import React, { useEffect, useState } from "react";
import { Bookmark, Lightbulb, ThumbsUp } from "lucide-react";
import { formatArabicNumber } from "@/lib/format";

interface ArticleReactionsProps {
  articleId: number;
  baseViews: number;
}

type ReactionKey = "like" | "useful" | "important";

export default function ArticleReactions({
  articleId,
  baseViews,
}: ArticleReactionsProps) {
  const storageKey = `yp_reaction_${articleId}`;
  const [picked, setPicked] = useState<ReactionKey | null>(null);

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const stored = localStorage.getItem(storageKey) as ReactionKey | null;
        if (stored === "like" || stored === "useful" || stored === "important") {
          setPicked(stored);
        }
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(id);
  }, [storageKey]);

  const toggle = (key: ReactionKey) => {
    const next = picked === key ? null : key;
    setPicked(next);
    try {
      if (next) localStorage.setItem(storageKey, next);
      else localStorage.removeItem(storageKey);
    } catch {
      // ignore
    }
  };

  const baseLike = Math.max(12, Math.floor(baseViews * 0.04));
  const baseUseful = Math.max(7, Math.floor(baseViews * 0.02));
  const baseImportant = Math.max(9, Math.floor(baseViews * 0.025));

  return (
    <div className="reactions-box">
      <span className="reactions-title">ما رأيك بهذا الخبر؟</span>
      <div className="reactions-buttons">
        <button
          type="button"
          className={`reaction-btn ${picked === "like" ? "active" : ""}`}
          onClick={() => toggle("like")}
          aria-pressed={picked === "like"}
        >
          <ThumbsUp size={15} aria-hidden="true" />
          <span>أعجبني</span>
          <span className="tabular-nums">
            ({formatArabicNumber(baseLike + (picked === "like" ? 1 : 0))})
          </span>
        </button>

        <button
          type="button"
          className={`reaction-btn ${picked === "useful" ? "active" : ""}`}
          onClick={() => toggle("useful")}
          aria-pressed={picked === "useful"}
        >
          <Lightbulb size={15} aria-hidden="true" />
          <span>مفيد</span>
          <span className="tabular-nums">
            ({formatArabicNumber(baseUseful + (picked === "useful" ? 1 : 0))})
          </span>
        </button>

        <button
          type="button"
          className={`reaction-btn ${picked === "important" ? "active" : ""}`}
          onClick={() => toggle("important")}
          aria-pressed={picked === "important"}
        >
          <Bookmark size={15} aria-hidden="true" />
          <span>مهم</span>
          <span className="tabular-nums">
            ({formatArabicNumber(baseImportant + (picked === "important" ? 1 : 0))})
          </span>
        </button>
      </div>
    </div>
  );
}

"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { BreakingItem } from "@/lib/db";

export default function BreakingTicker({ items }: { items: BreakingItem[] }) {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (items.length <= 1) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 5500);
    return () => clearInterval(timer);
  }, [items.length]);

  if (!items || items.length === 0) return null;

  const current = items[index % items.length];

  return (
    <div className="breaking-bar" role="region" aria-label="الأخبار العاجلة">
      <div className="container breaking-inner">
        <div className="breaking-badge">
          <span className="breaking-dot" />
          عاجل
        </div>

        <div className="breaking-content">
          {current.article_id ? (
            <Link
              href={`/article/${current.article_id}`}
              className="breaking-text-link"
              id="breaking-ticker-link"
            >
              {current.text}
            </Link>
          ) : (
            <span className="breaking-text-link">{current.text}</span>
          )}

          {items.length > 1 && (
            <div className="breaking-controls">
              <button
                type="button"
                className="breaking-btn"
                aria-label="الخبر السابق"
                onClick={() =>
                  setIndex((prev) => (prev - 1 + items.length) % items.length)
                }
              >
                <ChevronRight size={16} />
              </button>
              <button
                type="button"
                className="breaking-btn"
                aria-label="الخبر التالي"
                onClick={() => setIndex((prev) => (prev + 1) % items.length)}
              >
                <ChevronLeft size={16} />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

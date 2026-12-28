"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { BreakingItem } from "@/lib/db";

export default function BreakingTicker({ items }: { items: BreakingItem[] }) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (items.length <= 1 || paused) return;
    const timer = setInterval(() => {
      setIndex((prev) => (prev + 1) % items.length);
    }, 5200);
    return () => clearInterval(timer);
  }, [items.length, paused]);

  if (!items || items.length === 0) return null;

  const safeIdx = index % items.length;
  const current = items[safeIdx];

  return (
    <div
      className="breaking-bar"
      role="region"
      aria-label="الأخبار العاجلة"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="container breaking-inner">
        <div className="breaking-label">
          <span className="breaking-pulse" aria-hidden="true" />
          عاجل
        </div>

        <div className="breaking-content">
          {current.article_id ? (
            <Link
              key={current.id}
              href={`/article/${current.article_id}`}
              className="breaking-text-link"
              id="breaking-ticker-link"
            >
              {current.text}
            </Link>
          ) : (
            <span key={current.id} className="breaking-text-link">
              {current.text}
            </span>
          )}

          {items.length > 1 && (
            <div className="breaking-controls">
              <span className="breaking-counter">
                {safeIdx + 1} / {items.length}
              </span>
              <button
                type="button"
                className="breaking-btn"
                aria-label={paused ? "تشغيل الشريط" : "إيقاف الشريط"}
                onClick={() => setPaused((p) => !p)}
              >
                {paused ? (
                  <Play size={12} fill="currentColor" aria-hidden="true" />
                ) : (
                  <Pause size={12} fill="currentColor" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                className="breaking-btn"
                aria-label="الخبر السابق"
                onClick={() =>
                  setIndex((prev) => (prev - 1 + items.length) % items.length)
                }
              >
                <ChevronRight size={15} aria-hidden="true" />
              </button>
              <button
                type="button"
                className="breaking-btn"
                aria-label="الخبر التالي"
                onClick={() => setIndex((prev) => (prev + 1) % items.length)}
              >
                <ChevronLeft size={15} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

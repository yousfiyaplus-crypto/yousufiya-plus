"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Camera,
  ChevronLeft,
  ChevronRight,
  Play,
  Video,
  X,
} from "lucide-react";
import type { Article } from "@/lib/db";
import { formatArabicDate, formatArabicNumber } from "@/lib/format";
import NewsImage from "@/components/NewsImage";

interface MediaShowcaseProps {
  items: Article[];
}

export default function MediaShowcase({ items }: MediaShowcaseProps) {
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  useEffect(() => {
    if (selectedIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setSelectedIdx(null);
      if (e.key === "ArrowLeft")
        setSelectedIdx((i) => (i === null ? null : (i + 1) % items.length));
      if (e.key === "ArrowRight")
        setSelectedIdx((i) =>
          i === null ? null : (i - 1 + items.length) % items.length
        );
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [selectedIdx, items.length]);

  if (!items || items.length === 0) return null;

  const current = selectedIdx !== null ? items[selectedIdx] : null;

  return (
    <>
      <section className="media-band" aria-labelledby="media-heading">
        <div className="section-header">
          <div className="section-title-group">
            <span className="section-accent-bar" aria-hidden="true" />
            <div>
              <h2 id="media-heading">تقارير مصورة وفيديو</h2>
              <p>اضغط على أي تقرير لفتحه في وضع العرض السينمائي</p>
            </div>
          </div>
          <Link href="/category/video" className="section-more">
            المزيد
            <ArrowLeft size={15} aria-hidden="true" />
          </Link>
        </div>

        <div className="media-showcase-grid">
          {items.map((item, idx) => {
            const isVideo = item.category_slug === "video" || Boolean(item.video_url);
            return (
              <button
                key={item.id}
                type="button"
                className="media-tile"
                onClick={() => setSelectedIdx(idx)}
                aria-label={`عرض ${item.title}`}
              >
                <NewsImage src={item.image_url} alt={item.title} />
                <div className="media-tile-scrim">
                  <div className="media-tile-top">
                    <span className="media-type-chip">
                      {isVideo ? (
                        <>
                          <Video size={12} aria-hidden="true" />
                          فيديو
                        </>
                      ) : (
                        <>
                          <Camera size={12} aria-hidden="true" />
                          تقرير مصور
                        </>
                      )}
                    </span>
                  </div>

                  <span className="media-tile-play" aria-hidden="true">
                    <Play size={18} fill="currentColor" />
                  </span>

                  <h3>{item.title}</h3>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {current && selectedIdx !== null && (
        <div
          className="modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={current.title}
          onClick={(e) => {
            if (e.target === e.currentTarget) setSelectedIdx(null);
          }}
        >
          <div className="modal-panel lightbox-panel">
            <div className="quick-view-hero" style={{ aspectRatio: "16 / 9" }}>
              <NewsImage src={current.image_url} alt={current.title} loading="eager" />
              <button
                type="button"
                className="modal-close-floating"
                aria-label="إغلاق العرض"
                onClick={() => setSelectedIdx(null)}
              >
                <X size={18} aria-hidden="true" />
              </button>

              {items.length > 1 && (
                <div
                  style={{
                    position: "absolute",
                    bottom: "16px",
                    left: "16px",
                    display: "flex",
                    gap: "8px",
                    zIndex: 4,
                  }}
                >
                  <button
                    type="button"
                    className="hero-arrow-btn"
                    aria-label="التقرير السابق"
                    onClick={() =>
                      setSelectedIdx((selectedIdx - 1 + items.length) % items.length)
                    }
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="hero-arrow-btn"
                    aria-label="التقرير التالي"
                    onClick={() => setSelectedIdx((selectedIdx + 1) % items.length)}
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="quick-view-body">
              <div className="meta-row" style={{ color: "#94a3b8", marginBottom: "8px" }}>
                <span style={{ color: "#ff8fa3", fontWeight: 800 }}>
                  {current.category_name}
                </span>
                <span>·</span>
                <span>{formatArabicDate(current.published_at)}</span>
                <span>·</span>
                <span>{formatArabicNumber(current.views)} مشاهدة</span>
              </div>
              <h2 style={{ color: "#ffffff" }}>{current.title}</h2>
              <p style={{ color: "#cbd5e1" }}>{current.summary}</p>
              <div className="quick-view-actions" style={{ borderTopColor: "rgba(255,255,255,0.12)" }}>
                <span style={{ color: "#94a3b8", fontSize: "0.84rem" }}>
                  {selectedIdx + 1} / {items.length}
                </span>
                <div style={{ display: "flex", gap: "10px", flexWrap: "wrap" }}>
                  {current.video_url && (
                    <a
                      href={current.video_url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn btn-outline"
                      style={{
                        background: "rgba(255,255,255,0.1)",
                        color: "#ffffff",
                        borderColor: "rgba(255,255,255,0.24)",
                      }}
                    >
                      <Play size={14} aria-hidden="true" />
                      مشاهدة الفيديو
                    </a>
                  )}
                  <Link
                    href={`/article/${current.id}`}
                    className="btn btn-primary"
                    onClick={() => setSelectedIdx(null)}
                  >
                    فتح التقرير الكامل
                    <ArrowLeft size={15} aria-hidden="true" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

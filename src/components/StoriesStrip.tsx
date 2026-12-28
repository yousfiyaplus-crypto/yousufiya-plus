"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Headphones,
  Pause,
  Play,
  X,
} from "lucide-react";
import type { Article } from "@/lib/db";
import { formatArabicDate, formatArabicNumber } from "@/lib/format";
import { useBookmarks } from "@/components/BookmarksProvider";
import { useNewsExperience } from "@/components/NewsExperienceProvider";
import NewsImage from "@/components/NewsImage";

const SEEN_STORAGE_KEY = "yp_seen_stories_v1";

interface StoriesStripProps {
  stories: Article[];
}

export default function StoriesStrip({ stories }: StoriesStripProps) {
  const [seenIds, setSeenIds] = useState<number[]>([]);
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const { isSaved, toggleSave } = useBookmarks();
  const { openReader, playTrack, showToast } = useNewsExperience();

  useEffect(() => {
    const id = setTimeout(() => {
      try {
        const raw = localStorage.getItem(SEEN_STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setSeenIds(parsed);
        }
      } catch {
        // ignore
      }
    }, 0);
    return () => clearTimeout(id);
  }, []);

  const markSeen = (storyId: number) => {
    setSeenIds((prev) => {
      if (prev.includes(storyId)) return prev;
      const next = [...prev, storyId].slice(-40);
      try {
        localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      return next;
    });
  };

  const openStory = (idx: number) => {
    setActiveIdx(idx);
    setPaused(false);
    if (stories[idx]) markSeen(stories[idx].id);
  };

  const closeStory = () => {
    setActiveIdx(null);
    setPaused(false);
  };

  const goNext = () => {
    setActiveIdx((prev) => {
      if (prev === null) return null;
      if (prev + 1 >= stories.length) return null;
      const next = prev + 1;
      markSeen(stories[next].id);
      return next;
    });
  };

  const goPrev = () => {
    setActiveIdx((prev) => {
      if (prev === null) return null;
      const next = Math.max(0, prev - 1);
      markSeen(stories[next].id);
      return next;
    });
  };

  // Auto-advance every 6 seconds while open & unpaused
  useEffect(() => {
    if (activeIdx === null || paused) return;
    const timer = setTimeout(() => {
      if (activeIdx + 1 >= stories.length) {
        setActiveIdx(null);
      } else {
        const next = activeIdx + 1;
        setActiveIdx(next);
        if (stories[next]) {
          setSeenIds((prev) => {
            if (prev.includes(stories[next].id)) return prev;
            const arr = [...prev, stories[next].id].slice(-40);
            try {
              localStorage.setItem(SEEN_STORAGE_KEY, JSON.stringify(arr));
            } catch {
              // ignore
            }
            return arr;
          });
        }
      }
    }, 6000);
    return () => clearTimeout(timer);
  }, [activeIdx, paused, stories]);

  // Keyboard + body scroll lock when story modal is open
  useEffect(() => {
    if (activeIdx === null) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveIdx(null);
      if (e.key === "ArrowLeft") goNext();
      if (e.key === "ArrowRight") goPrev();
      if (e.key === " ") {
        e.preventDefault();
        setPaused((p) => !p);
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      document.removeEventListener("keydown", onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIdx, stories.length]);

  if (!stories || stories.length === 0) return null;

  const current = activeIdx !== null ? stories[activeIdx] : null;
  const currentSaved = current ? isSaved(current.id) : false;

  const startBriefing = () => {
    const queue = stories.map((s) => ({
      id: s.id,
      title: s.title,
      text: `${s.title}. ${s.summary}.`,
      categoryName: s.category_name || "أخبار",
      imageUrl: s.image_url,
    }));
    playTrack(queue[0], queue);
  };

  return (
    <>
      <section className="stories-strip-section" aria-label="موجز اليوم السريع">
        <div className="container">
          <div className="stories-strip-bar">
            <div className="stories-strip-head">
              <div className="stories-strip-title">
                <h2>موجز اليوم</h2>
                <span>اختر قصة للاستعراض السريع</span>
              </div>
              <button
                type="button"
                className="stories-brief-btn"
                onClick={startBriefing}
                id="play-daily-brief-btn"
              >
                <Headphones size={15} aria-hidden="true" />
                <span>استمع للنشرة ({formatArabicNumber(stories.length)})</span>
              </button>
            </div>

            <div className="stories-rail">
              {stories.map((story, idx) => {
                const seen = seenIds.includes(story.id);
                return (
                  <button
                    key={story.id}
                    type="button"
                    className={`story-bubble-card ${seen ? "seen" : ""}`}
                    onClick={() => openStory(idx)}
                  >
                    <span className="story-ring">
                      <span className="story-avatar">
                        <NewsImage src={story.image_url} alt={story.title} />
                      </span>
                    </span>
                    <span className="story-label">{story.title}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {current && activeIdx !== null && (
        <div
          className="story-viewer-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label={`موجز: ${current.title}`}
          onClick={(e) => {
            if (e.target === e.currentTarget) closeStory();
          }}
        >
          <div
            className="story-viewer-frame"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
            }}
            onTouchEnd={(e) => {
              if (touchStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const diff = endX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(diff) > 45) {
                // In RTL: swiping right advances / swiping left goes back or vice versa intuitively
                if (diff > 0) goNext();
                else goPrev();
              }
            }}
          >
            <div className="story-bg-media">
              <NewsImage
                key={current.id}
                src={current.image_url}
                alt={current.title}
                loading="eager"
              />
              <div className="story-scrim" />
            </div>

            {/* Segmented Auto-Progress Strip */}
            <div className="story-progress-row" aria-hidden="true">
              {stories.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  className="story-progress-seg"
                  onClick={() => openStory(idx)}
                  tabIndex={-1}
                >
                  <span
                    key={`${idx}-${activeIdx}-${paused}`}
                    className={`story-progress-fill ${
                      idx < activeIdx
                        ? "done"
                        : idx === activeIdx && !paused
                          ? "running"
                          : idx === activeIdx
                            ? "paused"
                            : "idle"
                    }`}
                  />
                </button>
              ))}
            </div>

            {/* Top bar */}
            <div className="story-viewer-top">
              <div className="story-viewer-meta">
                <strong>{current.category_name || "أخبار"}</strong>
                <span>·</span>
                <span>{formatArabicDate(current.published_at)}</span>
              </div>
              <div className="story-viewer-controls">
                <button
                  type="button"
                  className="story-ctrl-btn"
                  onClick={() => setPaused((p) => !p)}
                  aria-label={paused ? "متابعة العرض" : "إيقاف مؤقت"}
                >
                  {paused ? (
                    <Play size={15} fill="currentColor" aria-hidden="true" />
                  ) : (
                    <Pause size={15} fill="currentColor" aria-hidden="true" />
                  )}
                </button>
                <button
                  type="button"
                  className="story-ctrl-btn"
                  onClick={closeStory}
                  aria-label="إغلاق الموجز"
                >
                  <X size={18} aria-hidden="true" />
                </button>
              </div>
            </div>

            {/* Invisible tap navigation zones */}
            <button
              type="button"
              className="story-tap-zone right"
              onClick={goPrev}
              aria-label="القصة السابقة"
            />
            <button
              type="button"
              className="story-tap-zone left"
              onClick={goNext}
              aria-label="القصة التالية"
            />

            {/* Bottom Content & Actions */}
            <div className="story-viewer-bottom">
              <h2>{current.title}</h2>
              <p>{current.summary}</p>

              <div className="story-viewer-actions">
                <button
                  type="button"
                  className="btn btn-primary story-read-btn"
                  onClick={() => {
                    const target = current;
                    closeStory();
                    openReader(target, stories);
                  }}
                >
                  اقرأ الخبر فوراً
                  <ArrowLeft size={15} aria-hidden="true" />
                </button>

                <button
                  type="button"
                  className={`story-icon-action ${currentSaved ? "saved" : ""}`}
                  aria-label={currentSaved ? "إزالة من المحفوظات" : "حفظ الخبر"}
                  onClick={() => {
                    toggleSave({
                      id: current.id,
                      title: current.title,
                      image_url: current.image_url,
                      category_name: current.category_name || "أخبار",
                      published_at: current.published_at,
                    });
                    showToast(
                      currentSaved ? "تمت الإزالة من المحفوظات" : "تم حفظ الخبر"
                    );
                  }}
                >
                  <Bookmark
                    size={17}
                    fill={currentSaved ? "currentColor" : "none"}
                    aria-hidden="true"
                  />
                </button>

                <Link
                  href={`/article/${current.id}`}
                  className="story-icon-action"
                  aria-label="فتح صفحة الخبر"
                  onClick={closeStory}
                >
                  <ArrowLeft size={17} aria-hidden="true" />
                </Link>
              </div>

              <div className="story-nav-row">
                <button
                  type="button"
                  className="story-nav-pill"
                  onClick={goPrev}
                  disabled={activeIdx === 0}
                >
                  <ChevronRight size={15} aria-hidden="true" />
                  السابق
                </button>
                <span className="tabular-nums">
                  {activeIdx + 1} / {stories.length}
                </span>
                <button
                  type="button"
                  className="story-nav-pill"
                  onClick={goNext}
                >
                  {activeIdx + 1 >= stories.length ? "إنهاء" : "التالي"}
                  <ChevronLeft size={15} aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

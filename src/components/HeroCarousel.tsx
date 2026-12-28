"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Bookmark,
  ChevronLeft,
  ChevronRight,
  Clock,
  Eye,
  Flame,
  Headphones,
} from "lucide-react";
import type { Article } from "@/lib/db";
import {
  estimateReadingTime,
  formatArabicDate,
  formatArabicNumber,
} from "@/lib/format";
import { useBookmarks } from "@/components/BookmarksProvider";
import { useNewsExperience } from "@/components/NewsExperienceProvider";
import NewsImage from "@/components/NewsImage";

interface HeroCarouselProps {
  slides: Article[];
}

export default function HeroCarousel({ slides }: HeroCarouselProps) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);
  const { isSaved, toggleSave } = useBookmarks();
  const { openReader, playTrack, showToast } = useNewsExperience();

  const total = slides.length;

  useEffect(() => {
    if (total <= 1 || paused) return;
    const timer = setInterval(() => {
      setActiveIndex((prev) => (prev + 1) % total);
    }, 6500);
    return () => clearInterval(timer);
  }, [total, paused]);

  if (total === 0) return null;

  const safeIdx = activeIndex % total;
  const active = slides[safeIdx];
  const saved = isSaved(active.id);

  const prevSlide = () => setActiveIndex((prev) => (prev - 1 + total) % total);
  const nextSlide = () => setActiveIndex((prev) => (prev + 1) % total);

  const handleListen = () => {
    const queue = slides.map((s) => ({
      id: s.id,
      title: s.title,
      text: `${s.title}. ${s.summary}.`,
      categoryName: s.category_name || "أخبار",
      imageUrl: s.image_url,
    }));
    playTrack(queue[safeIdx], queue);
  };

  return (
    <section
      className="hero-section"
      aria-label="العناوين الرئيسية"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      <div className="container">
        <div className="hero-grid">
          {/* Dominant Animated Carousel Card with Touch Swipe */}
          <div
            className="hero-carousel-wrap"
            id="hero-main-story"
            onTouchStart={(e) => {
              touchStartX.current = e.touches[0]?.clientX ?? null;
              setPaused(true);
            }}
            onTouchEnd={(e) => {
              setPaused(false);
              if (touchStartX.current === null) return;
              const endX = e.changedTouches[0]?.clientX ?? touchStartX.current;
              const diff = endX - touchStartX.current;
              touchStartX.current = null;
              if (Math.abs(diff) > 45) {
                if (diff > 0) nextSlide();
                else prevSlide();
              }
            }}
          >
            <div key={active.id} className="hero-slide-media">
              <NewsImage
                src={active.image_url}
                alt={active.title}
                loading="eager"
              />
            </div>
            <div className="hero-scrim" />

            <div className="hero-top-controls">
              <div className="hero-badge-row">
                <span className="hero-cat-tag">
                  {active.category_name || "خبر رئيسي"}
                </span>
                <span className="hero-featured-tag">
                  {safeIdx + 1} / {total}
                </span>
              </div>

              {total > 1 && (
                <div className="hero-nav-arrows">
                  <button
                    type="button"
                    className="hero-arrow-btn"
                    aria-label="الخبر السابق"
                    onClick={prevSlide}
                  >
                    <ChevronRight size={18} aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    className="hero-arrow-btn"
                    aria-label="الخبر التالي"
                    onClick={nextSlide}
                  >
                    <ChevronLeft size={18} aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <div className="hero-overlay">
              <Link href={`/article/${active.id}`}>
                <h1 key={`t-${active.id}`}>{active.title}</h1>
              </Link>
              <p>{active.summary}</p>

              <div className="hero-footer-bar">
                <div className="hero-cta-group">
                  <button
                    type="button"
                    className="hero-read-btn"
                    onClick={() => openReader(active, slides)}
                  >
                    اقرأ الآن
                    <ArrowLeft size={15} aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className="audio-btn on-dark"
                    onClick={handleListen}
                  >
                    <Headphones size={15} aria-hidden="true" />
                    <span>استمع</span>
                  </button>

                  <button
                    type="button"
                    className={`hero-ghost-btn ${saved ? "active" : ""}`}
                    onClick={() => {
                      toggleSave({
                        id: active.id,
                        title: active.title,
                        image_url: active.image_url,
                        category_name: active.category_name || "أخبار",
                        published_at: active.published_at,
                      });
                      showToast(
                        saved ? "تمت الإزالة من المحفوظات" : "تم حفظ الخبر"
                      );
                    }}
                  >
                    <Bookmark
                      size={14}
                      fill={saved ? "currentColor" : "none"}
                      aria-hidden="true"
                    />
                    {saved ? "محفوظ" : "حفظ"}
                  </button>
                </div>

                <div className="meta-row">
                  <span>
                    <Clock size={13} aria-hidden="true" />
                    {formatArabicDate(active.published_at)}
                  </span>
                  <span className="meta-sep" aria-hidden="true">·</span>
                  <span>
                    <Eye size={13} aria-hidden="true" />
                    {formatArabicNumber(active.views)}
                  </span>
                </div>
              </div>

              {total > 1 && (
                <div
                  className="hero-progress-strip"
                  role="tablist"
                  aria-label="شرائح الأخبار الرئيسية"
                >
                  {slides.map((s, idx) => (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={idx === safeIdx}
                      aria-label={`عرض الخبر ${idx + 1}: ${s.title}`}
                      className="hero-progress-btn"
                      onClick={() => setActiveIndex(idx)}
                    >
                      <span
                        key={`${idx}-${safeIdx}-${paused}`}
                        className={`hero-progress-fill ${
                          idx < safeIdx
                            ? "done"
                            : idx === safeIdx && !paused
                              ? "running"
                              : idx === safeIdx
                                ? "done"
                                : "idle"
                        }`}
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Interactive Selector Stack */}
          <div className="hero-side-column">
            <div className="hero-side-header">
              <span
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "7px",
                }}
              >
                <Flame size={17} color="#ff4769" aria-hidden="true" />
                أبرز التغطيات الآن
              </span>
              <Link
                href="/search"
                style={{
                  fontSize: "0.8rem",
                  color: "#93c5fd",
                  display: "inline-flex",
                  alignItems: "center",
                  gap: "4px",
                }}
              >
                الأرشيف
                <ArrowLeft size={13} aria-hidden="true" />
              </Link>
            </div>

            {slides.map((item, idx) => (
              <button
                key={item.id}
                type="button"
                className={`hero-side-card ${idx === safeIdx ? "active" : ""}`}
                onClick={() => setActiveIndex(idx)}
                onMouseEnter={() => setActiveIndex(idx)}
              >
                <div className="hero-side-img">
                  <NewsImage
                    src={item.image_url}
                    alt={item.title}
                    loading="eager"
                  />
                </div>
                <div className="hero-side-body">
                  <span className="hero-side-cat">
                    {item.category_name || "أخبار"}
                  </span>
                  <h3>{item.title}</h3>
                  <div className="hero-side-meta">
                    <span>{formatArabicDate(item.published_at)}</span>
                    <span>·</span>
                    <span>
                      {estimateReadingTime(item.content || item.summary)} د
                    </span>
                  </div>
                </div>
              </button>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

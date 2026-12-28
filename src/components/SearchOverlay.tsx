"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Clock, History, Search, X } from "lucide-react";
import type { Article } from "@/lib/db";
import { formatArabicDate, formatArabicNumber } from "@/lib/format";
import { useNewsExperience } from "@/components/NewsExperienceProvider";
import NewsImage from "@/components/NewsImage";

const SUGGESTIONS = ["اليوسفية", "مشاريع", "الزراعة", "بغداد", "المدارس", "الأسواق"];
const RECENT_KEY = "yp_recent_searches_v1";

interface SearchOverlayProps {
  open: boolean;
  onClose: () => void;
}

export default function SearchOverlay({ open, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Article[]>([]);
  const [loading, setLoading] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [recent, setRecent] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const { openReader } = useNewsExperience();

  // Load recent searches cleanly when opened
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => {
      inputRef.current?.focus();
      try {
        const raw = localStorage.getItem(RECENT_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) setRecent(parsed.slice(0, 5));
        }
      } catch {
        // ignore
      }
    }, 30);

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => {
      clearTimeout(t);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, onClose]);

  // Live instant search fetch with debounce
  useEffect(() => {
    if (!open) return;
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      const clearId = setTimeout(() => {
        setResults([]);
        setLoading(false);
        setActiveIndex(-1);
      }, 0);
      return () => clearTimeout(clearId);
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/articles?search=${encodeURIComponent(trimmed)}&limit=6`,
          { signal: controller.signal, cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json();
          setResults(Array.isArray(data.articles) ? data.articles : []);
          setActiveIndex(0);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setResults([]);
        }
      } finally {
        setLoading(false);
      }
    }, 180);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query]);

  if (!open) return null;

  const saveRecent = (term: string) => {
    const clean = term.trim();
    if (!clean) return;
    const next = [clean, ...recent.filter((r) => r !== clean)].slice(0, 5);
    setRecent(next);
    try {
      localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const submitSearch = (value: string) => {
    const trimmed = value.trim();
    if (!trimmed) return;
    saveRecent(trimmed);
    onClose();
    router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    setQuery("");
  };

  const openArticleResult = (article: Article) => {
    if (query.trim()) saveRecent(query.trim());
    onClose();
    openReader(article, results);
    setQuery("");
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && results[activeIndex]) {
      openArticleResult(results[activeIndex]);
      return;
    }
    submitSearch(query);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (results.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % results.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
    }
  };

  const trimmed = query.trim();

  return (
    <div
      className="modal-backdrop align-top"
      role="dialog"
      aria-modal="true"
      aria-label="البحث الفوري في الأخبار"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-panel search-command-panel">
        <form onSubmit={handleSubmit} className="search-overlay-form" role="search">
          <Search size={20} color="var(--crimson)" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            placeholder="ابحث فوراً عن خبر، تقرير، أو موضوع..."
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            aria-label="كلمة البحث"
            id="overlay-search-input"
          />
          {query && (
            <button
              type="button"
              className="search-clear-mini"
              onClick={() => setQuery("")}
              aria-label="مسح البحث"
            >
              مسح
            </button>
          )}
          <button
            type="submit"
            className="btn btn-primary"
            style={{ padding: "8px 14px" }}
          >
            بحث
            <ArrowLeft size={15} aria-hidden="true" />
          </button>
          <button
            type="button"
            className="search-close-btn"
            aria-label="إغلاق نافذة البحث"
            onClick={onClose}
          >
            <X size={18} aria-hidden="true" />
          </button>
        </form>

        {/* Live Instant Results */}
        {trimmed.length >= 2 && (
          <div className="search-live-results">
            {loading ? (
              <p className="search-status-note">جاري البحث في الأرشيف...</p>
            ) : results.length === 0 ? (
              <p className="search-status-note">
                لم يتم العثور على نتائج مطابقة لـ «{trimmed}»
              </p>
            ) : (
              <>
                <div className="search-results-head">
                  <span>نتائج فورية ({results.length})</span>
                  <button
                    type="button"
                    className="search-view-all-link"
                    onClick={() => submitSearch(trimmed)}
                  >
                    عرض كل النتائج في الأرشيف
                    <ArrowLeft size={13} aria-hidden="true" />
                  </button>
                </div>

                <div className="search-results-list" role="listbox">
                  {results.map((item, idx) => (
                    <button
                      key={item.id}
                      type="button"
                      role="option"
                      aria-selected={idx === activeIndex}
                      className={`search-result-row ${
                        idx === activeIndex ? "active" : ""
                      }`}
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => openArticleResult(item)}
                    >
                      <div className="search-result-thumb">
                        <NewsImage src={item.image_url} alt={item.title} />
                      </div>
                      <div className="search-result-body">
                        <span className="kicker-text">
                          {item.category_name || "أخبار"}
                        </span>
                        <strong>{item.title}</strong>
                        <div className="meta-row">
                          <span>
                            <Clock size={11} aria-hidden="true" />
                            {formatArabicDate(item.published_at)}
                          </span>
                          <span className="meta-sep">·</span>
                          <span>{formatArabicNumber(item.views)} مشاهدة</span>
                        </div>
                      </div>
                      <ArrowLeft
                        size={15}
                        className="search-result-arrow"
                        aria-hidden="true"
                      />
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* Recent & Suggested Queries */}
        <div className="search-overlay-suggestions">
          {recent.length > 0 && (
            <div style={{ marginBottom: "14px" }}>
              <span className="search-suggestions-label">
                <History size={13} aria-hidden="true" />
                عمليات بحث أخيرة:
              </span>
              <div className="suggestion-list">
                {recent.map((term) => (
                  <button
                    key={term}
                    type="button"
                    className="suggestion-btn"
                    onClick={() => setQuery(term)}
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          )}

          <span className="search-suggestions-label">مواضيع شائعة:</span>
          <div className="suggestion-list">
            {SUGGESTIONS.map((term) => (
              <button
                key={term}
                type="button"
                className="suggestion-btn"
                onClick={() => setQuery(term)}
              >
                {term}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
